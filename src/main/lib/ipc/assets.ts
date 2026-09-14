import { ipcMain, dialog } from 'electron'
import fs from 'node:fs/promises'
import { scanProject, scanToCsv, scanToJson } from '@/lib/assets/scanner'
import type { AssetScanReport } from '@shared/types'

export function registerAssetsIpc(): void {
    ipcMain.handle('assets:scan', async () => scanProject())

    ipcMain.handle('assets:exportCsv', async (_e, report: AssetScanReport) => {
        const { canceled, filePath } = await dialog.showSaveDialog({
            defaultPath: 'assets.csv',
            filters: [{ name: 'CSV', extensions: ['csv'] }]
        })
        if (canceled || !filePath) return { ok: false }
        await fs.writeFile(filePath, scanToCsv(report), 'utf8')
        return { ok: true, path: filePath }
    })

    ipcMain.handle('assets:exportJson', async (_e, report: AssetScanReport) => {
        const { canceled, filePath } = await dialog.showSaveDialog({
            defaultPath: 'assets.json',
            filters: [{ name: 'JSON', extensions: ['json'] }]
        })
        if (canceled || !filePath) return { ok: false }
        await fs.writeFile(filePath, scanToJson(report), 'utf8')
        return { ok: true, path: filePath }
    })
}