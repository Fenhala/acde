import { db } from '@/lib/db/manager'
import type {
    BatchCondition,
    BatchExecuteResult,
    BatchPreview,
    BatchSpec
} from '@shared/types'

const ALLOWED_OPS = new Set(['update', 'insert', 'delete', 'replace', 'arithmetic'])
const FORBIDDEN_KEYWORDS = /\b(drop|truncate|alter|create|grant|revoke|shutdown)\b/i

export function buildWhere(conds: BatchCondition[]): { sql: string; params: unknown[] } {
    if (!conds.length) return { sql: '', params: [] }
    const parts: string[] = []
    const params: unknown[] = []
    for (const c of conds) {
        if (c.op === 'IN') {
            const arr = Array.isArray(c.value)
                ? c.value
                : String(c.value).split(',').map((s) => s.trim())
            if (!arr.length) continue
            parts.push(`\`${c.field}\` IN (${arr.map(() => '?').join(',')})`)
            params.push(...arr)
        } else if (c.op === 'LIKE') {
            parts.push(`\`${c.field}\` LIKE ?`)
            params.push(String(c.value))
        } else {
            parts.push(`\`${c.field}\` ${c.op} ?`)
            params.push(c.value)
        }
    }
    return { sql: parts.length ? ' WHERE ' + parts.join(' AND ') : '', params }
}

export function buildSql(spec: BatchSpec): { sql: string; params: unknown[] } {
    if (!ALLOWED_OPS.has(spec.op)) throw new Error(`Операция ${spec.op} запрещена`)
    const where = buildWhere(spec.where)

    if (spec.op === 'delete') {
        if (!where.sql) throw new Error('DELETE без WHERE запрещён')
        return { sql: `DELETE FROM \`${spec.table}\`${where.sql}`, params: where.params }
    }

    if (spec.op === 'update') {
        if (!spec.set) throw new Error('Не указано поле для изменения')
        if (!where.sql) throw new Error('UPDATE без WHERE запрещён')
        return {
            sql: `UPDATE \`${spec.table}\` SET \`${spec.set.field}\` = ?${where.sql}`,
            params: [spec.set.value, ...where.params]
        }
    }

    if (spec.op === 'arithmetic') {
        if (!spec.arithmetic) throw new Error('Не указана арифметическая операция')
        if (!where.sql) throw new Error('UPDATE без WHERE запрещён')
        const a = spec.arithmetic
        return {
            sql: `UPDATE \`${spec.table}\` SET \`${a.field}\` = \`${a.field}\` ${a.op} ?${where.sql}`,
            params: [a.value, ...where.params]
        }
    }

    if (spec.op === 'replace') {
        if (!spec.replace) throw new Error('Не указаны параметры REPLACE')
        if (!where.sql) throw new Error('REPLACE без WHERE запрещён')
        return {
            sql: `UPDATE \`${spec.table}\` SET \`${spec.replace.field}\` = REPLACE(\`${spec.replace.field}\`, ?, ?)${where.sql}`,
            params: [spec.replace.find, spec.replace.replaceWith, ...where.params]
        }
    }

    if (spec.op === 'insert') {
        if (!spec.insertTemplate) throw new Error('Не указан шаблон INSERT')
        const keys = Object.keys(spec.insertTemplate)
        return {
            sql: `INSERT INTO \`${spec.table}\` (${keys.map((k) => `\`${k}\``).join(',')}) VALUES (${keys
                .map(() => '?')
                .join(',')})`,
            params: keys.map((k) => spec.insertTemplate![k])
        }
    }

    throw new Error(`Неподдерживаемая операция: ${spec.op}`)
}

export function assertSafeSql(sql: string): void {
    if (FORBIDDEN_KEYWORDS.test(sql)) {
        throw new Error('SQL содержит запрещённые конструкции')
    }
}

export async function buildPreview(spec: BatchSpec): Promise<BatchPreview> {
    const warnings: string[] = []
    const { sql, params } = buildSql(spec)
    assertSafeSql(sql)

    if (!spec.where.length && spec.op !== 'insert') {
        warnings.push('WHERE пуст — операция затронет всю таблицу')
    }

    const countSql =
        spec.op === 'insert'
            ? ''
            : `SELECT COUNT(*) AS c FROM \`${spec.table}\`${buildWhere(spec.where).sql}`

    let affected = spec.insertCount ?? 1
    if (countSql) {
        const r = await db.query<{ c: number } & import('mysql2/promise').RowDataPacket>(
            countSql,
            buildWhere(spec.where).params
        )
        affected = Number(r[0]?.c ?? 0)
    }

    let sample: BatchPreview['sample'] = []
    if (spec.op !== 'insert' && affected > 0) {
        const pk = guessPk(spec.table)
        const selectSql = `SELECT * FROM \`${spec.table}\`${buildWhere(spec.where).sql} LIMIT 10`
        const rows = await db.query<Record<string, unknown>>(
            selectSql,
            buildWhere(spec.where).params
        )
        sample = rows.map((r) => {
            const before = { ...r }
            const after = { ...r }
            if (spec.op === 'update' && spec.set) after[spec.set.field] = spec.set.value
            if (spec.op === 'arithmetic' && spec.arithmetic) {
                const cur = Number(after[spec.arithmetic.field] ?? 0)
                const v = spec.arithmetic.value
                after[spec.arithmetic.field] =
                    spec.arithmetic.op === '+'
                        ? cur + v
                        : spec.arithmetic.op === '-'
                            ? cur - v
                            : spec.arithmetic.op === '*'
                                ? cur * v
                                : cur / v
            }
            if (spec.op === 'replace' && spec.replace) {
                const cur = String(after[spec.replace.field] ?? '')
                after[spec.replace.field] = cur
                    .split(spec.replace.find)
                    .join(spec.replace.replaceWith)
            }
            return { key: r[pk] as string | number, before, after }
        })
    }

    return { sql, affected, sample, warnings }
}

