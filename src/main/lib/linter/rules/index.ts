import type { LintRule } from '@/lib/linter/types'
import { creatureRules } from '@/lib/linter/rules/creature'
import { equipRules } from '@/lib/linter/rules/equip'
import { itemRules } from '@/lib/linter/rules/item'
import { lootRules } from '@/lib/linter/rules/loot'
import { questRules } from '@/lib/linter/rules/quest'
import { smartRules } from '@/lib/linter/rules/smart'
import { conditionRules } from '@/lib/linter/rules/conditions'
import { vendorRules } from '@/lib/linter/rules/vendor'

export const ALL_RULES: LintRule[] = [
    ...creatureRules,
    ...equipRules,
    ...itemRules,
    ...lootRules,
    ...questRules,
    ...smartRules,
    ...conditionRules,
    ...vendorRules
]

export const LOOT_TABLES = [
    'creature_loot_template',
    'gameobject_loot_template',
    'item_loot_template',
    'reference_loot_template',
    'disenchant_loot_template',
    'prospecting_loot_template',
    'milling_loot_template',
    'pickpocketing_loot_template',
    'skinning_loot_template',
    'spell_loot_template',
    'mail_loot_template',
    'fishing_loot_template'
]

export function resolveTable(rule: LintRule): string[] {
    if (rule.table === '*_loot_template') return LOOT_TABLES
    return [rule.table]
}

export function pkOf(table: string, explicit?: string): string {
    if (explicit) return explicit
    if (table === 'creature_template') return 'entry'
    if (table === 'creature_equip_template') return 'CreatureID'
    if (table === 'item_template') return 'entry'
    if (table === 'quest_template') return 'ID'
    if (table === 'smart_scripts') return 'entryorguid'
    if (table === 'conditions') return 'SourceEntry'
    if (table === 'npc_vendor') return 'entry'
    if (table.endsWith('_loot_template')) return 'entry'
    return 'entry'
}