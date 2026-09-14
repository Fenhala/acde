import { db } from '@/lib/db/manager'
import { parseSqlFile } from '@/lib/mpqImport/analyzer'
import type { ConflictResolution, ImportResult } from '@shared/types'

export interface ImportOptions {
    fileOrDir: string
    tables?: string[]
    entries?: Record<string, (string | number)[]>
    resolutions?: Record<string, ConflictResolution>
    readContent: (rel: string) => Promise<string | null>
}

export async function importPatch(opts: ImportOptions): Promise<ImportResult> {
    const result: ImportResult = {
        ok: true,
        inserted: 0,
        updated: 0,
        deleted: 0,
        skipped: 0,
        errors: []
    }

    const sqlFiles: string[] = []
    const stat = await import('node:fs/promises').then((m) => m.stat(opts.fileOrDir))
    if (stat.isDirectory()) {
        const path = await import('node:path')
        const fs = await import('node:fs/promises')
        const walk = async (dir: string, base: string): Promise<void> => {
            const entries = await fs.readdir(dir, { withFileTypes: true })
            for (const e of entries) {
                const full = path.join(dir, e.name)
                const rel = path.join(base, e.name)
                if (e.isDirectory()) await walk(full, rel)
                else if (e.name.toLowerCase().endsWith('.sql')) sqlFiles.push(rel)
            }
        }
        await walk(opts.fileOrDir, '')
    } else if (/\.(mpq|MPQ)$/.test(opts.fileOrDir)) {
        // известные SQL-файлы внутри MPQ
        const known = ['creature_template.sql', 'item_template.sql', 'quest_template.sql']
        sqlFiles.push(...known)
    }

    if (!sqlFiles.length) {
        result.ok = false
        result.errors.push('В патче нет SQL-файлов')
        return result
    }

    for (const sqlFile of sqlFiles) {
        const content = await opts.readContent(sqlFile)
        if (!content) continue
        const parsed = parseSqlFile(content)

        for (const [table, data] of Object.entries(parsed.tables)) {
            if (opts.tables && !opts.tables.includes(table)) continue

            try {
                await db.transaction(async (tx) => {
                    const pk = guessPk(table)

                    for (const ins of data.inserts) {
                        const keyVal = ins[pk]
                        if (
                            opts.entries?.[table] &&
                            keyVal !== undefined &&
                            !opts.entries[table].includes(keyVal as string | number)
                        ) {
                            result.skipped++
                            continue
                        }
                        const existing = (await tx.query(
                            `SELECT * FROM \`${table}\` WHERE \`${pk}\` = ? LIMIT 1`,
                            [keyVal]
                        )) as Record<string, unknown>[]
                        if (existing.length) {
                            const resolution = opts.resolutions?.[table] ?? 'take_patch'
                            if (resolution === 'keep_current' || resolution === 'skip') {
                                result.skipped++
                                continue
                            }
                            await tx.update(table, ins, { [pk]: keyVal })
                            result.updated++
                        } else {
                            await tx.insert(table, ins)
                            result.inserted++
                        }
                    }

                    for (const upd of data.updates) {
                        await tx.update(table, upd.set, upd.where)
                        result.updated++
                    }

                    for (const del of data.deletes) {
                        await tx.delete(table, del)
                        result.deleted++
                    }
                })
            } catch (e: unknown) {
                result.ok = false
                result.errors.push(
                    `${table}: ${e instanceof Error ? e.message : String(e)}`
                )
            }
        }
    }

    return result
}

function guessPk(table: string): string {
    if (table === 'creature_template') return 'entry'
    if (table === 'item_template') return 'entry'
    if (table === 'quest_template') return 'ID'
    if (table === 'smart_scripts') return 'entryorguid'
    if (table === 'conditions') return 'SourceEntry'
    if (table.endsWith('_loot_template')) return 'entry'
    return 'entry'
}