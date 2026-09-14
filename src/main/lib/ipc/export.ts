import { ipcMain, dialog } from 'electron'
import fs from 'node:fs/promises'
import { db } from '@/lib/db/manager'
import { generateInsert } from '@/lib/sqlGenerator'

export function registerExportIpc(): void {
    ipcMain.handle(
        'export:sql',
        async (
            _e,
            { table, where }: { table: string; where?: Record<string, unknown> }
        ) => {
            const { rows } = await db.select(table, where ?? {})
            const sql = rows
                .map((r) => generateInsert(table, r as Record<string, unknown>))
                .join('\n')
            const { canceled, filePath } = await dialog.showSaveDialog({
                defaultPath: `${table}.sql`,
                filters: [{ name: 'SQL', extensions: ['sql'] }]
            })
            if (canceled || !filePath) return { ok: false }
            await fs.writeFile(filePath, sql, 'utf8')
            return { ok: true, path: filePath }
        }
    )

    ipcMain.handle(
        'export:json',
        async (
            _e,
            { table, where }: { table: string; where?: Record<string, unknown> }
        ) => {
            const { rows } = await db.select(table, where ?? {})
            const { canceled, filePath } = await dialog.showSaveDialog({
                defaultPath: `${table}.json`,
                filters: [{ name: 'JSON', extensions: ['json'] }]
            })
            if (canceled || !filePath) return { ok: false }
            await fs.writeFile(filePath, JSON.stringify(rows, null, 2), 'utf8')
            return { ok: true, path: filePath }
        }
    )

    ipcMain.handle(
        'export:csv',
        async (
            _e,
            { table, where }: { table: string; where?: Record<string, unknown> }
        ) => {
            const { rows } = await db.select(table, where ?? {})
            if (!rows.length) return { ok: false }
            const fields = Object.keys(rows[0])
            const lines = [fields.join(',')]
            for (const r of rows) {
                lines.push(
                    fields.map((f) => csvCell((r as Record<string, unknown>)[f])).join(',')
                )
            }
            const { canceled, filePath } = await dialog.showSaveDialog({
                defaultPath: `${table}.csv`,
                filters: [{ name: 'CSV', extensions: ['csv'] }]
            })
            if (canceled || !filePath) return { ok: false }
            await fs.writeFile(filePath, lines.join('\n'), 'utf8')
            return { ok: true, path: filePath }
        }
    )

    ipcMain.handle('import:sql', async () => {
        const { canceled, filePaths } = await dialog.showOpenDialog({
            filters: [{ name: 'SQL', extensions: ['sql'] }],
            properties: ['openFile']
        })
        if (canceled || !filePaths[0]) return { ok: false }
        const content = await fs.readFile(filePaths[0], 'utf8')
        const statements = content
            .split(/;\s*(?:\r?\n|$)/)
            .map((s) => s.trim())
            .filter(Boolean)
        let count = 0
        for (const s of statements) {
            try {
                await db.exec(s)
                count++
            } catch {
                /* skip */
            }
        }
        return { ok: true, executed: count, total: statements.length }
    })

    ipcMain.handle('import:json', async (_e, { table }: { table: string }) => {
        const { canceled, filePaths } = await dialog.showOpenDialog({
            filters: [{ name: 'JSON', extensions: ['json'] }],
            properties: ['openFile']
        })
        if (canceled || !filePaths[0]) return { ok: false }
        const rows = JSON.parse(await fs.readFile(filePaths[0], 'utf8')) as Record<
            string,
            unknown
        >[]
        let count = 0
        for (const r of rows) {
            try {
                await db.insert(table, r)
                count++
            } catch {
                /* skip */
            }
        }
        return { ok: true, inserted: count, total: rows.length }
    })
}

function csvCell(v: unknown): string {
    if (v === null || v === undefined) return ''
    const s = String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}