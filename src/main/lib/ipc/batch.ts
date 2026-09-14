import { ipcMain } from 'electron'
import { db } from '@/lib/db/manager'

interface BatchUpdateArgs {
    table: string
    pk: string
    keys: (string | number)[]
    data: Record<string, unknown>
}

interface BatchDeleteArgs {
    table: string
    pk: string
    keys: (string | number)[]
}

interface CloneArgs {
    table: string
    pk: string
    key: string | number
    newKey: string | number
    related?: { table: string; fk: string; pk?: string }[]
}

export function registerBatchIpc(): void {
    ipcMain.handle('batch:update', async (_e, args: BatchUpdateArgs) => {
        const { table, pk, keys, data } = args
        if (!keys.length) return { ok: true, affected: 0 }
        const fields = Object.keys(data).filter((k) => data[k] !== undefined)
        if (!fields.length) return { ok: true, affected: 0 }

        const placeholders = keys.map(() => '?').join(',')
        const sql = `UPDATE \`${table}\` SET ${fields
            .map((f) => `\`${f}\` = ?`)
            .join(', ')} WHERE \`${pk}\` IN (${placeholders})`
        const params = [...fields.map((f) => data[f]), ...keys]
        const r = await db.exec(sql, params)
        return { ok: true, affected: r.affectedRows ?? 0 }
    })

    ipcMain.handle('batch:delete', async (_e, args: BatchDeleteArgs) => {
        const { table, pk, keys } = args
        if (!keys.length) return { ok: true, affected: 0 }
        const placeholders = keys.map(() => '?').join(',')
        const r = await db.exec(
            `DELETE FROM \`${table}\` WHERE \`${pk}\` IN (${placeholders})`,
            keys
        )
        return { ok: true, affected: r.affectedRows ?? 0 }
    })

    ipcMain.handle('batch:clone', async (_e, args: CloneArgs) => {
        const { table, pk, key, newKey, related } = args
        const src = await db.select(table, { [pk]: key }, undefined, 1)
        if (!src.rows.length) throw new Error('Источник не найден')
        const copy = { ...(src.rows[0] as Record<string, unknown>), [pk]: newKey }
        await db.insert(table, copy)

        if (related) {
            for (const rel of related) {
                const rows = await db.select(rel.table, { [rel.fk]: key })
                for (const r of rows.rows) {
                    const rc = { ...(r as Record<string, unknown>) }
                    if (rel.pk && rc[rel.pk] != null) delete rc[rel.pk]
                    rc[rel.fk] = newKey
                    await db.insert(rel.table, rc)
                }
            }
        }

        return { ok: true, newKey }
    })

    ipcMain.handle('batch:exportSql', async (_e, args: BatchDeleteArgs) => {
        const { table, pk, keys } = args
        if (!keys.length) return { sql: '' }
        const placeholders = keys.map(() => '?').join(',')
        const rows = await db.query<Record<string, unknown>>(
            `SELECT * FROM \`${table}\` WHERE \`${pk}\` IN (${placeholders})`,
            keys
        )
        const lines = rows.map((r) => {
            const ks = Object.keys(r)
            const vs = ks.map((k) => quote(r[k]))
            return `INSERT INTO \`${table}\` (${ks
                .map((k) => `\`${k}\``)
                .join(',')}) VALUES (${vs.join(',')});`
        })
        return { sql: lines.join('\n') }
    })
}

function quote(v: unknown): string {
    if (v === null || v === undefined) return 'NULL'
    if (typeof v === 'number') return String(v)
    if (typeof v === 'boolean') return v ? '1' : '0'
    if (v instanceof Date) return `'${v.toISOString().slice(0, 19).replace('T', ' ')}'`
    return `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}