import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/components/ui/tabs'
import { PropertyGrid } from '@/components/PropertyGrid'
import { useAppStore } from '@/store/appStore'

const OBJECTIVE_FIELDS = [
  'RequiredNpcOrGo1', 'RequiredNpcOrGoCount1',
  'RequiredNpcOrGo2', 'RequiredNpcOrGoCount2',
  'RequiredNpcOrGo3', 'RequiredNpcOrGoCount3',
  'RequiredNpcOrGo4', 'RequiredNpcOrGoCount4',
  'RequiredItemId1', 'RequiredItemCount1',
  'RequiredItemId2', 'RequiredItemCount2',
  'RequiredItemId3', 'RequiredItemCount3',
  'RequiredItemId4', 'RequiredItemCount4',
  'RequiredItemId5', 'RequiredItemCount5',
  'RequiredItemId6', 'RequiredItemCount6'
]

const REWARD_FIELDS = [
  'RewardItem1', 'RewardAmount1',
  'RewardItem2', 'RewardAmount2',
  'RewardItem3', 'RewardAmount3',
  'RewardItem4', 'RewardAmount4',
  'RewardMoney', 'RewardBonusMoney', 'RewardXPId',
  'RewardFactionID1', 'RewardFactionValue1', 'RewardFactionOverride1',
  'RewardFactionID2', 'RewardFactionValue2', 'RewardFactionOverride2',
  'RewardSpell', 'RewardDisplaySpell', 'RewardTitle'
]

