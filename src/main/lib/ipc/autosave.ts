import { ipcMain, app } from 'electron'
import path from 'node:path'
import fs from 'node:fs/promises'

const DIR = (): string => path.join(app.getPath('userData'), 'drafts')

export function registerAutosaveIpc(): void {
    ipcMain.handle('draft:save', async (_e, { key, data }: { key: string; data: unknown }) => {
        await fs.mkdir(DIR(), { recursive: true })
        const file = path.join(DIR(), `${sanitize(key)}.json`)
        await fs.writeFile(
            file,
            JSON.stringify({ key, data, savedAt: Date.now() }, null, 2),
            'utf8'
        )
        return { ok: true, file }
    })

    ipcMain.handle('draft:load', async (_e, key: string) => {
        try {
            const file = path.join(DIR(), `${sanitize(key)}.json`)
            const raw = await fs.readFile(file, 'utf8')
            return JSON.parse(raw)
        } catch {
            return null
        }
    })

    ipcMain.handle('draft:list', async () => {
        try {
            const files = await fs.readdir(DIR())
            const out: { key: string; savedAt: number }[] = []
            for (const f of files) {
                if (!f.endsWith('.json')) continue
                try {
                    const raw = await fs.readFile(path.join(DIR(), f), 'utf8')
                    const j = JSON.parse(raw)
                    out.push({ key: j.key, savedAt: j.savedAt })
                } catch {
                    /* skip */
                }
            }
            return out
        } catch {
            return []
        }
    })

    ipcMain.handle('draft:delete', async (_e, key: string) => {
        try {
            await fs.unlink(path.join(DIR(), `${sanitize(key)}.json`))
            return { ok: true }
        } catch {
            return { ok: false }
        }
    })

    ipcMain.handle('draft:clear', async () => {
        try {
            const files = await fs.readdir(DIR())
            for (const f of files) {
                await fs.unlink(path.join(DIR(), f)).catch(() => undefined)
            }
            return { ok: true }
        } catch {
            return { ok: false }
        }
    })
}

function sanitize(s: string): string {
    return s.replace(/[^A-Za-z0-9._-]/g, '_')
}