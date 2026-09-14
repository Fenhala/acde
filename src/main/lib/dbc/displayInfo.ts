import { DbcReader, type DbcRecord } from '@/lib/dbc/reader'
import { wowData } from '@/lib/mpq/wowData'

export interface DisplayInfoRow {
    id: number
    modelName: string
    skin1: string
    skin2: string
    skin3: string
    iconName: string
    sizeClass: number
    bloodLevel: number
}

export class DisplayInfoDbc {
    private map = new Map<number, DisplayInfoRow>()
    private modelNameByModelId = new Map<number, string>()

    async load(dir: string): Promise<number> {
        const file = await DbcReader.findFile(dir, 'CreatureDisplayInfo.dbc')
        if (!file) throw new Error('CreatureDisplayInfo.dbc не найден в ' + dir)
        const { records, strings } = await DbcReader.read(file)
        return this.consume(records, strings)
    }

    async loadFromMpq(): Promise<number> {
        const buf = await wowData.read('DBFilesClient/CreatureDisplayInfo.dbc')
        if (!buf) throw new Error('DBFilesClient/CreatureDisplayInfo.dbc не найден в MPQ')
        const { records, strings } = DbcReader.parse(buf)
        return this.consume(records, strings)
    }

    private consume(records: DbcRecord[], strings: string[]): number {
        this.map.clear()
        this.modelNameByModelId.clear()
        for (const r of records) {
            const id = r[0]
            const modelId = r[1]
            const skin1 = r[6] < strings.length ? strings[r[6]] : ''
            const skin2 = r[7] < strings.length ? strings[r[7]] : ''
            const skin3 = r[8] < strings.length ? strings[r[8]] : ''
            const iconName = r[9] < strings.length ? strings[r[9]] : ''
            this.map.set(id, {
                id,
                modelName: String(modelId),
                skin1,
                skin2,
                skin3,
                iconName,
                sizeClass: 0,
                bloodLevel: r[10] ?? 0
            })
            this.modelNameByModelId.set(modelId, skin1)
        }
        return this.map.size
    }

    get(id: number): DisplayInfoRow | undefined {
        return this.map.get(id)
    }

    getModelPath(modelId: number): string | undefined {
        return this.modelNameByModelId.get(modelId)
    }

    size(): number {
        return this.map.size
    }
}

export const displayInfoDbc = new DisplayInfoDbc()