export function QuestEditor(): JSX.Element {
  const { selectedRow, setSqlPreview, setIssues } = useAppStore()
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null)
  const [starters, setStarters] = useState<Record<string, unknown>[]>([])
  const [enders, setEnders] = useState<Record<string, unknown>[]>([])
  const [tab, setTab] = useState('main')

  useEffect(() => {
    setDraft(selectedRow ? { ...selectedRow } : null)
  }, [selectedRow])

  useEffect(() => {
    if (!draft?.ID) {
      setStarters([])
      setEnders([])
      return
    }
    void (async () => {
      const s = await window.acde.select({
        table: 'creature_queststarter',
        where: { quest: draft.ID }
      })
      setStarters(s.rows as Record<string, unknown>[])
      const e = await window.acde.select({
        table: 'creature_questender',
        where: { quest: draft.ID }
      })
      setEnders(e.rows as Record<string, unknown>[])
    })()
  }, [draft?.ID])

  useEffect(() => {
    if (!draft) return
    const isNew = !draft.ID
    void (async () => {
      const sql = await window.acde.previewSql({
        action: isNew ? 'insert' : 'update',
        table: 'quest_template',
        data: draft,
        where: { ID: draft.ID }
      })
      setSqlPreview(sql)
      setIssues(await window.acde.validate({ table: 'quest_template', row: draft }))
    })()
  }, [draft, setSqlPreview, setIssues])

  const save = async (): Promise<void> => {
    if (!draft) return
    const isNew = !draft.ID
    try {
      if (isNew) {
        const id = prompt('ID квеста:', '90000')
        if (!id) return
        draft.ID = Number(id)
        await window.acde.insert({ table: 'quest_template', data: draft })
      } else {
        await window.acde.update({
          table: 'quest_template',
          data: draft,
          where: { ID: draft.ID }
        })
      }
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const addStarter = async (): Promise<void> => {
    if (!draft?.ID) return
    const e = prompt('creature entry (стартер):')
    if (!e) return
    await window.acde.insert({
      table: 'creature_queststarter',
      data: { id: Number(e), quest: draft.ID }
    })
    const s = await window.acde.select({
      table: 'creature_queststarter',
      where: { quest: draft.ID }
    })
    setStarters(s.rows as Record<string, unknown>[])
  }

  const addEnder = async (): Promise<void> => {
    if (!draft?.ID) return
    const e = prompt('creature entry (эндер):')
    if (!e) return
    await window.acde.insert({
      table: 'creature_questender',
      data: { id: Number(e), quest: draft.ID }
    })
    const s = await window.acde.select({
      table: 'creature_questender',
      where: { quest: draft.ID }
    })
    setEnders(s.rows as Record<string, unknown>[])
  }

  const removeLink = async (table: string, id: number): Promise<void> => {
    if (!draft?.ID) return
    await window.acde.delete({ table, where: { id, quest: draft.ID } })
    if (table === 'creature_queststarter') {
      setStarters(starters.filter((x) => x.id !== id))
    } else {
      setEnders(enders.filter((x) => x.id !== id))
    }
  }

  if (!draft) {
    return <div className="p-6 text-sm text-muted-foreground">Выберите квест</div>
  }

  const objectiveRow = pickFields(draft, OBJECTIVE_FIELDS)
  const rewardRow = pickFields(draft, REWARD_FIELDS)
  const mainRow = omitFields(draft, [...OBJECTIVE_FIELDS, ...REWARD_FIELDS])

  const merge = (patch: Record<string, unknown>): void =>
    setDraft({ ...draft, ...patch })

  return (
    <div className="flex h-full flex-col">
      <Tabs value={tab} onValueChange={setTab} className="flex h-full flex-col">
        <TabsList>
          <TabsTrigger value="main">Основное</TabsTrigger>
          <TabsTrigger value="objectives">Цели</TabsTrigger>
          <TabsTrigger value="rewards">Награды</TabsTrigger>
          <TabsTrigger value="links">Привязки</TabsTrigger>
          <TabsTrigger value="preview">Предпросмотр</TabsTrigger>
        </TabsList>
        <div className="flex-1 overflow-auto">
          <TabsContent value="main">
            <PropertyGrid
              row={mainRow}
              onChange={merge}
              columns={3}
              readOnlyKeys={['ID']}
            />
          </TabsContent>
          <TabsContent value="objectives">
            <PropertyGrid row={objectiveRow} onChange={merge} columns={4} />
          </TabsContent>
          <TabsContent value="rewards">
            <PropertyGrid row={rewardRow} onChange={merge} columns={3} />
          </TabsContent>
          <TabsContent value="links">
            <div className="grid grid-cols-2 gap-3 p-3">
              <div className="rounded-md border p-2">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                  Стартеры (creature_queststarter)
                  <Button size="sm" variant="outline" onClick={addStarter}>
                    +
                  </Button>
                </div>
                {starters.map((s) => (
                  <div
                    key={String(s.id)}
                    className="flex items-center justify-between py-0.5 text-xs"
                  >
                    <span>creature {String(s.id)}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void removeLink('creature_queststarter', Number(s.id))}
                    >
                      ×
                    </Button>
                  </div>
                ))}
                {starters.length === 0 && (
                  <div className="text-xs text-muted-foreground">Нет</div>
                )}
              </div>
              <div className="rounded-md border p-2">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                  Эндеры (creature_questender)
                  <Button size="sm" variant="outline" onClick={addEnder}>
                    +
                  </Button>
                </div>
                {enders.map((s) => (
                  <div
                    key={String(s.id)}
                    className="flex items-center justify-between py-0.5 text-xs"
                  >
                    <span>creature {String(s.id)}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void removeLink('creature_questender', Number(s.id))}
                    >
                      ×
                    </Button>
                  </div>
                ))}
                {enders.length === 0 && (
                  <div className="text-xs text-muted-foreground">Нет</div>
                )}
              </div>
            </div>
          </TabsContent>
          <TabsContent value="preview">
            <div className="max-w-3xl space-y-2 p-4 text-sm">
              <h3 className="font-semibold">
                {String(draft.LogTitle || draft.Title || '(без названия)')}
              </h3>
              <div className="text-xs text-muted-foreground">
                Уровень {String(draft.QuestLevel ?? '')} · MinLevel{' '}
                {String(draft.MinLevel ?? '')} · Зона {String(draft.ZoneOrSort ?? '')}
              </div>
              <hr className="border-border" />
              <div className="whitespace-pre-wrap text-xs leading-relaxed">
                {String(draft.Details ?? '(нет описания)')}
              </div>
              <hr className="border-border" />
              <div className="text-xs">
                <div className="mb-1 font-semibold">Цели:</div>
                {String(draft.LogDescription ?? '(нет описания целей)')}
              </div>
              <div className="text-xs">
                <div className="mb-1 font-semibold">Завершение:</div>
                {String(draft.QuestCompletionLog ?? '(нет)')}
              </div>
            </div>
          </TabsContent>
        </div>
      </Tabs>
      <div className="flex justify-end border-t p-2">
        <Button size="sm" onClick={save}>
          Сохранить
        </Button>
      </div>
    </div>
  )
}

function pickFields(
  row: Record<string, unknown>,
  fields: string[]
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const f of fields) if (f in row) out[f] = row[f]
  return out
}

function omitFields(
  row: Record<string, unknown>,
  fields: string[]
): Record<string, unknown> {
  const set = new Set(fields)
  const out: Record<string, unknown> = {}
  for (const k of Object.keys(row)) if (!set.has(k)) out[k] = row[k]
  return out
}