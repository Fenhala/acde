/**
 * Экранирует значение для SQL-строки (preview / export only).
 * Все реальные операции выполняются через prepared statements.
 */
function quoteValue(v: unknown): string {
    if (v === null || v === undefined) return 'NULL'
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL'
    if (typeof v === 'boolean') return v ? '1' : '0'
    if (v instanceof Date) return `'${v.toISOString().slice(0, 19).replace('T', ' ')}'`
    return `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}

/** Генерирует SQL-строку INSERT. */
export function generateInsert(table: string, data: Record<string, unknown>): string {
    const keys = Object.keys(data)
    const vals = keys.map((k) => quoteValue(data[k]))
    return `INSERT INTO \`${table}\` (${keys
        .map((k) => `\`${k}\``)
        .join(', ')}) VALUES (${vals.join(', ')});`
}

/** Генерирует SQL-строку UPDATE. */
export function generateUpdate(
    table: string,
    data: Record<string, unknown>,
    where: Record<string, unknown>
): string {
    const sets = Object.keys(data).map((k) => `\`${k}\` = ${quoteValue(data[k])}`)
    const conds = Object.keys(where).map((k) => `\`${k}\` = ${quoteValue(where[k])}`)
    return `UPDATE \`${table}\` SET ${sets.join(', ')} WHERE ${conds.join(' AND ')};`
}

/** Генерирует SQL-строку DELETE. */
export function generateDelete(table: string, where: Record<string, unknown>): string {
    const conds = Object.keys(where).map((k) => `\`${k}\` = ${quoteValue(where[k])}`)
    return `DELETE FROM \`${table}\` WHERE ${conds.join(' AND ')};`
}