export async function executeBatch(spec: BatchSpec): Promise<BatchExecuteResult> {
    const { sql, params } = buildSql(spec)
    assertSafeSql(sql)
    const affected = (await buildPreview(spec)).affected
    const backupTable = `_acde_backup_${spec.table}_${Date.now()}`
    const logId = `batch_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

    if (spec.op === 'insert') {
        try {
            await db.query(sql, params)
            return { ok: true, affected, backupTable: '', logId }
        } catch (e: unknown) {
            return {
                ok: false,
                affected: 0,
                backupTable: '',
                logId,
                error: e instanceof Error ? e.message : String(e)
            }
        }
    }

    try {
        await db.transaction(async (tx) => {
            await tx.query(`CREATE TABLE \`${backupTable}\` LIKE \`${spec.table}\``)
            const whereClause = buildWhere(spec.where).sql
            await tx.query(
                `INSERT INTO \`${backupTable}\` SELECT * FROM \`${spec.table}\`${whereClause}`,
                buildWhere(spec.where).params
            )
            await tx.query(sql, params)
        })
        return { ok: true, affected, backupTable, logId }
    } catch (e: unknown) {
        return {
            ok: false,
            affected: 0,
            backupTable,
            logId,
            error: e instanceof Error ? e.message : String(e)
        }
    }
}

export async function rollbackBatch(
    backupTable: string,
    table: string,
    pk: string
): Promise<void> {
    if (!backupTable) throw new Error('Нет backup-таблицы для отката')
    await db.transaction(async (tx) => {
        const rows = (await tx.query(
            `SELECT \`${pk}\` FROM \`${backupTable}\``
        )) as Record<string, unknown>[]
        for (const r of rows) {
            await tx.query(`DELETE FROM \`${table}\` WHERE \`${pk}\` = ?`, [r[pk]])
        }
        await tx.query(`INSERT INTO \`${table}\` SELECT * FROM \`${backupTable}\``)
        await tx.query(`DROP TABLE \`${backupTable}\``)
    })
}

function guessPk(table: string): string {
    if (table === 'creature_template') return 'entry'
    if (table === 'item_template') return 'entry'
    if (table === 'quest_template') return 'ID'
    if (table === 'smart_scripts') return 'entryorguid'
    if (table === 'conditions') return 'SourceEntry'
    if (table.endsWith('_loot_template')) return 'entry'
    return 'entry'
}