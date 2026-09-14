import { ipcMain, dialog } from 'electron'
import fs from 'node:fs/promises'
import { buildBundle } from '@/lib/bundler'

export function registerBundleIpc(): void {
    ipcMain.handle(
        'bundle:build',
        async (_e, { table, key }: { table: string; key: string | number }) => {
            const sql = await buildBundle(table, key)
            return { sql }
        }
    )

    ipcMain.handle(
        'bundle:save',
        async (_e, { table, key }: { table: string; key: string | number }) => {
            const sql = await buildBundle(table, key)
            const { canceled, filePath } = await dialog.showSaveDialog({
                defaultPath: `${table}_${key}.sql`,
                filters: [{ name: 'SQL', extensions: ['sql'] }]
            })
            if (canceled || !filePath) return { ok: false }
            await fs.writeFile(filePath, sql, 'utf8')
            return { ok: true, path: filePath }
        }
    )
}