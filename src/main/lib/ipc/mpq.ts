import { ipcMain, dialog } from 'electron'
import fs from 'node:fs/promises'
import { wowData } from '@/lib/mpq/wowData'

export function registerMpqIpc(): void {
    ipcMain.handle('mpq:pickDir', async () => {
        const r = await dialog.showOpenDialog({
            properties: ['openDirectory'],
            title: 'Выберите папку Data клиента WoW'
        })
        if (r.canceled || !r.filePaths[0]) return { ok: false }
        return { ok: true, path: r.filePaths[0] }
    })

    ipcMain.handle('mpq:listLocales', async (_e, dataDir: string) => {
        try {
            const entries = await fs.readdir(dataDir, { withFileTypes: true })
            return entries
                .filter((e) => e.isDirectory() && /^[a-z]{2}[A-Z]{2}$/.test(e.name))
                .map((e) => e.name)
        } catch {
            return []
        }
    })

    ipcMain.handle(
        'mpq:open',
        async (_e, { dataDir, locale }: { dataDir: string; locale: string }) => {
            try {
                const res = await wowData.open(dataDir, locale)
                return { ok: true, archives: res.archives, locale: res.locale }
            } catch (e: unknown) {
                return { ok: false, error: e instanceof Error ? e.message : String(e) }
            }
        }
    )

    ipcMain.handle('mpq:close', () => {
        wowData.close()
        return { ok: true }
    })

    ipcMain.handle('mpq:status', () => ({
        open: wowData.isOpen(),
        locale: wowData.getLocale(),
        archives: wowData.listArchives()
    }))

    ipcMain.handle('mpq:has', async (_e, pathInMpq: string) => wowData.has(pathInMpq))

    ipcMain.handle(
        'mpq:extract',
        async (_e, { pathInMpq, outputPath }: { pathInMpq: string; outputPath: string }) => {
            const buf = await wowData.read(pathInMpq)
            if (!buf) return { ok: false, error: 'File not found in MPQ' }
            await fs.writeFile(outputPath, buf)
            return { ok: true, size: buf.length }
        }
    )
}