import fs from 'node:fs/promises'
import path from 'node:path'
import { MpqArchive } from '@/lib/mpq/archive'
import { db } from '@/lib/db/manager'
import type { PatchAnalysis } from '@shared/types'

export interface SqlBundle {
    fileName: string
    tables: Record<
        string,
        {
            inserts: Record<string, unknown>[]
            updates: Record<string, { where: Record<string, unknown>; set: Record<string, unknown> }>[]
            deletes: Record<string, unknown>[]
        }
    >
}

export async function analyzePatch(fileOrDir: string): Promise<PatchAnalysis> {
    const files = await listPatchFiles(fileOrDir)
    const dbcFiles = files.filter((f) => f.toLowerCase().endsWith('.dbc'))
    const sqlFiles = files.filter((f) => f.toLowerCase().endsWith('.sql'))
    const luaFiles = files.filter((f) => f.toLowerCase().endsWith('.lua'))
    const modelFiles = files.filter((f) => /\.(m2|mdx|blp|wmo|wav|mp3)$/i.test(f))

    const sqlPreview: PatchAnalysis['sqlPreview'] = {}

    for (const sqlFile of sqlFiles) {
        const content = await readPatchFile(fileOrDir, sqlFile)
        if (!content) continue
        const parsed = parseSqlFile(content)
        for (const [table, data] of Object.entries(parsed.tables)) {
            if (!sqlPreview[table]) {
                sqlPreview[table] = { newRows: 0, updateRows: 0, deleteRows: 0, conflicts: [] }
            }
            sqlPreview[table].newRows += data.inserts.length
            sqlPreview[table].updateRows += data.updates.length
            sqlPreview[table].deleteRows += data.deletes.length

            for (const ins of data.inserts) {
                const pk = guessPk(table)
                const keyVal = ins[pk]
                if (keyVal === undefined) continue
                const existing = await db.select(table, { [pk]: keyVal }, undefined, 1)
                if (existing.rows.length) {
                    const cur = existing.rows[0] as Record<string, unknown>
                    for (const f of Object.keys(ins)) {
                        if (cur[f] !== undefined && cur[f] !== ins[f]) {
                            sqlPreview[table].conflicts.push({
                                key: keyVal as string | number,
                                field: f,
                                current: cur[f],
                                incoming: ins[f]
                            })
                        }
                    }
                }
            }
        }
    }

    return {
        archives:
            fileOrDir.endsWith('.mpq') || fileOrDir.endsWith('.MPQ') ? [fileOrDir] : [],
        dbcFiles,
        sqlFiles,
        luaFiles,
        modelFiles,
        sqlPreview
    }
}

