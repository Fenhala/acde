import { ipcMain, dialog } from 'electron'
import { itemDbc } from '@/lib/dbc/items'
import { displayInfoDbc } from '@/lib/dbc/displayInfo'
import { factionDbc } from '@/lib/dbc/faction'
import { cache } from '@/lib/cache'
import { db } from '@/lib/db/manager'
import { wowData } from '@/lib/mpq/wowData'

export function registerDbcIpc(): void {
    ipcMain.handle('dbc:pickDir', async () => {
        const r = await dialog.showOpenDialog({
            properties: ['openDirectory'],
            title: 'Выберите папку с DBC'
        })
        if (r.canceled || !r.filePaths[0]) return { ok: false }
        return { ok: true, path: r.filePaths[0] }
    })

    ipcMain.handle('dbc:load', async (_e, dir: string) => {
        const counts: Record<string, number> = {}
        try {
            counts.Item = await itemDbc.load(dir)
        } catch {
            counts.Item = -1
        }
        try {
            counts.CreatureDisplayInfo = await displayInfoDbc.load(dir)
        } catch {
            counts.CreatureDisplayInfo = -1
        }
        try {
            counts.Faction = await factionDbc.load(dir)
        } catch {
            counts.Faction = -1
        }
        return { ok: true, counts }
    })

    ipcMain.handle('dbc:loadFromMpq', async () => {
        if (!wowData.isOpen()) {
            return { ok: false, error: 'MPQ не открыт. Откройте папку Data клиента.' }
        }
        const counts: Record<string, number> = {}
        try {
            counts.Item = await itemDbc.loadFromMpq()
        } catch {
            counts.Item = -1
        }
        try {
            counts.CreatureDisplayInfo = await displayInfoDbc.loadFromMpq()
        } catch {
            counts.CreatureDisplayInfo = -1
        }
        try {
            counts.Faction = await factionDbc.loadFromMpq()
        } catch {
            counts.Faction = -1
        }
        return { ok: true, counts }
    })

    ipcMain.handle('dbc:item', (_e, entry: number) => itemDbc.get(entry) ?? null)
    ipcMain.handle('dbc:display', (_e, id: number) => displayInfoDbc.get(id) ?? null)
    ipcMain.handle('dbc:faction', (_e, id: number) => factionDbc.get(id) ?? null)
    ipcMain.handle('dbc:factionName', (_e, id: number) => factionDbc.getName(id) ?? null)

    ipcMain.handle('dbc:status', () => ({
        item: itemDbc.size(),
        display: displayInfoDbc.size(),
        faction: factionDbc.size()
    }))

    ipcMain.handle('cache:item', async (_e, entry: number) => cache.getItem(entry))
    ipcMain.handle('cache:creature', async (_e, entry: number) => cache.getCreature(entry))
    ipcMain.handle('cache:stats', () => cache.stats())
    ipcMain.handle('cache:clear', () => {
        cache.clearAll()
        return { ok: true }
    })
    ipcMain.handle('cache:invalidateItem', async (_e, entry: number) => {
        cache.invalidateItem(entry)
        return { ok: true }
    })
    ipcMain.handle('cache:invalidateCreature', async (_e, entry: number) => {
        cache.invalidateCreature(entry)
        return { ok: true }
    })

    ipcMain.handle('item:computeDps', async (_e, entry: number) => {
        const item = await cache.getItem(entry)
        if (!item) return null
        const dmgMin = item.dmg_min1 ?? 0
        const dmgMax = item.dmg_max1 ?? 0
        const delay = item.delay ?? 0
        if (!delay) return { dps: 0, avg: 0, speed: 0 }
        const avg = (dmgMin + dmgMax) / 2
        const speed = delay / 1000
        return { dps: +(avg / speed).toFixed(2), avg: +avg.toFixed(1), speed: +speed.toFixed(2) }
    })

    ipcMain.handle(
        'item:searchFuzzy',
        async (_e, { query, limit = 20 }: { query: string; limit?: number }) => {
            const rows = await db.query(
                'SELECT entry, name, Quality, ItemLevel, class, subclass FROM item_template WHERE name LIKE ? LIMIT ?',
                [`%${query}%`, limit]
            )
            return rows
        }
    )
}