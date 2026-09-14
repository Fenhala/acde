import fs from 'node:fs/promises'
import path from 'node:path'

export interface DbcHeader {
    magic: string
    recordCount: number
    fieldCount: number
    recordSize: number
    stringBlockSize: number
}

export interface DbcRecord {
    [columnIndex: number]: number
    stringRefs: number[]
}

export interface DbcParsed {
    header: DbcHeader
    records: DbcRecord[]
    strings: string[]
}

/**
 * Парсер DBC-файлов формата WotLK 3.3.5a.
 */
export class DbcReader {
    static async read(filePath: string): Promise<DbcParsed> {
        const buf = await fs.readFile(filePath)
        return DbcReader.parse(buf)
    }

    static parse(buf: Buffer): DbcParsed {
        if (buf.length < 20) throw new Error('DBC слишком короткий')
        const magic = buf.toString('ascii', 0, 4)
        if (magic !== 'WDBC') throw new Error(`Неверный magic ${magic}`)

        const recordCount = buf.readUInt32LE(4)
        const fieldCount = buf.readUInt32LE(8)
        const recordSize = buf.readUInt32LE(12)
        const stringBlockSize = buf.readUInt32LE(16)

        const recordsOffset = 20
        const stringBlockOffset = recordsOffset + recordCount * recordSize

        const records: DbcRecord[] = []
        for (let i = 0; i < recordCount; i++) {
            const base = recordsOffset + i * recordSize
            const rec: DbcRecord = { stringRefs: [] }
            const fieldsInRecord = Math.floor(recordSize / 4)
            for (let f = 0; f < fieldsInRecord; f++) {
                rec[f] = buf.readUInt32LE(base + f * 4)
            }
            records.push(rec)
        }

        const strings: string[] = []
        let cursor = stringBlockOffset
        const stringEnd = stringBlockOffset + stringBlockSize
        let start = cursor
        while (cursor < stringEnd) {
            if (buf[cursor] === 0) {
                strings.push(buf.toString('utf8', start, cursor))
                start = cursor + 1
            }
            cursor++
        }
        if (start < stringEnd) strings.push(buf.toString('utf8', start, stringEnd))

        return {
            header: { magic, recordCount, fieldCount, recordSize, stringBlockSize },
            records,
            strings
        }
    }

    static async findFile(dir: string, name: string): Promise<string | null> {
        try {
            const entries = await fs.readdir(dir)
            const lower = name.toLowerCase()
            const found = entries.find((e) => e.toLowerCase() === lower)
            return found ? path.join(dir, found) : null
        } catch {
            return null
        }
    }
}