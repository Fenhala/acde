import { useEffect, useMemo, useState } from 'react'
import { Copy, FileDiff, RotateCcw, RotateCw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/components/ui/tabs'
import { PropertyGrid } from '@/components/PropertyGrid'
import { useAppStore } from '@/store/appStore'
import { useHistory } from '@/hooks/useHistory'
import { clearDraft, loadDraft, useAutosave } from '@/hooks/useAutosave'
import { useDirty } from '@/hooks/useDirty'

const STAT_GROUPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const DMG_GROUPS = [1, 2]
const SPELL_GROUPS = [1, 2, 3, 4, 5]
const SOCKET_GROUPS = [1, 2, 3]

const STAT_NAMES: Record<number, string> = {
  0: '—',
  1: 'Health',
  2: 'Mana',
  3: 'Agility',
  4: 'Strength',
  5: 'Intellect',
  6: 'Spirit',
  7: 'Stamina',
  12: 'Defense Skill',
  13: 'Dodge Rating',
  14: 'Parry Rating',
  15: 'Block Rating',
  16: 'Hit Melee Rating',
  17: 'Hit Ranged Rating',
  18: 'Hit Spell Rating',
  19: 'Crit Melee Rating',
  20: 'Crit Ranged Rating',
  21: 'Crit Spell Rating',
  31: 'Hit Rating',
  32: 'Crit Rating',
  35: 'Resilience Rating',
  36: 'Haste Rating',
  37: 'Expertise Rating',
  38: 'Attack Power',
  39: 'Ranged Attack Power',
  41: 'Spell Healing Done',
  42: 'Spell Damage Done',
  43: 'Mana Regeneration',
  44: 'Armor Penetration Rating',
  45: 'Spell Power',
  46: 'Health Regen',
  47: 'Spell Penetration',
  48: 'Block Value'
}

export function ItemEditor(): JSX.Element {
  const { selectedRow, setSqlPreview, setIssues, writeAllowed } = useAppStore()
  const history = useHistory<Record<string, unknown> | null>(
    selectedRow ? { ...selectedRow } : null
  )
  const [draft, setDraft] = useState<Record<string, unknown> | null>(
    selectedRow ? { ...selectedRow } : null
  )
  const [dps, setDps] = useState<{ dps: number; avg: number; speed: number } | null>(null)
  const [tab, setTab] = useState('main')
  const dirty = useDirty(selectedRow, draft)

  useEffect(() => {
    if (selectedRow) {
      const init = { ...selectedRow }
      setDraft(init)
      history.reset(init)
    } else {
      setDraft(null)
      history.reset(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRow])

  useEffect(() => {
    if (history.value) setDraft(history.value)
  }, [history.value])

  useEffect(() => {
    if (!draft) return
    void (async () => {
      const isNew = !draft.entry
      const sql = await window.acde.previewSql({
        action: isNew ? 'insert' : 'update',
        table: 'item_template',
        data: dirty.dirty ? dirty.diff : draft,
        where: { entry: draft.entry }
      })
      setSqlPreview(sql)
      setIssues(await window.acde.validate({ table: 'item_template', row: draft }))
      if (draft.entry && (draft.class === 2 || draft.class === 4)) {
        const d = await window.acde.computeDps(Number(draft.entry))
        setDps(d)
      } else {
        setDps(null)
      }
    })()
  }, [draft, dirty.diff, dirty.dirty, setSqlPreview, setIssues])

  const update = (patch: Record<string, unknown>): void => {
    if (!draft) return
    history.set({ ...draft, ...patch })
  }

  useAutosave(draft?.entry ? `item_${draft.entry}` : null, draft, !!draft)

  useEffect(() => {
    if (!draft?.entry) return
    const k = `item_${draft.entry}`
    void loadDraft<Record<string, unknown>>(k).then((d) => {
      if (d) {
        const restore = confirm('Найден несохранённый черновик. Восстановить?')
        if (restore) {
          history.set(d)
          setDraft(d)
        } else {
          void clearDraft(k)
        }
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRow?.entry])

  const save = async (): Promise<void> => {
    if (!draft || !writeAllowed) {
      alert('Запись запрещена (read-only режим)')
      return
    }
    const isNew = !draft.entry
    try {
      if (isNew) {
        const id = prompt('Entry предмета:', '90000')
        if (!id) return
        draft.entry = Number(id)
        await window.acde.insert({ table: 'item_template', data: draft })
      } else {
        await window.acde.update({
          table: 'item_template',
          data: draft,
          where: { entry: draft.entry }
        })
        await window.acde.cacheInvalidateItem(Number(draft.entry))
      }
      await clearDraft(`item_${draft.entry}`)
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const copyStatsFrom = async (): Promise<void> => {
    const from = prompt('Entry предмета-источника для копирования статов:')
    if (!from) return
    const src = await window.acde.cacheItem(Number(from))
    if (!src) {
      alert('Предмет не найден')
      return
    }
    const patch: Record<string, unknown> = {}
    for (let i = 1; i <= 10; i++) {
      patch[`stat_type${i}`] = (src as Record<string, unknown>)[`stat_type${i}`] ?? 0
      patch[`stat_value${i}`] = (src as Record<string, unknown>)[`stat_value${i}`] ?? 0
    }
    patch.StatsCount = (src as Record<string, unknown>).StatsCount ?? 0
    patch.armor = (src as Record<string, unknown>).armor ?? 0
    for (const r of ['holy_res', 'fire_res', 'nature_res', 'frost_res', 'shadow_res', 'arcane_res']) {
      patch[r] = (src as Record<string, unknown>)[r] ?? 0
    }
    for (let i = 1; i <= 2; i++) {
      patch[`dmg_min${i}`] = (src as Record<string, unknown>)[`dmg_min${i}`] ?? 0
      patch[`dmg_max${i}`] = (src as Record<string, unknown>)[`dmg_max${i}`] ?? 0
      patch[`dmg_type${i}`] = (src as Record<string, unknown>)[`dmg_type${i}`] ?? 0
    }
    patch.delay = (src as Record<string, unknown>).delay ?? 0
    update(patch)
  }

  const exportDiff = async (): Promise<void> => {
    if (!dirty.dirty) {
      alert('Нет изменений')
      return
    }
    const sql = await window.acde.previewSql({
      action: 'update',
      table: 'item_template',
      data: dirty.diff,
      where: { entry: draft?.entry }
    })
    await navigator.clipboard.writeText(sql)
    alert(`Скопировано изменений: ${dirty.changes.length}`)
  }

  const mainFields = useMemo(
    () => omitFields(draft ?? {}, collectGroupFields()),
    [draft]
  )

  if (!draft) {
    return <div className="p-6 text-sm text-muted-foreground">Выберите предмет</div>
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b bg-muted/30 px-2 py-1">
        <Button
          size="icon"
          variant="ghost"
          disabled={!history.canUndo}
          onClick={history.undo}
          title="Undo (Ctrl+Z)"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          disabled={!history.canRedo}
          onClick={history.redo}
          title="Redo (Ctrl+Y)"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </Button>
        <div className="text-xs text-muted-foreground">
          История: {history.index + 1}/{history.history.length}
        </div>
        {dirty.dirty && (
          <div className="text-xs text-yellow-500">● {dirty.changes.length} изм.</div>
        )}
        <div className="flex-1" />
        <Button size="sm" variant="outline" onClick={exportDiff} disabled={!dirty.dirty}>
          <FileDiff className="h-3.5 w-3.5" /> Экспорт изменений
        </Button>
        <Button size="sm" variant="outline" onClick={copyStatsFrom}>
          <Copy className="h-3.5 w-3.5" /> Копировать статы
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="flex h-full flex-col">
        <TabsList>
          <TabsTrigger value="main">Основное</TabsTrigger>
          <TabsTrigger value="stats">Статы</TabsTrigger>
          <TabsTrigger value="damage">Урон / DPS</TabsTrigger>
          <TabsTrigger value="spells">Спеллы</TabsTrigger>
          <TabsTrigger value="sockets">Сокеты / Прочее</TabsTrigger>
        </TabsList>
        <div className="flex-1 overflow-auto">
          <TabsContent value="main">
            <PropertyGrid
              row={mainFields}
              onChange={update}
              columns={4}
              readOnlyKeys={['entry']}
            />
          </TabsContent>

          <TabsContent value="stats">
            <div className="grid grid-cols-2 gap-3 p-3">
              <div className="space-y-2 rounded-md border p-3">
                <div className="text-xs font-semibold">
                  Характеристики (StatsCount={String(draft.StatsCount ?? 0)})
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <Label>Type</Label>
                  <Label>Value</Label>
                  <span />
                  {STAT_GROUPS.map((i) => (
                    <StatRow
                      key={i}
                      i={i}
                      type={Number(draft[`stat_type${i}`] ?? 0)}
                      value={Number(draft[`stat_value${i}`] ?? 0)}
                      onChange={update}
                    />
                  ))}
                </div>
              </div>
              <div className="space-y-2 rounded-md border p-3">
                <div className="text-xs font-semibold">Резисты / Броня</div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    'armor',
                    'holy_res',
                    'fire_res',
                    'nature_res',
                    'frost_res',
                    'shadow_res',
                    'arcane_res',
                    'block'
                  ].map((f) => (
                    <LabeledInput
                      key={f}
                      label={f}
                      value={Number(draft[f] ?? 0)}
                      onChange={(v) => update({ [f]: v })}
                    />
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="damage">
            <div className="grid grid-cols-2 gap-3 p-3">
              <div className="space-y-2 rounded-md border p-3">
                <div className="text-xs font-semibold">Урон</div>
                <div className="grid grid-cols-3 gap-2">
                  <Label>Min</Label>
                  <Label>Max</Label>
                  <Label>Type</Label>
                  {DMG_GROUPS.map((i) => (
                    <DamageRow
                      key={i}
                      i={i}
                      min={Number(draft[`dmg_min${i}`] ?? 0)}
                      max={Number(draft[`dmg_max${i}`] ?? 0)}
                      type={Number(draft[`dmg_type${i}`] ?? 0)}
                      onChange={update}
                    />
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <LabeledInput
                    label="Delay (мс)"
                    value={Number(draft.delay ?? 0)}
                    onChange={(v) => update({ delay: v })}
                  />
                  <LabeledInput
                    label="ArmorDamageModifier"
                    value={Number(draft.ArmorDamageModifier ?? 0)}
                    onChange={(v) => update({ ArmorDamageModifier: v })}
                  />
                  <LabeledInput
                    label="AmmoType"
                    value={Number(draft.ammo_type ?? 0)}
                    onChange={(v) => update({ ammo_type: v })}
                  />
                  <LabeledInput
                    label="RangedModRange"
                    value={Number(draft.RangedModRange ?? 0)}
                    onChange={(v) => update({ RangedModRange: v })}
                  />
                </div>
              </div>
              <div className="space-y-2 rounded-md border p-3">
                <div className="text-xs font-semibold">DPS-калькулятор</div>
                {dps ? (
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div>
                      <div className="text-[10px] text-muted-foreground">DPS</div>
                      <div className="text-xl font-semibold">{dps.dps}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">Avg dmg</div>
                      <div className="text-xl font-semibold">{dps.avg}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">Speed</div>
                      <div className="text-xl font-semibold">{dps.speed}</div>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground">
                    Калькулятор доступен для оружия (class 2) при delay &gt; 0.
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="spells">
            <div className="space-y-2 p-3">
              {SPELL_GROUPS.map((i) => (
                <div key={i} className="rounded-md border p-2">
                  <div className="mb-1 text-xs font-semibold">Spell #{i}</div>
                  <div className="grid grid-cols-7 gap-1">
                    {[
                      'spellid',
                      'spelltrigger',
                      'spellcharges',
                      'spellppmRate',
                      'spellcooldown',
                      'spellcategory',
                      'spellcategorycooldown'
                    ].map((base) => {
                      const key = base === 'spellid' ? `spellid_${i}` : `${base}_${i}`
                      return (
                        <LabeledInput
                          key={key}
                          label={base}
                          value={Number(draft[key] ?? 0)}
                          onChange={(v) => update({ [key]: v })}
                        />
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="sockets">
            <div className="grid grid-cols-2 gap-3 p-3">
              <div className="space-y-2 rounded-md border p-3">
                <div className="text-xs font-semibold">Сокеты</div>
                {SOCKET_GROUPS.map((i) => (
                  <div key={i} className="grid grid-cols-2 gap-2">
                    <LabeledInput
                      label={`Color ${i}`}
                      value={Number(draft[`socketColor_${i}`] ?? 0)}
                      onChange={(v) => update({ [`socketColor_${i}`]: v })}
                    />
                    <LabeledInput
                      label={`Content ${i}`}
                      value={Number(draft[`socketContent_${i}`] ?? 0)}
                      onChange={(v) => update({ [`socketContent_${i}`]: v })}
                    />
                  </div>
                ))}
                <LabeledInput
                  label="socketBonus"
                  value={Number(draft.socketBonus ?? 0)}
                  onChange={(v) => update({ socketBonus: v })}
                />
                <LabeledInput
                  label="GemProperties"
                  value={Number(draft.GemProperties ?? 0)}
                  onChange={(v) => update({ GemProperties: v })}
                />
              </div>
              <div className="space-y-2 rounded-md border p-3">
                <div className="text-xs font-semibold">Прочее</div>
                {[
                  'MaxDurability',
                  'itemset',
                  'randomproperty',
                  'randomsuffix',
                  'DisenchantID',
                  'RequiredDisenchantSkill'
                ].map((f) => (
                  <LabeledInput
                    key={f}
                    label={f}
                    value={Number(draft[f] ?? 0)}
                    onChange={(v) => update({ [f]: v })}
                  />
                ))}
              </div>
            </div>
          </TabsContent>
        </div>
      </Tabs>

      <div className="flex justify-end gap-2 border-t p-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if (!draft?.entry) return
            if (!confirm('Удалить черновик?')) return
            void clearDraft(`item_${draft.entry}`)
          }}
        >
          <Trash2 className="h-3.5 w-3.5" /> Удалить черновик
        </Button>
        <Button size="sm" onClick={save} disabled={!writeAllowed}>
          Сохранить
        </Button>
      </div>
    </div>
  )
}

function StatRow({
  i,
  type,
  value,
  onChange
}: {
  i: number
  type: number
  value: number
  onChange: (patch: Record<string, unknown>) => void
}): JSX.Element {
  return (
    <>
      <div className="flex items-center gap-1">
        <Input
          type="number"
          className="h-7 w-14 text-xs"
          value={type}
          onChange={(e) => onChange({ [`stat_type${i}`]: +e.target.value })}
        />
        <span className="truncate text-[10px] text-muted-foreground">
          {STAT_NAMES[type] ?? ''}
        </span>
      </div>
      <Input
        type="number"
        className="h-7 text-xs"
        value={value}
        onChange={(e) => onChange({ [`stat_value${i}`]: +e.target.value })}
      />
      <div className="self-center text-[10px] text-muted-foreground">#{i}</div>
    </>
  )
}

function DamageRow({
  i,
  min,
  max,
  type,
  onChange
}: {
  i: number
  min: number
  max: number
  type: number
  onChange: (patch: Record<string, unknown>) => void
}): JSX.Element {
  return (
    <>
      <Input
        type="number"
        className="h-7 text-xs"
        value={min}
        onChange={(e) => onChange({ [`dmg_min${i}`]: +e.target.value })}
      />
      <Input
        type="number"
        className="h-7 text-xs"
        value={max}
        onChange={(e) => onChange({ [`dmg_max${i}`]: +e.target.value })}
      />
      <Input
        type="number"
        className="h-7 text-xs"
        value={type}
        onChange={(e) => onChange({ [`dmg_type${i}`]: +e.target.value })}
      />
    </>
  )
}

function LabeledInput({
  label,
  value,
  onChange
}: {
  label: string
  value: number
  onChange: (v: number) => void
}): JSX.Element {
  return (
    <div>
      <Label>{label}</Label>
      <Input
        type="number"
        className="h-7 text-xs"
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
    </div>
  )
}

function collectGroupFields(): string[] {
  const out: string[] = []
  for (let i = 1; i <= 10; i++) out.push(`stat_type${i}`, `stat_value${i}`)
  for (let i = 1; i <= 2; i++) out.push(`dmg_min${i}`, `dmg_max${i}`, `dmg_type${i}`)
  for (let i = 1; i <= 5; i++)
    out.push(
      `spellid_${i}`,
      `spelltrigger_${i}`,
      `spellcharges_${i}`,
      `spellppmRate_${i}`,
      `spellcooldown_${i}`,
      `spellcategory_${i}`,
      `spellcategorycooldown_${i}`
    )
  for (let i = 1; i <= 3; i++) out.push(`socketColor_${i}`, `socketContent_${i}`)
  out.push(
    'armor',
    'holy_res',
    'fire_res',
    'nature_res',
    'frost_res',
    'shadow_res',
    'arcane_res',
    'block',
    'delay',
    'ArmorDamageModifier',
    'ammo_type',
    'RangedModRange',
    'socketBonus',
    'GemProperties',
    'MaxDurability',
    'itemset',
    'randomproperty',
    'randomsuffix',
    'DisenchantID',
    'RequiredDisenchantSkill'
  )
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