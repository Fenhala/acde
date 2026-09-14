import { useEffect, useState } from 'react'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/components/ui/tabs'
import { Creature3DPreview } from '@/components/Creature3DPreview'
import type { EquipStats } from '@shared/types'

interface Props {
  creature: Record<string, unknown>
}

interface EquipSet {
  ID: number
  ItemID1: number
  ItemID2: number
  ItemID3: number
}

export function EquipTab({ creature }: Props): JSX.Element | null {
  const [sets, setSets] = useState<EquipSet[]>([])
  const [active, setActive] = useState(0)
  const [items, setItems] = useState<Record<number, Record<string, unknown>>>({})
  const [stats, setStats] = useState<EquipStats | null>(null)
  const [baseline, setBaseline] = useState<EquipStats | null>(null)
  const [view, setView] = useState('sets')

  const load = async (): Promise<void> => {
    const res = await window.acde.select({
      table: 'creature_equip_template',
      where: { CreatureID: creature.entry },
      order: 'ID'
    })
    const rows: EquipSet[] = res.rows.length
      ? (res.rows as EquipSet[])
      : [{ ID: 1, ItemID1: 0, ItemID2: 0, ItemID3: 0 }]
    setSets(rows)
    setActive(0)
  }

  useEffect(() => {
    if (creature.entry) void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creature.entry])

  const current = sets[active]

  useEffect(() => {
    if (!current) return
    const ids = [current.ItemID1, current.ItemID2, current.ItemID3].filter((x) => x > 0)
    void (async () => {
      const map: Record<number, Record<string, unknown>> = {}
      for (const id of ids) {
        const it = await window.acde.cacheItem(id)
        if (it) map[id] = it as Record<string, unknown>
      }
      setItems(map)
      const itmStats = ids.map((id) => map[id]).filter(Boolean)
      const base = await window.acde.computeStats({ creature, items: [] })
      const withEq = await window.acde.computeStats({ creature, items: itmStats })
      setBaseline(base)
      setStats(withEq)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, creature])

  const updateItem = (slot: 1 | 2 | 3, value: number): void => {
    const s = sets.slice()
    ;(s[active] as unknown as Record<string, number>)[`ItemID${slot}`] = value
    setSets(s)
  }

  const saveSet = async (): Promise<void> => {
    if (!current) return
    try {
      const exists = await window.acde.select({
        table: 'creature_equip_template',
        where: { CreatureID: creature.entry, ID: current.ID },
        limit: 1
      })
      const data = {
        CreatureID: creature.entry,
        ID: current.ID,
        ItemID1: current.ItemID1,
        ItemID2: current.ItemID2,
        ItemID3: current.ItemID3
      }
      if (exists.rows.length) {
        await window.acde.update({
          table: 'creature_equip_template',
          data,
          where: { CreatureID: creature.entry, ID: current.ID }
        })
      } else {
        await window.acde.insert({ table: 'creature_equip_template', data })
      }
      alert('Набор сохранён')
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const addSet = (): void => {
    const nextId = Math.max(0, ...sets.map((s) => s.ID)) + 1
    setSets([...sets, { ID: nextId, ItemID1: 0, ItemID2: 0, ItemID3: 0 }])
    setActive(sets.length)
  }

  const templateExport = (): void => {
    if (!current) return
    const tpl = JSON.stringify({
      ItemID1: current.ItemID1,
      ItemID2: current.ItemID2,
      ItemID3: current.ItemID3
    })
    void navigator.clipboard.writeText(tpl)
    alert('Шаблон скопирован в буфер обмена')
  }

  const templateImport = (): void => {
    const s = prompt('Вставьте JSON шаблона:')
    if (!s) return
    try {
      const tpl = JSON.parse(s)
      const s2 = sets.slice()
      Object.assign(s2[active], tpl)
      setSets(s2)
    } catch {
      alert('Неверный JSON')
    }
  }

  if (!current) return null

  return (
    <Tabs value={view} onValueChange={setView} className="flex h-full flex-col">
      <TabsList>
        <TabsTrigger value="sets">Слоты</TabsTrigger>
        <TabsTrigger value="3d">3D-предпросмотр</TabsTrigger>
        <TabsTrigger value="stats">Статы</TabsTrigger>
      </TabsList>
      <div className="flex-1 overflow-auto p-3">
        <TabsContent value="sets">
          <div className="grid max-w-2xl grid-cols-1 gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Label>Наборы:</Label>
              {sets.map((s, i) => (
                <Button
                  key={s.ID}
                  size="sm"
                  variant={i === active ? 'default' : 'outline'}
                  onClick={() => setActive(i)}
                >
                  {s.ID}
                </Button>
              ))}
              <Button size="sm" variant="outline" onClick={addSet}>
                +
              </Button>
            </div>
            <SlotEditor
              label="Правая рука (ItemID1)"
              value={current.ItemID1}
              onChange={(v) => updateItem(1, v)}
              item={items[current.ItemID1]}
            />
            <SlotEditor
              label="Левая рука (ItemID2)"
              value={current.ItemID2}
              onChange={(v) => updateItem(2, v)}
              item={items[current.ItemID2]}
            />
            <SlotEditor
              label="Ranged (ItemID3)"
              value={current.ItemID3}
              onChange={(v) => updateItem(3, v)}
              item={items[current.ItemID3]}
            />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={saveSet}>
                Сохранить набор
              </Button>
              <Button size="sm" variant="outline" onClick={templateExport}>
                Экспорт шаблона
              </Button>
              <Button size="sm" variant="outline" onClick={templateImport}>
                Импорт шаблона
              </Button>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="3d">
          <Creature3DPreview
            creature={creature}
            items={{
              slot1: current.ItemID1,
              slot2: current.ItemID2,
              slot3: current.ItemID3
            }}
          />
        </TabsContent>
        <TabsContent value="stats">
          {stats && baseline && (
            <table className="w-full max-w-md text-xs">
              <thead>
                <tr className="border-b">
                  <th className="py-1 text-left">Параметр</th>
                  <th className="text-right">Базовые</th>
                  <th className="text-right">С экип.</th>
                </tr>
              </thead>
              <tbody>
                <Row label="Armor" a={baseline.armor} b={stats.armor} />
                <Row label="Damage min" a={baseline.damageMin} b={stats.damageMin} />
                <Row label="Damage max" a={baseline.damageMax} b={stats.damageMax} />
                <Row label="Attack Power" a={baseline.attackPower} b={stats.attackPower} />
                <Row label="Health" a={baseline.health} b={stats.health} />
                <Row label="Mana" a={baseline.mana} b={stats.mana} />
              </tbody>
            </table>
          )}
        </TabsContent>
      </div>
    </Tabs>
  )
}

function SlotEditor({
  label,
  value,
  onChange,
  item
}: {
  label: string
  value: number
  onChange: (v: number) => void
  item?: Record<string, unknown>
}): JSX.Element {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Record<string, unknown>[]>([])

  useEffect(() => {
    if (!q) {
      setResults([])
      return
    }
    const t = setTimeout(async () => {
      const r = await window.acde.search({
        table: 'item_template',
        column: 'name',
        query: q,
        limit: 8
      })
      setResults(r.rows as Record<string, unknown>[])
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  return (
    <div className="rounded-md border bg-card p-2">
      <Label>{label}</Label>
      <div className="mt-1 flex gap-2">
        <Input
          type="number"
          value={value}
          onChange={(e) => onChange(+e.target.value)}
          className="h-8 w-32"
        />
        <Input
          placeholder="Поиск предмета…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-8 flex-1"
        />
      </div>
      {item && (
        <div className="mt-1 text-xs text-muted-foreground">
          {String(item.name ?? '')} — iLvl {String(item.ItemLevel ?? '')}, Quality{' '}
          {String(item.Quality ?? '')}
        </div>
      )}
      {results.length > 0 && (
        <div className="mt-1 max-h-32 overflow-auto rounded-md border bg-popover">
          {results.map((r) => (
            <button
              key={String(r.entry)}
              className="w-full px-2 py-1 text-left text-xs hover:bg-accent"
              onClick={() => {
                onChange(Number(r.entry))
                setQ('')
              }}
            >
              [{String(r.entry)}] {String(r.name ?? '')}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Row({ label, a, b }: { label: string; a: number; b: number }): JSX.Element {
  const diff = +(b - a).toFixed(1)
  return (
    <tr className="border-b border-border/40">
      <td className="py-0.5">{label}</td>
      <td className="text-right">{a}</td>
      <td
        className={`text-right ${
          diff > 0 ? 'text-green-500' : diff < 0 ? 'text-destructive' : ''
        }`}
      >
        {b} {diff !== 0 && `(${diff > 0 ? '+' : ''}${diff})`}
      </td>
    </tr>
  )
}