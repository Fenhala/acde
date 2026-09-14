import { db } from '@/lib/db/manager'
import { cache } from '@/lib/cache'
import { factionDbc } from '@/lib/dbc/faction'
import { itemDbc } from '@/lib/dbc/items'
import { displayInfoDbc } from '@/lib/dbc/displayInfo'
import type { LinterDb, LinterDbc, LinterCache, RuleContext } from '@/lib/linter/types'

export const linterDb: LinterDb = {
    async exists(table, where) {
        const keys = Object.keys(where)
        if (!keys.length) return false
        const sql = `SELECT 1 FROM \`${table}\` WHERE ${keys
            .map((k) => `\`${k}\` = ?`)
            .join(' AND ')} LIMIT 1`
        const rows = await db.query(sql, keys.map((k) => where[k]))
        return rows.length > 0
    },
    async count(table, where) {
        const keys = Object.keys(where)
        const whereSql = keys.length
            ? ' WHERE ' + keys.map((k) => `\`${k}\` = ?`).join(' AND ')
            : ''
        const rows = await db.query<{ c: number } & import('mysql2/promise').RowDataPacket>(
            `SELECT COUNT(*) AS c FROM \`${table}\`${whereSql}`,
            keys.map((k) => where[k])
        )
        return Number(rows[0]?.c ?? 0)
    },
    async query(sql, params = []) {
        return db.query(sql, params) as Promise<any[]>
    },
    async select(table, where = {}, limit) {
        const res = await db.select(table, where, undefined, limit)
        return res.rows
    }
}

export const linterDbc: LinterDbc = {
    faction: {
        has: (id) => factionDbc.has(id),
        getName: (id) => factionDbc.getName(id)
    },
    item: {
        has: (id) => itemDbc.has(id),
        get: (id) => itemDbc.get(id)
    },
    display: {
        has: (id) => displayInfoDbc.get(id) !== undefined,
        get: (id) => displayInfoDbc.get(id)
    }
}

export const linterCache: LinterCache = {
    item: (entry) => cache.getItem(entry),
    creature: (entry) => cache.getCreature(entry)
}

export function makeContext(): RuleContext {
    return { db: linterDb, dbc: linterDbc, cache: linterCache }
}