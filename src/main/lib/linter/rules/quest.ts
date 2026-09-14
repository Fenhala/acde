import type { LintRule } from '@/lib/linter/types'

export const questRules: LintRule[] = [
    {
        id: 'QUEST_REQUIRED_LEVEL',
        severity: 'error',
        table: 'quest_template',
        description: 'RequiredLevel <= 80',
        check: (r) => (r.RequiredLevel ?? 0) <= 80,
        message: (r) => `RequiredLevel=${r.RequiredLevel} > 80`,
        field: 'RequiredLevel',
        pkField: 'ID'
    },
    {
        id: 'QUEST_MIN_LEVEL',
        severity: 'warning',
        table: 'quest_template',
        description: 'MinLevel 0..80',
        check: (r) => {
            const l = r.MinLevel ?? 0
            return l >= 0 && l <= 80
        },
        message: (r) => `MinLevel=${r.MinLevel} вне 0..80`,
        field: 'MinLevel',
        pkField: 'ID'
    },
    {
        id: 'QUEST_LEVEL_BOUNDS',
        severity: 'warning',
        table: 'quest_template',
        description: 'QuestLevel 1..83',
        check: (r) => {
            const l = r.QuestLevel ?? 1
            return l >= 1 && l <= 83
        },
        message: (r) => `QuestLevel=${r.QuestLevel} вне 1..83`,
        field: 'QuestLevel',
        pkField: 'ID'
    },
    {
        id: 'QUEST_REWARD_ITEM_MISSING',
        severity: 'error',
        table: 'quest_template',
        description: 'RewardItem существует',
        check: async (r, ctx) => {
            for (let i = 1; i <= 4; i++) {
                const item = r[`RewardItem${i}`] ?? 0
                if (item === 0) continue
                if (!(await ctx.db.exists('item_template', { entry: item }))) return false
            }
            return true
        },
        message: (r) => {
            for (let i = 1; i <= 4; i++) {
                if ((r[`RewardItem${i}`] ?? 0) !== 0) {
                    return `RewardItem${i} = ${r[`RewardItem${i}`]} не найден`
                }
            }
            return 'RewardItem не найден'
        },
        field: 'RewardItem1',
        pkField: 'ID'
    },
    {
        id: 'QUEST_NEXT_MISSING',
        severity: 'warning',
        table: 'quest_template',
        description: 'NextQuestId существует',
        check: async (r, ctx) => {
            const id = r.NextQuestId ?? 0
            if (id === 0) return true
            return ctx.db.exists('quest_template', { ID: id })
        },
        message: (r) => `NextQuestId ${r.NextQuestId} не найден`,
        field: 'NextQuestId',
        pkField: 'ID'
    },
    {
        id: 'QUEST_PREV_MISSING',
        severity: 'warning',
        table: 'quest_template',
        description: 'PrevQuestId существует',
        check: async (r, ctx) => {
            const id = r.PrevQuestId ?? 0
            if (id === 0) return true
            return ctx.db.exists('quest_template', { ID: id })
        },
        message: (r) => `PrevQuestId ${r.PrevQuestId} не найден`,
        field: 'PrevQuestId',
        pkField: 'ID'
    }
]