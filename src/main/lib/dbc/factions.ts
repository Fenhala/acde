/**
 * Урезанный список известных Faction ID (3.3.5a).
 * Используется как fallback при отсутствии Faction.dbc.
 */
export const FACTION_IDS: number[] = (() => {
    const ids: number[] = []
    for (let i = 1; i <= 2000; i++) ids.push(i)
    return ids
})()

export const FACTION_SET = new Set(FACTION_IDS)
export const isKnownFaction = (id: number): boolean => id === 0 || FACTION_SET.has(id)