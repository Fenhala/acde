import mysql, { Pool, RowDataPacket, PoolConnection } from 'mysql2/promise'
import type { DBConfig, QueryResult } from '@shared/types'
import { readonlyGuard } from '@/lib/readonlyGuard'

class DatabaseManager {
    private pool: Pool | null = null
    private current: DBConfig | null = null

    async connect(cfg: DBConfig): Promise<void> {
        if (this.pool) await this.pool.end().catch(() => undefined)
        this.pool = mysql.createPool({
            ...cfg,
            waitForConnections: true,
            connectionLimit: 10,
            connectTimeout: 10000,
            namedPlaceholders: false
        })
        const conn = await this.pool.getConnection()
        conn.release()
        this.current = cfg
        readonlyGuard.setWorldDatabase(cfg.database)
    }

    async disconnect(): Promise<void> {
        if (this.pool) {
            await this.pool.end()
            this.pool = null
            this.current = null
        }
    }

    isConnected(): boolean {
        return !!this.pool
    }

    getConfig(): DBConfig | null {
        return this.current
    }

    private ensure(): Pool {
        if (!this.pool) throw new Error('Not connected to database')
        return this.pool
    }

    private guardWrite(): void {
        if (!this.current) throw new Error('Not connected')
        readonlyGuard.assert(this.current.database)
    }

    async query<T extends RowDataPacket = RowDataPacket>(
        sql: string,
        params: unknown[] = []
    ): Promise<T[]> {
        const [rows] = await this.ensure().query<T[]>(sql, params)
        return rows
    }

    async exec(sql: string, params: unknown[] = []): Promise<QueryResult> {
        const [res] = await this.ensure().query(sql, params)
        const r = res as { affectedRows?: number; insertId?: number }
        return {
            rows: Array.isArray(res) ? (res as unknown[]) : [],
            fields: [],
            affectedRows: r.affectedRows,
            insertId: r.insertId
        }
    }

    async select(
        table: string,
        where: Record<string, unknown> = {},
        order?: string,
        limit?: number,
        offset?: number
    ): Promise<QueryResult> {
        let sql = `SELECT * FROM \`${table}\``
        const params: unknown[] = []
        const keys = Object.keys(where).filter((k) => where[k] !== undefined)
        if (keys.length) {
            sql += ' WHERE ' + keys.map((k) => `\`${k}\` = ?`).join(' AND ')
            keys.forEach((k) => params.push(where[k]))
        }
        if (order) sql += ` ORDER BY \`${order}\``
        if (limit != null) {
            sql += ' LIMIT ?'
            params.push(limit)
            if (offset != null) {
                sql += ' OFFSET ?'
                params.push(offset)
            }
        }
        const rows = await this.query(sql, params)
        return { rows, fields: rows.length ? Object.keys(rows[0]) : [] }
    }

    async insert(table: string, data: Record<string, unknown>): Promise<QueryResult> {
        this.guardWrite()
        const keys = Object.keys(data)
        const sql = `INSERT INTO \`${table}\` (${keys.map((k) => `\`${k}\``).join(',')}) VALUES (${keys
            .map(() => '?')
            .join(',')})`
        return this.exec(sql, keys.map((k) => data[k]))
    }

    async update(
        table: string,
        data: Record<string, unknown>,
        where: Record<string, unknown>
    ): Promise<QueryResult> {
        this.guardWrite()
        const keys = Object.keys(data)
        const wk = Object.keys(where)
        const sql = `UPDATE \`${table}\` SET ${keys.map((k) => `\`${k}\` = ?`).join(', ')} WHERE ${wk
            .map((k) => `\`${k}\` = ?`)
            .join(' AND ')}`
        return this.exec(sql, [...keys.map((k) => data[k]), ...wk.map((k) => where[k])])
    }

    async delete(table: string, where: Record<string, unknown>): Promise<QueryResult> {
        this.guardWrite()
        const keys = Object.keys(where)
        const sql = `DELETE FROM \`${table}\` WHERE ${keys.map((k) => `\`${k}\` = ?`).join(' AND ')}`
        return this.exec(sql, keys.map((k) => where[k]))
    }

    async transaction<T>(fn: (tx: TxDatabaseManager) => Promise<T>): Promise<T> {
        this.guardWrite()
        const conn = await this.ensure().getConnection()
        try {
            await conn.beginTransaction()
            const tx = new TxDatabaseManager(conn)
            const result = await fn(tx)
            await conn.commit()
            return result
        } catch (e) {
            await conn.rollback()
            throw e
        } finally {
            conn.release()
        }
    }
}

export class TxDatabaseManager {
    constructor(private conn: PoolConnection) { }

    async query(sql: string, params: unknown[] = []): Promise<unknown[]> {
        const [rows] = await this.conn.query(sql, params)
        return rows as unknown[]
    }

    async exec(sql: string, params: unknown[] = []): Promise<QueryResult> {
        const [res] = await this.conn.query(sql, params)
        const r = res as { affectedRows?: number; insertId?: number }
        return { rows: [], fields: [], affectedRows: r.affectedRows, insertId: r.insertId }
    }

    async insert(t: string, d: Record<string, unknown>): Promise<QueryResult> {
        const k = Object.keys(d)
        return this.exec(
            `INSERT INTO \`${t}\` (${k.map((x) => `\`${x}\``).join(',')}) VALUES (${k
                .map(() => '?')
                .join(',')})`,
            k.map((x) => d[x])
        )
    }

    async update(
        t: string,
        d: Record<string, unknown>,
        w: Record<string, unknown>
    ): Promise<QueryResult> {
        const k = Object.keys(d)
        const wk = Object.keys(w)
        return this.exec(
            `UPDATE \`${t}\` SET ${k.map((x) => `\`${x}\` = ?`).join(', ')} WHERE ${wk
                .map((x) => `\`${x}\` = ?`)
                .join(' AND ')}`,
            [...k.map((x) => d[x]), ...wk.map((x) => w[x])]
        )
    }

    async delete(t: string, w: Record<string, unknown>): Promise<QueryResult> {
        const wk = Object.keys(w)
        return this.exec(
            `DELETE FROM \`${t}\` WHERE ${wk.map((x) => `\`${x}\` = ?`).join(' AND ')}`,
            wk.map((x) => w[x])
        )
    }
}

export const db = new DatabaseManager()