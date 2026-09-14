import fs from 'node:fs/promises'
import { MpqArchive } from '@/lib/mpq/archive'
import { buildPriorityList } from '@/lib/mpq/priority'

/**
 * Фасад для чтения файлов клиента WoW из набора MPQ-архивов.
 */
export class WowData {
    private archives: { path: string; archive: MpqArchive }[] = []
    private locale = 'enUS'

    async open(dataDir: string, locale = 'enUS'): Promise<{ archives: number; locale: string }> {
        this.close()
        this.locale = locale

        const paths = await buildPriorityList(dataDir, locale, async (dir) => {
            try {
                const entries = await fs.readdir(dir)
                return entries.filter((e) => e.toLowerCase().endsWith('.mpq'))
            } catch {
                return []
            }
        })

        for (const p of paths) {
            try {
                const archive = await MpqArchive.open(p)
                this.archives.push({ path: p, archive })
            } catch {
                /* Пропускаем битые архивы */
            }
        }

        return { archives: this.archives.length, locale }
    }

    async read(pathInMpq: string): Promise<Buffer | null> {
        for (let i = this.archives.length - 1; i >= 0; i--) {
            const a = this.archives[i]
            try {
                if (await a.archive.has(pathInMpq)) {
                    return await a.archive.read(pathInMpq)
                }
            } catch {
                /* Продолжаем искать в более старых */
            }
        }
        return null
    }

    async has(pathInMpq: string): Promise<boolean> {
        for (let i = this.archives.length - 1; i >= 0; i--) {
            try {
                if (await this.archives[i].archive.has(pathInMpq)) return true
            } catch {
                /* skip */
            }
        }
        return false
    }

    listArchives(): string[] {
        return this.archives.map((a) => a.path)
    }

    isOpen(): boolean {
        return this.archives.length > 0
    }

    getLocale(): string {
        return this.locale
    }

    close(): void {
        for (const a of this.archives) a.archive.close()
        this.archives = []
    }
}

export const wowData = new WowData()