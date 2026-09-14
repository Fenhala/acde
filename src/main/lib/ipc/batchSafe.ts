import { ipcMain } from 'electron'
import { buildPreview, executeBatch, rollbackBatch } from '@/lib/batchSafe/builder'
import { batchHistory } from '@/lib/batchSafe/history'
import type { BatchSpec } from '@shared/types'

export function registerBatchSafeIpc(): void {
    ipcMain.handle('batchSafe:preview', async (_e, spec: BatchSpec) => {
        try {
            const preview = await buildPreview(spec)
            return { ok: true, preview }
        } catch (e: unknown) {
            return { ok: false, error: e instanceof Error ? e.message : String(e) }
        }
    })

    ipcMain.handle('batchSafe:execute', async (_e, spec: BatchSpec) => {
        const result = await executeBatch(spec)
        const logId = result.logId

        if (result.ok) {
            await batchHistory.append({
                id: logId,
                timestamp: Date.now(),
                spec,
                affected: result.affected,
                backupTable: result.backupTable,
                sql: (await buildPreview(spec)).sql,
                status: 'applied'
            })
        } else {
            await batchHistory.append({
                id: logId,
                timestamp: Date.now(),
                spec,
                affected: 0,
                backupTable: result.backupTable,
                sql: '',
                status: 'failed',
                error: result.error
            })
        }
        return result
    })

    ipcMain.handle('batchSafe:rollback', async (_e, { logId }: { logId: string }) => {
        const list = await batchHistory.load()
        const entry = list.find((e) => e.id === logId)
        if (!entry) return { ok: false, error: 'Запись не найдена' }
        if (entry.status !== 'applied') {
            return { ok: false, error: 'Откат возможен только для applied' }
        }
        try {
            const pk = pkOf(entry.spec.table)
            await rollbackBatch(entry.backupTable, entry.spec.table, pk)
            await batchHistory.update(logId, { status: 'rolled_back' })
            return { ok: true }
        } catch (e: unknown) {
            return { ok: false, error: e instanceof Error ? e.message : String(e) }
        }
    })

    ipcMain.handle('batchSafe:history', () => batchHistory.load())
}

function pkOf(table: string): string {
    if (table === 'creature_template') return 'entry'
    if (table === 'item_template') return 'entry'
    if (table === 'quest_template') return 'ID'
    if (table === 'smart_scripts') return 'entryorguid'
    if (table === 'conditions') return 'SourceEntry'
    if (table.endsWith('_loot_template')) return 'entry'
    return 'entry'
}