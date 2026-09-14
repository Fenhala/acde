import { db } from '@/lib/db/manager'
import { displayInfoDbc } from '@/lib/dbc/displayInfo'
import type { AssetScanReport, AssetUsage } from '@shared/types'

export async function scanProject(): Promise<AssetScanReport> {
    const creature: AssetUsage[] = []
    const item: AssetUsage[] = []
    const gameobject: AssetUsage[] = []
    const broken: AssetScanReport['broken'] = []

    const creatureRows = await db.query<Record<string, any>>(
        'SELECT entry, displayid1, displayid2, displayid3, displayid4 FROM creature_template'
    )
    for (const r of creatureRows) {
        for (let i = 1; i <= 4; i++) {
            const d = Number(r[`displayid${i}`] ?? 0)
            if (d > 0) {
                creature.push({
                    table: 'creature_template',
                    entry: r.entry,
                    field: `displayid${i}`,
                    displayId: d
                })
                if (displayInfoDbc.size() > 0 && !displayInfoDbc.get(d)) {
                    broken.push({
                        table: 'creature_template',
                        entry: r.entry,
                        displayId: d,
                        reason: 'not_in_dbc'
                    })
                }
            }
        }
    }

    const itemRows = await db.query<Record<string, any>>(
        'SELECT entry, displayid FROM item_template WHERE displayid > 0'
    )
    for (const r of itemRows) {
        item.push({
            table: 'item_template',
            entry: r.entry,
            field: 'displayid',
            displayId: r.displayid
        })
    }

    const goRows = await db.query<Record<string, any>>(
        'SELECT entry, displayId FROM gameobject_template WHERE displayId > 0'
    )
    for (const r of goRows) {
        gameobject.push({
            table: 'gameobject_template',
            entry: r.entry,
            field: 'displayId',
            displayId: r.displayId
        })
    }

    const allUsed = new Map<number, string[]>()
    for (const u of creature) {
        if (!allUsed.has(u.displayId)) allUsed.set(u.displayId, [])
        allUsed.get(u.displayId)!.push(`creature#${u.entry}`)
    }
    for (const u of item) {
        if (!allUsed.has(u.displayId)) allUsed.set(u.displayId, [])
        allUsed.get(u.displayId)!.push(`item#${u.entry}`)
    }
    for (const u of gameobject) {
        if (!allUsed.has(u.displayId)) allUsed.set(u.displayId, [])
        allUsed.get(u.displayId)!.push(`gameobject#${u.entry}`)
    }

    const duplicates = Array.from(allUsed.entries())
        .filter(([, list]) => new Set(list.map((s) => s.split('#')[0])).size > 1)
        .map(([displayId, list]) => ({
            displayId,
            tables: Array.from(new Set(list.map((s) => s.split('#')[0]))),
            entries: list.map((s) => Number(s.split('#')[1]))
        }))

    return {
        scannedAt: Date.now(),
        models: { creature, item, gameobject },
        dbcSizes: { creatureDisplay: displayInfoDbc.size() },
        broken,
        unused: [],
        duplicates
    }
}

export function scanToCsv(report: AssetScanReport): string {
    const lines: string[] = []
    lines.push('category,table,entry,field,displayId')
    for (const u of report.models.creature)
        lines.push(`creature,${u.table},${u.entry},${u.field},${u.displayId}`)
    for (const u of report.models.item)
        lines.push(`item,${u.table},${u.entry},${u.field},${u.displayId}`)
    for (const u of report.models.gameobject)
        lines.push(`gameobject,${u.table},${u.entry},${u.field},${u.displayId}`)
    return lines.join('\n')
}

export function scanToJson(report: AssetScanReport): string {
    return JSON.stringify(report, null, 2)
}