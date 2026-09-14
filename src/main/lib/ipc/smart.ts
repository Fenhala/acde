import { ipcMain } from 'electron'
import { db } from '@/lib/db/manager'
import type { SmartScriptRow } from '@shared/types'

interface SmartLoadArgs {
    entryOrGuid: number
    sourceType?: number
}

interface SmartSaveArgs {
    entryOrGuid: number
    sourceType?: number
    rows: SmartScriptRow[]
}

export function registerSmartIpc(): void {
    ipcMain.handle('smart:load', async (_e, { entryOrGuid, sourceType }: SmartLoadArgs) => {
        const where: Record<string, unknown> = { entryorguid: entryOrGuid }
        if (sourceType != null) where.source_type = sourceType
        const res = await db.select('smart_scripts', where, 'id')
        return res.rows
    })

    ipcMain.handle(
        'smart:save',
        async (_e, { entryOrGuid, sourceType, rows }: SmartSaveArgs) => {
            if (!Array.isArray(rows)) throw new Error('rows must be array')
            const where: Record<string, unknown> = { entryorguid: entryOrGuid }
            if (sourceType != null) where.source_type = sourceType

            await db.transaction(async (tx) => {
                await tx.delete('smart_scripts', where)
                for (const r of rows) {
                    await tx.insert('smart_scripts', {
                        entryorguid: r.entryorguid,
                        source_type: r.source_type,
                        id: r.id,
                        link: r.link ?? 0,
                        event_type: r.event_type,
                        event_phase_mask: r.event_phase_mask ?? 0,
                        event_chance: r.event_chance ?? 100,
                        event_flags: r.event_flags ?? 0,
                        event_param1: r.event_param1 ?? 0,
                        event_param2: r.event_param2 ?? 0,
                        event_param3: r.event_param3 ?? 0,
                        event_param4: r.event_param4 ?? 0,
                        event_param5: r.event_param5 ?? 0,
                        action_type: r.action_type,
                        action_param1: r.action_param1 ?? 0,
                        action_param2: r.action_param2 ?? 0,
                        action_param3: r.action_param3 ?? 0,
                        action_param4: r.action_param4 ?? 0,
                        action_param5: r.action_param5 ?? 0,
                        action_param6: r.action_param6 ?? 0,
                        target_type: r.target_type,
                        target_param1: r.target_param1 ?? 0,
                        target_param2: r.target_param2 ?? 0,
                        target_param3: r.target_param3 ?? 0,
                        target_param4: r.target_param4 ?? 0,
                        target_x: r.target_x ?? 0,
                        target_y: r.target_y ?? 0,
                        target_z: r.target_z ?? 0,
                        target_o: r.target_o ?? 0,
                        comment: r.comment ?? ''
                    })
                }
            })

            return { ok: true, count: rows.length }
        }
    )
}