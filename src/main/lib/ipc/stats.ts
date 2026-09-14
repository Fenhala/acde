import { ipcMain } from 'electron'
import {
    computeStats,
    type CreatureBase,
    type ItemStats
} from '@/lib/statCalculator'

export function registerStatsIpc(): void {
    ipcMain.handle(
        'stats:compute',
        (
            _e,
            {
                creature,
                items
            }: { creature: CreatureBase; items: (ItemStats | undefined)[] }
        ) => computeStats(creature, items)
    )
}