export function parseSqlFile(sql: string): SqlBundle {
    const tables: SqlBundle['tables'] = {}
    const statements = sql
        .split(/;\s*(?:\r?\n|$)/)
        .map((s) => s.replace(/--[^\n]*/g, '').trim())
        .filter(Boolean)

    for (const stmt of statements) {
        const insertMatch = stmt.match(
            /^INSERT\s+INTO\s+`?(\w+)`?\s*\(([^)]+)\)\s*VALUES\s*(.+)$/is
        )
        if (insertMatch) {
            const table = insertMatch[1]
            const fields = insertMatch[2].split(',').map((f) => f.trim().replace(/`/g, ''))
            const valuesPart = insertMatch[3]
            const tuples = extractTuples(valuesPart)
            if (!tables[table]) tables[table] = { inserts: [], updates: [], deletes: [] }
            for (const t of tuples) {
                const vals = splitValues(t)
                if (vals.length !== fields.length) continue
                const row: Record<string, unknown> = {}
                fields.forEach((f, i) => {
                    row[f] = parseLiteral(vals[i])
                })
                tables[table].inserts.push(row)
            }
            continue
        }

        const deleteMatch = stmt.match(/^DELETE\s+FROM\s+`?(\w+)`?\s+WHERE\s+(.+)$/is)
        if (deleteMatch) {
            const table = deleteMatch[1]
            const where = parseWhere(deleteMatch[2])
            if (!tables[table]) tables[table] = { inserts: [], updates: [], deletes: [] }
            tables[table].deletes.push(where)
            continue
        }

        const updateMatch = stmt.match(
            /^UPDATE\s+`?(\w+)`?\s+SET\s+(.+?)\s+WHERE\s+(.+)$/is
        )
        if (updateMatch) {
            const table = updateMatch[1]
            const set = parseSet(updateMatch[2])
            const where = parseWhere(updateMatch[3])
            if (!tables[table]) tables[table] = { inserts: [], updates: [], deletes: [] }
            tables[table].updates.push({ where, set })
            continue
        }
    }

    return { fileName: '', tables }
}

function extractTuples(s: string): string[] {
    const out: string[] = []
    let depth = 0
    let start = -1
    for (let i = 0; i < s.length; i++) {
        const c = s[i]
        if (c === '(') {
            if (depth === 0) start = i + 1
            depth++
        } else if (c === ')') {
            depth--
            if (depth === 0 && start >= 0) {
                out.push(s.slice(start, i))
                start = -1
            }
        }
    }
    return out
}

function splitValues(s: string): string[] {
    const out: string[] = []
    let cur = ''
    let inStr = false
    let quote = ''
    for (let i = 0; i < s.length; i++) {
        const c = s[i]
        if (inStr) {
            cur += c
            if (c === quote && s[i - 1] !== '\\') inStr = false
        } else {
            if (c === "'" || c === '"') {
                inStr = true
                quote = c
                cur += c
            } else if (c === ',') {
                out.push(cur.trim())
                cur = ''
            } else cur += c
        }
    }
    if (cur.trim()) out.push(cur.trim())
    return out
}

function parseLiteral(s: string): unknown {
    const t = s.trim()
    if (/^NULL$/i.test(t)) return null
    if (/^-?\d+$/.test(t)) return parseInt(t, 10)
    if (/^-?\d+\.\d+$/.test(t)) return parseFloat(t)
    if (t.startsWith("'") && t.endsWith("'")) {
        return t.slice(1, -1).replace(/\\'/g, "'").replace(/''/g, "'")
    }
    return t
}

function parseSet(s: string): Record<string, unknown> {
    const out: Record<string, unknown> = {}
    for (const part of s.split(',')) {
        const m = part.match(/`?(\w+)`?\s*=\s*(.+)/)
        if (m) out[m[1]] = parseLiteral(m[2])
    }
    return out
}

function parseWhere(s: string): Record<string, unknown> {
    const out: Record<string, unknown> = {}
    const parts = s.split(/\s+AND\s+/i)
    for (const p of parts) {
        const m = p.match(/`?(\w+)`?\s*=\s*(.+)/)
        if (m) out[m[1]] = parseLiteral(m[2])
    }
    return out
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

async function listPatchFiles(fileOrDir: string): Promise<string[]> {
    const out: string[] = []
    try {
        const stat = await fs.stat(fileOrDir)
        if (stat.isDirectory()) {
            const walk = async (dir: string): Promise<void> => {
                const entries = await fs.readdir(dir, { withFileTypes: true })
                for (const e of entries) {
                    const full = path.join(dir, e.name)
                    if (e.isDirectory()) await walk(full)
                    else out.push(path.relative(fileOrDir, full))
                }
            }
            await walk(fileOrDir)
        } else if (/\.(mpq|MPQ)$/.test(fileOrDir)) {
            const a = await MpqArchive.open(fileOrDir)
            out.push(...(await listMpqFiles(a)))
            a.close()
        }
    } catch {
        /* empty */
    }
    return out
}

async function listMpqFiles(a: MpqArchive): Promise<string[]> {
    const known = [
        'DBFilesClient/Spell.dbc',
        'DBFilesClient/Item.dbc',
        'DBFilesClient/CreatureDisplayInfo.dbc',
        'DBFilesClient/Faction.dbc'
    ]
    const out: string[] = []
    for (const k of known) {
        if (await a.has(k)) out.push(k)
    }
    return out
}

async function readPatchFile(fileOrDir: string, rel: string): Promise<string | null> {
    try {
        const stat = await fs.stat(fileOrDir)
        if (stat.isDirectory()) {
            return await fs.readFile(path.join(fileOrDir, rel), 'utf8')
        }
        const a = await MpqArchive.open(fileOrDir)
        const buf = await a.read(rel)
        a.close()
        return buf ? buf.toString('utf8') : null
    } catch {
        return null
    }
}