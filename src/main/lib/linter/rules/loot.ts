import type { LintRule } from '@/lib/linter/types'

export const lootRules: LintRule[] = [
    {
        id: 'LOOT_CHANCE_RANGE',
        severity: 'error',
        table: '*_loot_template',
        description: 'Chance 0..100',
        check: (r) => (r.Chance ?? 0) >= 0 && (r.Chance ?? 0) <= 100,
        message: (r) => `Chance=${r.Chance} вне 0..100`,
        field: 'Chance'
    },
    {
        id: 'LOOT_MIN_MAX_COUNT',
        severity: 'error',
        table: '*_loot_template',
        description: 'MinCount <= MaxCount',
        check: (r) => (r.MinCount ?? 0) <= (r.MaxCount ?? 0),
        message: (r) => `MinCount=${r.MinCount} > MaxCount=${r.MaxCount}`,
        field: 'MinCount'
    },
    {
        id: 'LOOT_ITEM_OR_REFERENCE',
        severity: 'error',
        table: '*_loot_template',
        description: 'Item и Reference взаимоисключающие',
        check: (r) => {
            const item = r.item ?? 0
            const ref = r.Reference ?? 0
            return !(item !== 0 && ref !== 0)
        },
        message: () => 'Заполнены и item, и Reference',
        field: 'item'
    },
    {
        id: 'LOOT_ITEM_MISSING',
        severity: 'error',
        table: '*_loot_template',
        description: 'item существует в item_template',
        check: async (r, ctx) => {
            if (!r.item || r.item === 0) return true
            return ctx.db.exists('item_template', { entry: r.item })
        },
        message: (r) => `item ${r.item} не найден`,
        field: 'item'
    },
    {
        id: 'LOOT_REFERENCE_MISSING',
        severity: 'error',
        table: '*_loot_template',
        description: 'Reference существует',
        check: async (r, ctx) => {
            if (!r.Reference || r.Reference === 0) return true
            return ctx.db.exists('reference_loot_template', { entry: r.Reference })
        },
        message: (r) => `Reference ${r.Reference} не найден`,
        field: 'Reference'
    },
    {
        id: 'LOOT_REFERENCE_SELF',
        severity: 'error',
        table: '*_loot_template',
        description: 'Reference != entry (нет самомссылки)',
        check: (r) => !(r.Reference && r.entry && r.Reference === r.entry),
        message: () => 'Reference ссылается на самого себя',
        field: 'Reference'
    }
]