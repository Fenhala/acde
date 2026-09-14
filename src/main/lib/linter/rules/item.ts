import type { LintRule } from '@/lib/linter/types'

export const itemRules: LintRule[] = [
    {
        id: 'ITEM_STATS_GAPS',
        severity: 'warning',
        table: 'item_template',
        description: 'stat_type без пропусков',
        check: (r) => {
            let firstEmpty = -1
            for (let i = 1; i <= 10; i++) {
                const t = r[`stat_type${i}`] ?? 0
                if (t === 0 && firstEmpty === -1) firstEmpty = i
                else if (t !== 0 && firstEmpty !== -1) return false
            }
            return true
        },
        message: () => 'stat_type заполнены с пропусками',
        field: 'stat_type1'
    },
    {
        id: 'ITEM_STAT_VALUE_ZERO',
        severity: 'warning',
        table: 'item_template',
        description: 'stat_value != 0 при заполненном stat_type',
        check: (r) => {
            for (let i = 1; i <= 10; i++) {
                const t = r[`stat_type${i}`] ?? 0
                const v = r[`stat_value${i}`] ?? 0
                if (t !== 0 && v === 0) return false
            }
            return true
        },
        message: (r) => {
            for (let i = 1; i <= 10; i++) {
                if ((r[`stat_type${i}`] ?? 0) !== 0 && (r[`stat_value${i}`] ?? 0) === 0) {
                    return `stat_type${i}=${r[`stat_type${i}`]} при stat_value${i}=0`
                }
            }
            return 'stat_value=0'
        },
        field: 'stat_value1'
    },
    {
        id: 'ITEM_REQUIRED_LEVEL',
        severity: 'error',
        table: 'item_template',
        description: 'RequiredLevel <= 80',
        check: (r) => (r.RequiredLevel ?? 0) <= 80,
        message: (r) => `RequiredLevel=${r.RequiredLevel} > 80`,
        field: 'RequiredLevel'
    },
    {
        id: 'ITEM_SPELL_TRIGGER',
        severity: 'warning',
        table: 'item_template',
        description: 'spellid_N имеет spelltrigger_N',
        check: (r) => {
            for (let i = 1; i <= 5; i++) {
                const id = r[`spellid_${i}`] ?? 0
                const trig = r[`spelltrigger_${i}`] ?? 0
                if (id !== 0 && trig === 0 && ![1, 2, 4, 5, 6].includes(trig)) return false
            }
            return true
        },
        message: () => 'spellid без spelltrigger',
        field: 'spelltrigger_1'
    },
    {
        id: 'ITEM_SOCKET_NO_GEMPROPS',
        severity: 'warning',
        table: 'item_template',
        description: 'socketColor_N при пустом GemProperties',
        check: (r) => {
            const hasSocket =
                (r.socketColor_1 ?? 0) || (r.socketColor_2 ?? 0) || (r.socketColor_3 ?? 0)
            if (!hasSocket) return true
            return (r.GemProperties ?? 0) !== 0 || (r.socketBonus ?? 0) !== 0
        },
        message: () => 'Сокеты без GemProperties/socketBonus',
        field: 'socketColor_1'
    },
    {
        id: 'ITEM_QUALITY_BOUNDS',
        severity: 'warning',
        table: 'item_template',
        description: 'Quality 0..6',
        check: (r) => (r.Quality ?? 0) >= 0 && (r.Quality ?? 0) <= 6,
        message: (r) => `Quality=${r.Quality} вне 0..6`,
        field: 'Quality'
    },
    {
        id: 'ITEM_BUY_SELL_PRICE',
        severity: 'warning',
        table: 'item_template',
        description: 'BuyPrice >= SellPrice',
        check: (r) => {
            const bp = r.BuyPrice ?? 0
            const sp = r.SellPrice ?? 0
            if (sp === 0) return true
            return bp >= sp
        },
        message: (r) => `BuyPrice (${r.BuyPrice}) < SellPrice (${r.SellPrice})`,
        field: 'BuyPrice'
    },
    {
        id: 'ITEM_LEVEL_REQUIRED',
        severity: 'info',
        table: 'item_template',
        description: 'ItemLevel >= RequiredLevel',
        check: (r) => {
            const ilvl = r.ItemLevel ?? 0
            const rlvl = r.RequiredLevel ?? 0
            if (rlvl === 0) return true
            return ilvl >= rlvl
        },
        message: (r) => `ItemLevel (${r.ItemLevel}) < RequiredLevel (${r.RequiredLevel})`,
        field: 'ItemLevel'
    },
    {
        id: 'ITEM_CLASS_SUBCLASS',
        severity: 'warning',
        table: 'item_template',
        description: 'Class/Subclass согласованы',
        check: (r) => {
            const c = r.class ?? 0
            const s = r.subclass ?? 0
            if (c === 0) return true
            return c >= 0 && c <= 15 && s >= 0 && s <= 25
        },
        message: (r) => `class=${r.class}, subclass=${r.subclass} вне диапазона`,
        field: 'class'
    }
]