import { ipcMain } from 'electron'
import { db } from '@/lib/db/manager'
import { validateDeep } from '@/lib/validator'
import { generateInsert, generateUpdate, generateDelete } from '@/lib/sqlGenerator'
import { readonlyGuard } from '@/lib/readonlyGuard'
import type { DBConfig, QueryResult } from '@shared/types'

interface SelectArgs {
    table: string
    where?: Record<string, unknown>
    order?: string
    limit?: number
    offset?: number
}

interface QueryArgs {
    sql: string
    params?: unknown[]
}

export function registerDbIpc(): void {
    ipcMain.handle('db:connect', async (_e, cfg: DBConfig) => {
        await db.connect(cfg)
        return { ok: true }
    })

    ipcMain.handle('db:disconnect', async () => {
        await db.disconnect()
        return { ok: true }
    })

    ipcMain.handle('db:status', () => ({
        connected: db.isConnected(),
        config: db.getConfig()
    }))

    ipcMain.handle('db:readonly', () => ({
        world: readonlyGuard.getWorldDatabase(),
        writeAllowed: readonlyGuard.isWriteAllowed(readonlyGuard.getWorldDatabase())
    }))

    ipcMain.handle('db:select', async (_e, args: SelectArgs): Promise<QueryResult> => {
        return db.select(args.table, args.where ?? {}, args.order, args.limit, args.offset)
    })

    ipcMain.handle('db:query', async (_e, args: QueryArgs): Promise<QueryResult> => {
        const rows = await db.query(args.sql, args.params ?? [])
        return { rows, fields: rows.length ? Object.keys(rows[0]) : [] }
    })

    ipcMain.handle(
        'db:insert',
        async (_e, { table, data }: { table: string; data: Record<string, unknown> }) =>
            db.insert(table, data)
    )

    ipcMain.handle(
        'db:update',
        async (
            _e,
            {
                table,
                data,
                where
            }: {
                table: string
                data: Record<string, unknown>
                where: Record<string, unknown>
            }
        ) => db.update(table, data, where)
    )

    ipcMain.handle(
        'db:delete',
        async (_e, { table, where }: { table: string; where: Record<string, unknown> }) =>
            db.delete(table, where)
    )

    ipcMain.handle(
        'db:count',
        async (_e, { table, where }: { table: string; where?: Record<string, unknown> }) => {
            const sql = `SELECT COUNT(*) AS c FROM \`${table}\`` + buildWhere(where)
            const r = await db.query<{ c: number } & import('mysql2/promise').RowDataPacket>(
                sql,
                whereVals(where)
            )
            return Number(r[0]?.c ?? 0)
        }
    )

    ipcMain.handle(
        'db:countWhere',
        async (_e, { table, where }: { table: string; where: Record<string, unknown> }) => {
            const sql = `SELECT COUNT(*) AS c FROM \`${table}\`` + buildWhere(where)
            const r = await db.query<{ c: number } & import('mysql2/promise').RowDataPacket>(
                sql,
                whereVals(where)
            )
            return Number(r[0]?.c ?? 0)
        }
    )

    ipcMain.handle(
        'db:search',
        async (
            _e,
            {
                table,
                column,
                query,
                limit
            }: { table: string; column: string; query: string; limit?: number }
        ): Promise<QueryResult> => {
            const rows = await db.query(
                `SELECT * FROM \`${table}\` WHERE \`${column}\` LIKE ? LIMIT ?`,
                [`%${query}%`, limit ?? 50]
            )
            return { rows, fields: rows.length ? Object.keys(rows[0]) : [] }
        }
    )

    ipcMain.handle(
        'db:searchMulti',
        async (
            _e,
            {
                table,
                columns,
                query,
                limit
            }: { table: string; columns: string[]; query: string; limit?: number }
        ): Promise<QueryResult> => {
            const where = columns.map((c) => `\`${c}\` LIKE ?`).join(' OR ')
            const params: unknown[] = columns.map(() => `%${query}%`)
            params.push(limit ?? 50)
            const rows = await db.query(`SELECT * FROM \`${table}\` WHERE ${where} LIMIT ?`, params)
            return { rows, fields: rows.length ? Object.keys(rows[0]) : [] }
        }
    )

    ipcMain.handle('db:tables', async (): Promise<string[]> => {
        const rows = await db.query<
            Record<string, string> & import('mysql2/promise').RowDataPacket
        >('SHOW TABLES')
        return rows.map((r) => Object.values(r)[0] as string)
    })

    ipcMain.handle(
        'db:exists',
        async (
            _e,
            { table, column, value }: { table: string; column: string; value: unknown }
        ): Promise<boolean> => {
            const r = await db.query(
                `SELECT 1 FROM \`${table}\` WHERE \`${column}\` = ? LIMIT 1`,
                [value]
            )
            return r.length > 0
        }
    )

    ipcMain.handle(
        'sql:preview',
        (
            _e,
            {
                action,
                table,
                data,
                where
            }: {
                action: 'insert' | 'update' | 'delete'
                table: string
                data?: Record<string, unknown>
                where?: Record<string, unknown>
            }
        ): string => {
            if (action === 'insert') return generateInsert(table, data ?? {})
            if (action === 'update') return generateUpdate(table, data ?? {}, where ?? {})
            return generateDelete(table, where ?? {})
        }
    )

    ipcMain.handle(
        'validate',
        async (_e, { table, row }: { table: string; row: Record<string, unknown> }) =>
            validateDeep(table, row)
    )
}

function buildWhere(where: Record<string, unknown> = {}): string {
    const k = Object.keys(where).filter((x) => where[x] !== undefined)
    return k.length ? ' WHERE ' + k.map((x) => `\`${x}\` = ?`).join(' AND ') : ''
}

function whereVals(where: Record<string, unknown> = {}): unknown[] {
    return Object.keys(where)
        .filter((k) => where[k] !== undefined)
        .map((k) => where[k])
}