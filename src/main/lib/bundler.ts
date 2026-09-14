import { db } from '@/lib/db/manager'
import { generateInsert } from '@/lib/sqlGenerator'

export interface BundleSpec {
    table: string
    pk: string
    fk: string
    pkChild?: string
}

export const BUNDLES: Record<string, BundleSpec[]> = {
    creature_template: [
        { table: 'creature_template', pk: 'entry', fk: 'entry' },
        { table: 'creature_template_addon', pk: 'entry', fk: 'entry' },
        { table: 'creature_template_spell', pk: 'CreatureID', fk: 'CreatureID' },
        { table: 'creature_template_resistance', pk: 'CreatureID', fk: 'CreatureID' },
        { table: 'creature_template_movement', pk: 'CreatureId', fk: 'CreatureId' },
        { table: 'creature_equip_template', pk: 'CreatureID', fk: 'CreatureID' },
        { table: 'creature_loot_template', pk: 'entry', fk: 'entry' },
        { table: 'pickpocketing_loot_template', pk: 'entry', fk: 'entry' },
        { table: 'skinning_loot_template', pk: 'entry', fk: 'entry' },
        { table: 'creature_onkill_reputation', pk: 'creature_id', fk: 'creature_id' },
        { table: 'creature_queststarter', pk: 'id', fk: 'id' },
        { table: 'creature_questender', pk: 'id', fk: 'id' },
        { table: 'npc_vendor', pk: 'entry', fk: 'entry' },
        { table: 'smart_scripts', pk: 'entryorguid', fk: 'entryorguid' }
    ],
    item_template: [
        { table: 'item_template', pk: 'entry', fk: 'entry' },
        { table: 'item_loot_template', pk: 'entry', fk: 'entry' },
        { table: 'disenchant_loot_template', pk: 'entry', fk: 'entry' },
        { table: 'prospecting_loot_template', pk: 'entry', fk: 'entry' },
        { table: 'milling_loot_template', pk: 'entry', fk: 'entry' }
    ],
    quest_template: [
        { table: 'quest_template', pk: 'ID', fk: 'ID' },
        { table: 'quest_template_addon', pk: 'ID', fk: 'ID' },
        { table: 'creature_queststarter', pk: 'quest', fk: 'quest' },
        { table: 'creature_questender', pk: 'quest', fk: 'quest' }
    ],
    gameobject_template: [
        { table: 'gameobject_template', pk: 'entry', fk: 'entry' },
        { table: 'gameobject_loot_template', pk: 'entry', fk: 'entry' }
    ]
}

/**
 * Собирает SQL-пакет: INSERT-ы для сущности и всех её связей из BUNDLES.
 */
export async function buildBundle(table: string, keyValue: string | number): Promise<string> {
    const specs = BUNDLES[table]
    if (!specs) {
        const rows = await db.select(table, { entry: keyValue })
        return rows.rows.map((r) => generateInsert(table, r as Record<string, unknown>)).join('\n')
    }

    const lines: string[] = []
    lines.push('-- ============================================')
    lines.push(`-- ACDE bundle for ${table} #${keyValue}`)
    lines.push(`-- Generated: ${new Date().toISOString()}`)
    lines.push('-- ============================================')
    lines.push('')

    for (const spec of specs) {
        const where: Record<string, unknown> = { [spec.fk]: keyValue }
        const res = await db.select(spec.table, where)
        if (!res.rows.length) continue

        lines.push(`-- Table: ${spec.table} (${res.rows.length} rows)`)
        for (const row of res.rows) {
            lines.push(generateInsert(spec.table, row as Record<string, unknown>))
        }
        lines.push('')
    }

    return lines.join('\n')
}