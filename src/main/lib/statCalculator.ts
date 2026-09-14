import type { EquipStats } from '@shared/types'

/**
 * Базовые параметры существа, участвующие в расчёте статов.
 */
export interface CreatureBase {
    entry: number
    minlevel?: number
    maxlevel?: number
    unit_class?: number
    HealthModifier?: number
    ManaModifier?: number
    ArmorModifier?: number
    DamageModifier?: number
}

/**
 * Подмножество полей item_template, влияющих на статы существа.
 */
export interface ItemStats {
    entry: number
    class?: number
    subclass?: number
    armor?: number
    dmg_min1?: number
    dmg_max1?: number
    delay?: number
    dmg_min2?: number
    dmg_max2?: number
    stat_type1?: number
    stat_value1?: number
    stat_type2?: number
    stat_value2?: number
    stat_type3?: number
    stat_value3?: number
    stat_type4?: number
    stat_value4?: number
    stat_type5?: number
    stat_value5?: number
    stat_type6?: number
    stat_value6?: number
    stat_type7?: number
    stat_value7?: number
    stat_type8?: number
    stat_value8?: number
    stat_type9?: number
    stat_value9?: number
    stat_type10?: number
    stat_value10?: number
}

const BASE_HP: Record<number, number> = { 1: 40, 2: 40, 4: 40, 8: 40 }
const BASE_MANA: Record<number, number> = { 1: 0, 2: 60, 4: 0, 8: 0 }
const STAT_AGILITY = 3
const STAT_INTELLECT = 5
const STAT_STAMINA = 7

/**
 * Вычисляет итоговые статы существа с учётом экипировки и модификаторов.
 */
export function computeStats(
    creature: CreatureBase,
    items: (ItemStats | undefined)[]
): EquipStats {
    const level = Math.max(
        1,
        Math.floor(((creature.minlevel ?? 1) + (creature.maxlevel ?? 1)) / 2)
    )
    let armor = 2 * level + 10
    let dmgMin = 2 + level * 0.5
    let dmgMax = 4 + level * 1.5
    let attackPower = level * 2
    let health = (BASE_HP[creature.unit_class ?? 1] ?? 40) + level * 20
    let mana = (BASE_MANA[creature.unit_class ?? 1] ?? 0) + level * 15

    for (const it of items) {
        if (!it) continue
        armor += it.armor ?? 0
        if (it.dmg_min1 != null && it.dmg_max1 != null) {
            dmgMin = Math.max(dmgMin, it.dmg_min1)
            dmgMax = Math.max(dmgMax, it.dmg_max1)
        }
        attackPower += ((it.dmg_min1 ?? 0) + (it.dmg_max1 ?? 0)) / 2

        for (let i = 1; i <= 10; i++) {
            const t = (it as Record<string, number | undefined>)[`stat_type${i}`]
            const v = (it as Record<string, number | undefined>)[`stat_value${i}`] ?? 0
            if (t === STAT_STAMINA) health += v
            else if (t === STAT_INTELLECT) mana += v * 15
            else if (t === STAT_AGILITY) attackPower += v * 2
        }
    }

    health = Math.round(health * (creature.HealthModifier ?? 1))
    mana = Math.round(mana * (creature.ManaModifier ?? 1))
    armor = Math.round(armor * (creature.ArmorModifier ?? 1))
    const dm = creature.DamageModifier ?? 1

    return {
        armor,
        damageMin: +(dmgMin * dm).toFixed(1),
        damageMax: +(dmgMax * dm).toFixed(1),
        attackPower: Math.round(attackPower),
        health,
        mana
    }
}