import fs from 'node:fs/promises'
import path from 'node:path'
import { app } from 'electron'
import type { BatchLogEntry } from '@shared/types'

const FILE = (): string => path.join(app.getPath('userData'), 'batch-history.json')

export class BatchHistory {
    private cache: BatchLogEntry[] | null = null

    async load(): Promise<BatchLogEntry[]> {
        if (this.cache) return this.cache
        try {
            const raw = await fs.readFile(FILE(), 'utf8')
            this.cache = JSON.parse(raw)
        } catch {
            this.cache = []
        }
        return this.cache!
    }

    async append(entry: BatchLogEntry): Promise<void> {
        const list = await this.load()
        list.unshift(entry)
        if (list.length > 200) list.length = 200
        await this.save()
    }

    async update(id: string, patch: Partial<BatchLogEntry>): Promise<void> {
        const list = await this.load()
        const idx = list.findIndex((e) => e.id === id)
        if (idx < 0) return
        list[idx] = { ...list[idx], ...patch }
        await this.save()
    }

    private async save(): Promise<void> {
        await fs.mkdir(path.dirname(FILE()), { recursive: true })
        await fs.writeFile(FILE(), JSON.stringify(this.cache ?? [], null, 2), 'utf8')
    }
}

export const batchHistory = new BatchHistory()