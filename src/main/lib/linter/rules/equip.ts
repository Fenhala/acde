import type { LintRule } from '@/lib/linter/types'

const WEAPON_CLASS = 2
const ARMOR_CLASS = 4
const RANGED_INV = new Set([15, 25, 26])
const SHIELD_SUBCLASS = 6

export const equipRules: LintRule[] = [
    {
        id: 'EQUIP_ITEM1_MISSING',
        severity: 'error',
        table: 'creature_equip_template',
        description: 'ItemID1 существует в item_template',
        check: async (r, ctx) => {
            if (!r.ItemID1 || r.ItemID1 === 0) return true
            return ctx.db.exists('item_template', { entry: r.ItemID1 })
        },
        message: (r) => `ItemID1 ${r.ItemID1} не найден в item_template`,
        field: 'ItemID1',
        pkField: 'CreatureID'
    },
    {
        id: 'EQUIP_ITEM2_MISSING',
        severity: 'error',
        table: 'creature_equip_template',
        description: 'ItemID2 существует',
        check: async (r, ctx) => {
            if (!r.ItemID2 || r.ItemID2 === 0) return true
            return ctx.db.exists('item_template', { entry: r.ItemID2 })
        },
        message: (r) => `ItemID2 ${r.ItemID2} не найден`,
        field: 'ItemID2',
        pkField: 'CreatureID'
    },
    {
        id: 'EQUIP_ITEM3_MISSING',
        severity: 'error',
        table: 'creature_equip_template',
        description: 'ItemID3 существует',
        check: async (r, ctx) => {
            if (!r.ItemID3 || r.ItemID3 === 0) return true
            return ctx.db.exists('item_template', { entry: r.ItemID3 })
        },
        message: (r) => `ItemID3 ${r.ItemID3} не найден`,
        field: 'ItemID3',
        pkField: 'CreatureID'
    },
    {
        id: 'EQUIP_TYPE_MISMATCH_MAIN',
        severity: 'warning',
        table: 'creature_equip_template',
        description: 'ItemID1 — оружие',
        check: async (r, ctx) => {
            if (!r.ItemID1 || r.ItemID1 === 0) return true
            const item = await ctx.cache.item(r.ItemID1)
            if (!item) return true
            return item.class === WEAPON_CLASS
        },
        message: (r) => `ItemID1 ${r.ItemID1} не является оружием`,
        field: 'ItemID1',
        pkField: 'CreatureID'
    },
    {
        id: 'EQUIP_TYPE_MISMATCH_OFF',
        severity: 'warning',
        table: 'creature_equip_template',
        description: 'ItemID2 — оружие или щит',
        check: async (r, ctx) => {
            if (!r.ItemID2 || r.ItemID2 === 0) return true
            const item = await ctx.cache.item(r.ItemID2)
            if (!item) return true
            if (item.class === WEAPON_CLASS) return true
            if (item.class === ARMOR_CLASS && item.subclass === SHIELD_SUBCLASS) return true
            return false
        },
        message: (r) => `ItemID2 ${r.ItemID2} не является оружием или щитом`,
        field: 'ItemID2',
        pkField: 'CreatureID'
    },
    {
        id: 'EQUIP_TYPE_MISMATCH_RANGED',
        severity: 'warning',
        table: 'creature_equip_template',
        description: 'ItemID3 — оружие дальнего боя',
        check: async (r, ctx) => {
            if (!r.ItemID3 || r.ItemID3 === 0) return true
            const item = await ctx.cache.item(r.ItemID3)
            if (!item) return true
            return item.class === WEAPON_CLASS && RANGED_INV.has(Number(item.InventoryType ?? 0))
        },
        message: (r) => `ItemID3 ${r.ItemID3} не является оружием дальнего боя`,
        field: 'ItemID3',
        pkField: 'CreatureID'
    },
    {
        id: 'EQUIP_DUPLICATE_SLOTS',
        severity: 'info',
        table: 'creature_equip_template',
        description: 'ItemID1 != ItemID2',
        check: (r) =>
            (r.ItemID1 ?? 0) !== (r.ItemID2 ?? 0) || (r.ItemID1 ?? 0) === 0,
        message: () => 'ItemID1 и ItemID2 совпадают',
        field: 'ItemID1',
        pkField: 'CreatureID'
    }
]