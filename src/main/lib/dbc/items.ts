import { DbcReader, type DbcRecord } from '@/lib/dbc/reader'
import { wowData } from '@/lib/mpq/wowData'

export interface ItemDbcRow {
    entry: number
    class: number
    subclass: number
    unk0: number
    material: number
    displayId: number
    inventoryType: number
    sheath: number
}

export class ItemDbc {
    private map = new Map<number, ItemDbcRow>()

    async load(dir: string): Promise<number> {
        const file = await DbcReader.findFile(dir, 'Item.dbc')
        if (!file) throw new Error('Item.dbc не найден в ' + dir)
        const { records } = await DbcReader.read(file)
        return this.consume(records)
    }

    async loadFromMpq(): Promise<number> {
        const buf = await wowData.read('DBFilesClient/Item.dbc')
        if (!buf) throw new Error('DBFilesClient/Item.dbc не найден в MPQ')
        const { records } = DbcReader.parse(buf)
        return this.consume(records)
    }

    private consume(records: DbcRecord[]): number {
        this.map.clear()
        for (const r of records) {
            const row: ItemDbcRow = {
                entry: r[0],
                class: r[1],
                subclass: r[2],
                unk0: r[3],
                material: r[4],
                displayId: r[5],
                inventoryType: r[6],
                sheath: r[7]
            }
            this.map.set(row.entry, row)
        }
        return this.map.size
    }

    get(entry: number): ItemDbcRow | undefined {
        return this.map.get(entry)
    }

    has(entry: number): boolean {
        return this.map.has(entry)
    }

    size(): number {
        return this.map.size
    }
}

export const itemDbc = new ItemDbc()