/**
 * Обёртка над stormlib-js.
 * stormlib-js — чистый TypeScript, без нативных зависимостей.
 */
import { MpqArchive as StormMpqArchive } from 'stormlib-js'

export class MpqArchive {
    private archive: StormMpqArchive | null = null

    static async open(filePath: string): Promise<MpqArchive> {
        const inst = new MpqArchive()
        inst.archive = StormMpqArchive.open(filePath)
        return inst
    }

    async read(pathInMpq: string): Promise<Buffer> {
        if (!this.archive) throw new Error('MPQ не открыт')
        return this.archive.extractFile(pathInMpq)
    }

    async has(pathInMpq: string): Promise<boolean> {
        if (!this.archive) return false
        return this.archive.hasFile(pathInMpq)
    }

    close(): void {
        if (this.archive) {
            this.archive.close()
            this.archive = null
        }
    }
}