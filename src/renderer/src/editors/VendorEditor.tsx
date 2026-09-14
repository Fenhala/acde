import { useEffect, useState } from 'react'
import { Copy, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface Props {
  entry: number
}

interface VendorRow {
  entry: number
  slot: number
  item: number
  maxcount: number
  incrtime: number
  ExtendedCost: number
}

export function VendorEditor({ entry }: Props): JSX.Element {
  const [rows, setRows] = useState<VendorRow[]>([])
  const [items, setItems] = useState<Record<number, Record<string, unknown>>>({})

  const load = async (): Promise<void> => {
    const res = await window.acde.select({ table: 'npc_vendor', where: { entry } })
    setRows(res.rows as VendorRow[])
    const itemMap: Record<number, Record<string, unknown>> = {}
    for (const r of res.rows as VendorRow[]) {
      if (r.item > 0) {
        const ir = await window.acde.select({
          table: 'item_template',
          where: { entry: r.item },
          limit: 1
        })
        if (ir.rows[0]) itemMap[r.item] = ir.rows[0] as Record<string, unknown>
      }
    }
    setItems(itemMap)
  }

  useEffect(() => {
    if (entry) void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry])

  const addRow = (): void => {
    const slot = rows.length ? Math.max(...rows.map((r) => r.slot)) + 1 : 1
    setRows([...rows, { entry, slot, item: 0, maxcount: 0, incrtime: 0, ExtendedCost: 0 }])
  }

  const update = (i: number, patch: Partial<VendorRow>): void => {
    const s = rows.slice()
    s[i] = { ...s[i], ...patch }
    setRows(s)
  }

  const remove = async (i: number): Promise<void> => {
    const r = rows[i]
    if (!confirm(`Удалить слот ${r.slot}?`)) return
    try {
      await window.acde.delete({ table: 'npc_vendor', where: { entry: r.entry, slot: r.slot } })
      setRows(rows.filter((_, k) => k !== i))
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const saveAll = async (): Promise<void> => {
    try {
      await window.acde.delete({ table: 'npc_vendor', where: { entry } })
      for (const r of rows) await window.acde.insert({ table: 'npc_vendor', data: r })
      alert('Сохранено')
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const copyTo = async (): Promise<void> => {
    const target = prompt('Entry вендора, которому скопировать ассортимент:')
    if (!target) return
    try {
      const targetEntry = Number(target)
      await window.acde.delete({ table: 'npc_vendor', where: { entry: targetEntry } })
      for (const r of rows) {
        await window.acde.insert({ table: 'npc_vendor', data: { ...r, entry: targetEntry } })
      }
      alert(`Скопировано ${rows.length} позиций в ${targetEntry}`)
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b p-2">
        <div className="text-xs text-muted-foreground">npc_vendor → entry={entry}</div>
        <div className="flex-1" />
        <Button size="sm" variant="outline" onClick={copyTo} disabled={!rows.length}>
          <Copy className="h-3.5 w-3.5" /> Копировать в…
        </Button>
        <Button size="sm" onClick={addRow}>
          <Plus className="h-3.5 w-3.5" /> Слот
        </Button>
        <Button size="sm" onClick={saveAll}>
          Сохранить
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-muted">
            <tr>
              <th className="px-2 py-1 text-right">slot</th>
              <th className="px-2 py-1 text-left">item</th>
              <th className="px-2 py-1 text-left">Название</th>
              <th className="px-2 py-1 text-right">maxcount</th>
              <th className="px-2 py-1 text-right">incrtime</th>
              <th className="px-2 py-1 text-right">ExtendedCost</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const item = items[r.item]
              return (
                <tr key={i} className="border-t">
                  <td className="px-2 py-0.5">
                    <Input
                      type="number"
                      value={r.slot}
                      onChange={(e) => update(i, { slot: +e.target.value })}
                      className="ml-auto h-7 w-16 text-xs"
                    />
                  </td>
                  <td className="px-2 py-0.5">
                    <Input
                      type="number"
                      value={r.item}
                      onChange={(e) => update(i, { item: +e.target.value })}
                      className="h-7 w-28 text-xs"
                    />
                  </td>
                  <td className="px-2 py-0.5 text-muted-foreground">
                    {item ? String(item.name ?? '') : ''}
                  </td>
                  <td className="px-2 py-0.5">
                    <Input
                      type="number"
                      value={r.maxcount}
                      onChange={(e) => update(i, { maxcount: +e.target.value })}
                      className="ml-auto h-7 w-20 text-xs"
                    />
                  </td>
                  <td className="px-2 py-0.5">
                    <Input
                      type="number"
                      value={r.incrtime}
                      onChange={(e) => update(i, { incrtime: +e.target.value })}
                      className="ml-auto h-7 w-20 text-xs"
                    />
                  </td>
                  <td className="px-2 py-0.5">
                    <Input
                      type="number"
                      value={r.ExtendedCost}
                      onChange={(e) => update(i, { ExtendedCost: +e.target.value })}
                      className="ml-auto h-7 w-20 text-xs"
                    />
                  </td>
                  <td className="px-2 py-0.5">
                    <Button size="icon" variant="ghost" onClick={() => void remove(i)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}