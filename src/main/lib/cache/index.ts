import { db } from '@/lib/db/manager'
import { TtlCache } from '@/lib/cache/store'

export interface CachedItem {
    entry: number
    name: string
    class: number
    subclass: number
    Quality: number
    ItemLevel: number
    RequiredLevel: number
    displayid: number
    armor: number
    dmg_min1: number
    dmg_max1: number
    delay: number
    InventoryType: number
    [k: string]: unknown
}

export interface CachedCreature {
    entry: number
    name: string
    minlevel: number
    maxlevel: number
    faction: number
    rank: number
    [k: string]: unknown
}

class CacheManager {
    readonly items = new TtlCache<CachedItem>(10 * 60 * 1000)
    readonly creatures = new TtlCache<CachedCreature>(10 * 60 * 1000)

    async getItem(entry: number): Promise<CachedItem | null> {
        const c = this.items.get(entry)
        if (c) return c
        const rows = await db.query<CachedItem & import('mysql2/promise').RowDataPacket>(
            'SELECT * FROM item_template WHERE entry = ? LIMIT 1',
            [entry]
        )
        if (!rows.length) return null
        this.items.set(entry, rows[0])
        return rows[0]
    }

    async getCreature(entry: number): Promise<CachedCreature | null> {
        const c = this.creatures.get(entry)
        if (c) return c
        const rows = await db.query<CachedCreature & import('mysql2/promise').RowDataPacket>(
            'SELECT * FROM creature_template WHERE entry = ? LIMIT 1',
            [entry]
        )
        if (!rows.length) return null
        this.creatures.set(entry, rows[0])
        return rows[0]
    }

    invalidateItem(entry: number): void {
        this.items.delete(entry)
    }

    invalidateCreature(entry: number): void {
        this.creatures.delete(entry)
    }

    clearAll(): void {
        this.items.clear()
        this.creatures.clear()
    }

    stats(): { items: number; creatures: number } {
        return { items: this.items.size(), creatures: this.creatures.size() }
    }
}

export const cache = new CacheManager()