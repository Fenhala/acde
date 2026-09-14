import { ipcMain, dialog } from 'electron'
import fs from 'node:fs/promises'
import path from 'node:path'
import { analyzePatch } from '@/lib/mpqImport/analyzer'
import { importPatch } from '@/lib/mpqImport/importer'
import type { ConflictResolution } from '@shared/types'

interface ApplyOpts {
    fileOrDir: string
    tables?: string[]
    entries?: Record<string, (string | number)[]>
    resolutions?: Record<string, ConflictResolution>
}

export function registerMpqImportIpc(): void {
    ipcMain.handle('mpqImport:pick', async () => {
        const r = await dialog.showOpenDialog({
            properties: ['openFile', 'openDirectory'],
            filters: [
                { name: 'MPQ', extensions: ['mpq', 'MPQ'] },
                { name: 'Все', extensions: ['*'] }
            ],
            title: 'Выберите MPQ-патч или папку'
        })
        if (r.canceled || !r.filePaths[0]) return { ok: false }
        return { ok: true, path: r.filePaths[0] }
    })

    ipcMain.handle('mpqImport:analyze', async (_e, fileOrDir: string) => {
        try {
            const analysis = await analyzePatch(fileOrDir)
            return { ok: true, analysis }
        } catch (e: unknown) {
            return { ok: false, error: e instanceof Error ? e.message : String(e) }
        }
    })

    ipcMain.handle('mpqImport:apply', async (_e, opts: ApplyOpts) => {
        const readContent = async (rel: string): Promise<string | null> => {
            try {
                const stat = await fs.stat(opts.fileOrDir)
                if (stat.isDirectory()) {
                    return await fs.readFile(path.join(opts.fileOrDir, rel), 'utf8')
                }
                const { MpqArchive } = await import('@/lib/mpq/archive')
                const a = await MpqArchive.open(opts.fileOrDir)
                const buf = await a.read(rel)
                a.close()
                return buf ? buf.toString('utf8') : null
            } catch {
                return null
            }
        }

        const res = await importPatch({ ...opts, readContent })
        return res
    })

    ipcMain.handle(
        'mpqImport:importLua',
        async (_e, { fileOrDir, targetDir }: { fileOrDir: string; targetDir: string }) => {
            try {
                const stat = await fs.stat(fileOrDir)
                const files: string[] = []
                if (stat.isDirectory()) {
                    const walk = async (dir: string, base: string): Promise<void> => {
                        const entries = await fs.readdir(dir, { withFileTypes: true })
                        for (const e of entries) {
                            const full = path.join(dir, e.name)
                            const rel = path.join(base, e.name)
                            if (e.isDirectory()) await walk(full, rel)
                            else if (e.name.toLowerCase().endsWith('.lua')) files.push(rel)
                        }
                    }
                    await walk(fileOrDir, '')
                    for (const f of files) {
                        const content = await fs.readFile(path.join(fileOrDir, f), 'utf8')
                        const dest = path.join(targetDir, f)
                        await fs.mkdir(path.dirname(dest), { recursive: true })
                        await fs.writeFile(dest, content, 'utf8')
                    }
                }
                return { ok: true, count: files.length }
            } catch (e: unknown) {
                return { ok: false, error: e instanceof Error ? e.message : String(e) }
            }
        }
    )
}