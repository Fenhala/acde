import { DbcReader, type DbcRecord } from '@/lib/dbc/reader'
import { wowData } from '@/lib/mpq/wowData'

export interface FactionRow {
    id: number
    reputationIndex: number
    reputationRaceMask: [number, number, number, number]
    baseReputation: [number, number, number, number]
    team: number
}

export class FactionDbc {
    private map = new Map<number, FactionRow>()
    private names = new Map<number, string>()

    async load(dir: string): Promise<number> {
        const file = await DbcReader.findFile(dir, 'Faction.dbc')
        if (!file) throw new Error('Faction.dbc не найден в ' + dir)
        const { records, strings } = await DbcReader.read(file)
        return this.consume(records, strings)
    }

    async loadFromMpq(): Promise<number> {
        const buf = await wowData.read('DBFilesClient/Faction.dbc')
        if (!buf) throw new Error('DBFilesClient/Faction.dbc не найден в MPQ')
        const { records, strings } = DbcReader.parse(buf)
        return this.consume(records, strings)
    }

    private consume(records: DbcRecord[], strings: string[]): number {
        this.map.clear()
        this.names.clear()
        for (const r of records) {
            const id = r[0]
            const row: FactionRow = {
                id,
                reputationIndex: r[1],
                reputationRaceMask: [r[2], r[3], r[4], r[5]],
                baseReputation: [r[6], r[7], r[8], r[9]],
                team: r[11] ?? 0
            }
            this.map.set(id, row)
            const nameRef = r[12]
            if (nameRef < strings.length) this.names.set(id, strings[nameRef])
        }
        return this.map.size
    }

    has(id: number): boolean {
        return id === 0 || this.map.has(id)
    }

    get(id: number): FactionRow | undefined {
        return this.map.get(id)
    }

    getName(id: number): string | undefined {
        return this.names.get(id)
    }

    size(): number {
        return this.map.size
    }
}

export const factionDbc = new FactionDbc()