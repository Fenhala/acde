import type { LintRule } from '@/lib/linter/types'

export const vendorRules: LintRule[] = [
    {
        id: 'VENDOR_ITEM_MISSING',
        severity: 'error',
        table: 'npc_vendor',
        description: 'item существует в item_template',
        check: async (r, ctx) => {
            if (!r.item || r.item === 0) return true
            return ctx.db.exists('item_template', { entry: r.item })
        },
        message: (r) => `item ${r.item} не найден`,
        field: 'item'
    },
    {
        id: 'VENDOR_MAXCOUNT',
        severity: 'warning',
        table: 'npc_vendor',
        description: 'maxcount >= 0',
        check: (r) => (r.maxcount ?? 0) >= 0,
        message: (r) => `maxcount=${r.maxcount} < 0`,
        field: 'maxcount'
    },
    {
        id: 'VENDOR_INCRTIME',
        severity: 'warning',
        table: 'npc_vendor',
        description: 'incrtime >= 0',
        check: (r) => (r.incrtime ?? 0) >= 0,
        message: (r) => `incrtime=${r.incrtime} < 0`,
        field: 'incrtime'
    }
]