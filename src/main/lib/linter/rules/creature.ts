import type { LintRule } from '@/lib/linter/types'

const KNOWN_AI = new Set([
    '',
    'AggressorAI',
    'ReactorAI',
    'GuardAI',
    'PetAI',
    'TotemAI',
    'NullCreatureAI',
    'SmartAI',
    'PassiveAI',
    'CritterAI',
    'PossessedAI',
    'TriggerAI',
    'BossAI',
    'CombatAI',
    'TurretAI',
    'ArcherAI',
    'HealerAI',
    'WanderAI',
    'AnimalAI',
    'EscortAI',
    'WaypointAI'
])

export const creatureRules: LintRule[] = [
    {
        id: 'CREATURE_LEVEL_RANGE',
        severity: 'error',
        table: 'creature_template',
        description: 'minlevel должен быть <= maxlevel',
        check: (r) => (r.minlevel ?? 0) <= (r.maxlevel ?? 0),
        message: (r) => `minlevel (${r.minlevel}) > maxlevel (${r.maxlevel})`,
        field: 'minlevel'
    },
    {
        id: 'CREATURE_LEVEL_BOUNDS',
        severity: 'warning',
        table: 'creature_template',
        description: 'Уровень в диапазоне 1..83',
        check: (r) => {
            const min = r.minlevel ?? 1
            const max = r.maxlevel ?? 1
            return min >= 1 && min <= 83 && max >= 1 && max <= 83
        },
        message: (r) => `Уровень вне 1..83 (min=${r.minlevel}, max=${r.maxlevel})`,
        field: 'minlevel'
    },
    {
        id: 'CREATURE_SPEED_WALK',
        severity: 'warning',
        table: 'creature_template',
        description: 'speed_walk в 0.1..10',
        check: (r) => (r.speed_walk ?? 1) >= 0.1 && (r.speed_walk ?? 1) <= 10,
        message: (r) => `speed_walk=${r.speed_walk} вне диапазона 0.1..10`,
        field: 'speed_walk'
    },
    {
        id: 'CREATURE_SPEED_RUN',
        severity: 'warning',
        table: 'creature_template',
        description: 'speed_run в 0.1..10',
        check: (r) => (r.speed_run ?? 1) >= 0.1 && (r.speed_run ?? 1) <= 10,
        message: (r) => `speed_run=${r.speed_run} вне диапазона 0.1..10`,
        field: 'speed_run'
    },
    {
        id: 'CREATURE_RANK_BOUNDS',
        severity: 'warning',
        table: 'creature_template',
        description: 'rank в 0..4',
        check: (r) => (r.rank ?? 0) >= 0 && (r.rank ?? 0) <= 4,
        message: (r) => `rank=${r.rank} вне 0..4`,
        field: 'rank'
    },
    {
        id: 'CREATURE_AI_UNKNOWN',
        severity: 'warning',
        table: 'creature_template',
        description: 'AIName зарегистрирован',
        check: (r) => KNOWN_AI.has(r.AIName ?? ''),
        message: (r) => `AIName "${r.AIName}" не в списке известных`,
        field: 'AIName'
    },
    {
        id: 'CREATURE_MOVEMENT_TYPE',
        severity: 'warning',
        table: 'creature_template',
        description: 'MovementType 0..2',
        check: (r) => [0, 1, 2].includes(r.MovementType ?? 0),
        message: (r) => `MovementType=${r.MovementType} вне 0..2`,
        field: 'MovementType'
    },
    {
        id: 'CREATURE_LOOT_MISSING',
        severity: 'error',
        table: 'creature_template',
        description: 'lootid ссылается на непустую loot-таблицу',
        check: async (r, ctx) => {
            if (!r.lootid || r.lootid === 0) return true
            return ctx.db.exists('creature_loot_template', { entry: r.lootid })
        },
        message: (r) => `lootid ${r.lootid} не найден в creature_loot_template`,
        field: 'lootid'
    },
    {
        id: 'CREATURE_PICKPOCKET_MISSING',
        severity: 'warning',
        table: 'creature_template',
        description: 'pickpocketloot существует',
        check: async (r, ctx) => {
            if (!r.pickpocketloot || r.pickpocketloot === 0) return true
            return ctx.db.exists('pickpocketing_loot_template', { entry: r.pickpocketloot })
        },
        message: (r) => `pickpocketloot ${r.pickpocketloot} не найден`,
        field: 'pickpocketloot'
    },
    {
        id: 'CREATURE_SKINLOOT_MISSING',
        severity: 'warning',
        table: 'creature_template',
        description: 'skinloot существует',
        check: async (r, ctx) => {
            if (!r.skinloot || r.skinloot === 0) return true
            return ctx.db.exists('skinning_loot_template', { entry: r.skinloot })
        },
        message: (r) => `skinloot ${r.skinloot} не найден`,
        field: 'skinloot'
    },
    {
        id: 'CREATURE_NPCFLAG_VENDOR_TRAINER',
        severity: 'info',
        table: 'creature_template',
        description: 'Вендор и тренер одновременно — вероятная ошибка',
        check: (r) => {
            const f = r.npcflag ?? 0
            const isVendor = (f & 128) !== 0
            const isTrainer = (f & 16) !== 0 || (f & 32) !== 0
            return !(isVendor && isTrainer)
        },
        message: () => 'npcflag содержит и Vendor, и Trainer',
        field: 'npcflag'
    },
    {
        id: 'CREATURE_HEALTH_MODIFIER',
        severity: 'warning',
        table: 'creature_template',
        description: 'HealthModifier > 0',
        check: (r) => (r.HealthModifier ?? 1) > 0,
        message: (r) => `HealthModifier=${r.HealthModifier} должен быть > 0`,
        field: 'HealthModifier'
    },
    {
        id: 'CREATURE_MANA_MODIFIER',
        severity: 'warning',
        table: 'creature_template',
        description: 'ManaModifier > 0',
        check: (r) => (r.ManaModifier ?? 1) > 0,
        message: (r) => `ManaModifier=${r.ManaModifier} должен быть > 0`,
        field: 'ManaModifier'
    },
    {
        id: 'CREATURE_ARMOR_MODIFIER',
        severity: 'warning',
        table: 'creature_template',
        description: 'ArmorModifier > 0',
        check: (r) => (r.ArmorModifier ?? 1) > 0,
        message: (r) => `ArmorModifier=${r.ArmorModifier} должен быть > 0`,
        field: 'ArmorModifier'
    },
    {
        id: 'CREATURE_DAMAGE_MODIFIER',
        severity: 'warning',
        table: 'creature_template',
        description: 'DamageModifier > 0',
        check: (r) => (r.DamageModifier ?? 1) > 0,
        message: (r) => `DamageModifier=${r.DamageModifier} должен быть > 0`,
        field: 'DamageModifier'
    }
]