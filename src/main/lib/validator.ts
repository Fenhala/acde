import type { ValidationIssue } from '@shared/types'
import { isKnownFaction } from '@/lib/dbc/factions'

const AI_NAMES = new Set([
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

const LOOT_TABLES: Record<string, string> = {
    lootid: 'creature_loot_template',
    pickpocketloot: 'pickpocketing_loot_template',
    skinloot: 'skinning_loot_template'
}

const SCRIPT_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/

/**
 * Синхронная валидация правил, не требующих обращения к БД.
 * Используется и в тестах, и в UI для мгновенной обратной связи.
 */
export function validateBasic(
    table: string,
    row: Record<string, unknown>
): ValidationIssue[] {
    if (table === 'creature_template') return validateCreature(row)
    if (table === 'item_template') return validateItem(row)
    if (table === 'quest_template') return validateQuest(row)
    if (table.endsWith('_loot_template')) return validateLoot(row, table)
    if (table === 'smart_scripts') return validateSmart(row)
    if (table === 'conditions') return validateCondition(row)
    return []
}

/**
 * Асинхронная валидация, добавляющая проверки ссылочных ID через БД.
 */
export async function validateDeep(
    table: string,
    row: Record<string, unknown>
): Promise<ValidationIssue[]> {
    const issues = validateBasic(table, row)

    if (table === 'creature_template') {
        const { db } = await import('@/lib/db/manager')
        for (const [field, lootTable] of Object.entries(LOOT_TABLES)) {
            const id = Number(row[field] ?? 0)
            if (id > 0) {
                const r = await db.query<import('mysql2/promise').RowDataPacket>(
                    `SELECT 1 FROM \`${lootTable}\` WHERE entry = ? LIMIT 1`,
                    [id]
                )
                if (!r.length) {
                    issues.push({
                        severity: 'warning',
                        field,
                        message: `lootid ${id} не найден в ${lootTable}`
                    })
                }
            }
        }
    }

    return issues
}

function validateCreature(row: Record<string, unknown>): ValidationIssue[] {
    const issues: ValidationIssue[] = []
    const num = (k: string): number | undefined => {
        const v = row[k]
        return typeof v === 'number' ? v : undefined
    }

    const min = num('minlevel')
    const max = num('maxlevel')
    if (min != null && max != null && min > max) {
        issues.push({
            severity: 'error',
            field: 'minlevel',
            message: 'minlevel must be <= maxlevel'
        })
    }

    for (const f of ['faction', 'faction_A', 'faction_H']) {
        const v = num(f)
        if (v != null && !isKnownFaction(v)) {
            issues.push({
                severity: 'warning',
                field: f,
                message: `Фракция ${v} не найдена в Faction.dbc`
            })
        }
    }

    const mt = num('MovementType')
    if (mt != null && ![0, 1, 2].includes(mt)) {
        issues.push({
            severity: 'warning',
            field: 'MovementType',
            message: 'MovementType должен быть 0..2'
        })
    }

    const ai = row.AIName
    if (typeof ai === 'string' && !AI_NAMES.has(ai)) {
        issues.push({
            severity: 'warning',
            field: 'AIName',
            message: `Неизвестный AIName: ${ai}`
        })
    }

    const sn = row.ScriptName
    if (typeof sn === 'string' && sn !== '' && !SCRIPT_NAME_PATTERN.test(sn)) {
        issues.push({
            severity: 'error',
            field: 'ScriptName',
            message: 'ScriptName содержит недопустимые символы'
        })
    }

    for (const f of ['speed_walk', 'speed_run']) {
        const v = num(f)
        if (v != null && (v < 0.1 || v > 10)) {
            issues.push({
                severity: 'warning',
                field: f,
                message: `${f} должен быть 0.1..10`
            })
        }
    }

    for (const f of ['HealthModifier', 'ManaModifier', 'ArmorModifier', 'DamageModifier']) {
        const v = num(f)
        if (v != null && v <= 0) {
            issues.push({
                severity: 'warning',
                field: f,
                message: `${f} должен быть > 0`
            })
        }
    }

    return issues
}

function validateItem(row: Record<string, unknown>): ValidationIssue[] {
    const issues: ValidationIssue[] = []
    const num = (k: string): number | undefined => {
        const v = row[k]
        return typeof v === 'number' ? v : undefined
    }

    const rl = num('RequiredLevel')
    if (rl != null && (rl < 0 || rl > 80)) {
        issues.push({
            severity: 'warning',
            field: 'RequiredLevel',
            message: 'RequiredLevel должен быть 0..80'
        })
    }

    for (let i = 1; i <= 10; i++) {
        const t = num(`stat_type${i}`)
        if (t != null && (t < 0 || t > 50)) {
            issues.push({
                severity: 'warning',
                field: `stat_type${i}`,
                message: `stat_type${i} вне диапазона 0..50`
            })
        }
    }

    for (let i = 1; i <= 2; i++) {
        const a = num(`dmg_min${i}`)
        const b = num(`dmg_max${i}`)
        if (a != null && b != null && a > b) {
            issues.push({
                severity: 'error',
                field: `dmg_min${i}`,
                message: `dmg_min${i} должен быть <= dmg_max${i}`
            })
        }
    }

    return issues
}

function validateLoot(row: Record<string, unknown>, table: string): ValidationIssue[] {
    const issues: ValidationIssue[] = []
    const num = (k: string): number | undefined => {
        const v = row[k]
        return typeof v === 'number' ? v : undefined
    }

    const c = num('Chance')
    if (c != null && (c < 0 || c > 100)) {
        issues.push({
            severity: 'error',
            field: 'Chance',
            message: 'Chance должен быть 0..100'
        })
    }

    const min = num('MinCount')
    const max = num('MaxCount')
    if (min != null && max != null && min > max) {
        issues.push({
            severity: 'error',
            field: 'MinCount',
            message: 'MinCount должен быть <= MaxCount'
        })
    }

    if (table === 'reference_loot_template') {
        const r = num('Reference')
        const e = num('entry')
        if (r != null && e != null && r === e) {
            issues.push({
                severity: 'error',
                field: 'Reference',
                message: 'Циклическая ссылка reference_loot'
            })
        }
    }

    return issues
}

function validateQuest(row: Record<string, unknown>): ValidationIssue[] {
    const issues: ValidationIssue[] = []
    const num = (k: string): number | undefined => {
        const v = row[k]
        return typeof v === 'number' ? v : undefined
    }

    const ml = num('MinLevel')
    if (ml != null && (ml < 0 || ml > 80)) {
        issues.push({
            severity: 'warning',
            field: 'MinLevel',
            message: 'MinLevel должен быть 0..80'
        })
    }

    const ql = num('QuestLevel')
    if (ql != null && (ql < 1 || ql > 83)) {
        issues.push({
            severity: 'warning',
            field: 'QuestLevel',
            message: 'QuestLevel должен быть 1..83'
        })
    }

    return issues
}

function validateSmart(row: Record<string, unknown>): ValidationIssue[] {
    const issues: ValidationIssue[] = []
    if (row.event_type == null) {
        issues.push({ severity: 'error', field: 'event_type', message: 'event_type обязателен' })
    }
    if (row.action_type == null) {
        issues.push({ severity: 'error', field: 'action_type', message: 'action_type обязателен' })
    }
    if (row.target_type == null) {
        issues.push({ severity: 'error', field: 'target_type', message: 'target_type обязателен' })
    }
    return issues
}

function validateCondition(row: Record<string, unknown>): ValidationIssue[] {
    const issues: ValidationIssue[] = []
    const c = row.ConditionType
    if (typeof c !== 'number' || c < 1) {
        issues.push({
            severity: 'error',
            field: 'ConditionType',
            message: 'ConditionType обязателен'
        })
    }
    return issues
}