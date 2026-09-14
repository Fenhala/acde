import { useEffect, useMemo, useState } from 'react'
import { ExternalLink, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAppStore } from '@/store/appStore'

interface Props {
  table: string
  parentKey: string | number
  parentField?: string
}

interface LootRow {
  entry: number
  item: number
  Reference: number
  Chance: number
  QuestRequired: number
  LootMode: number
  GroupId: number
  MinCount: number
  MaxCount: number
  Comment: string
}

export function LootEditor({
  table,
  parentKey,
  parentField = 'entry'
}: Props): JSX.Element {
  const { setSqlPreview, setIssues } = useAppStore()
  const [rows, setRows] = useState<LootRow[]>([])
  const [items, setItems] = useState<Record<number, Record<string, unknown>>>({})
  const [refEntries, setRefEntries] = useState<Record<number, string>>({})
  const [refStack, setRefStack] = useState<{ table: string; entry: number }[]>([])

  const currentParent = refStack.length
    ? refStack[refStack.length - 1]
    : { table, entry: Number(parentKey) }

  const load = async (): Promise<void> => {
    const res = await window.acde.select({
      table: currentParent.table,
      where: { [parentField]: currentParent.entry }
    })
    setRows(res.rows as LootRow[])

    const itemIds = new Set<number>()
    const refIds = new Set<number>()
    for (const r of res.rows as LootRow[]) {
      if (r.item && r.item > 0) itemIds.add(r.item)
      if (r.Reference && r.Reference > 0) refIds.add(r.Reference)
    }

    const itemMap: Record<number, Record<string, unknown>> = {}
    for (const id of itemIds) {
      const r = await window.acde.select({
        table: 'item_template',
        where: { entry: id },
        limit: 1
      })
      if (r.rows[0]) itemMap[id] = r.rows[0] as Record<string, unknown>
    }
    setItems(itemMap)

    const refMap: Record<number, string> = {}
    for (const id of refIds) {
      const r = await window.acde.select({
        table: 'reference_loot_template',
        where: { entry: id },
        limit: 1
      })
      refMap[id] = r.rows.length ? `reference_loot #${id}` : `missing #${id}`
    }
    setRefEntries(refMap)
  }

  useEffect(() => {
    if (parentKey != null) void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentParent.table, currentParent.entry])

  useEffect(() => {
    void (async () => {
      const issues = await Promise.all(
        rows.map((r) => window.acde.validate({ table: currentParent.table, row: r as unknown as Record<string, unknown> }))
      )
      setIssues(issues.flat())
    })()
  }, [rows, currentParent.table, setIssues])

  const addRow = (): void => {
    const newRow: LootRow = {
      entry: currentParent.entry,
      item: 0,
      Reference: 0,
      Chance: 100,
      QuestRequired: 0,
      LootMode: 1,
      GroupId: 0,
      MinCount: 1,
      MaxCount: 1,
      Comment: ''
    }
    setRows([...rows, newRow])
  }

  const updateRow = (i: number, patch: Partial<LootRow>): void => {
    const s = rows.slice()
    s[i] = { ...s[i], ...patch }
    setRows(s)
  }

  const removeRow = async (i: number): Promise<void> => {
    const row = rows[i]
    if (row.item || row.Reference) {
      if (!confirm('Удалить строку из БД?')) return
      try {
        const where: Record<string, unknown> = {
          [parentField]: currentParent.entry,
          item: row.item,
          Reference: row.Reference
        }
        const existing = await window.acde.select({
          table: currentParent.table,
          where,
          limit: 1
        })
        if (existing.rows.length) {
          await window.acde.delete({ table: currentParent.table, where })
        }
      } catch (e: unknown) {
        alert(e instanceof Error ? e.message : String(e))
        return
      }
    }
    setRows(rows.filter((_, k) => k !== i))
  }

  const saveAll = async (): Promise<void> => {
    try {
      await window.acde.delete({
        table: currentParent.table,
        where: { [parentField]: currentParent.entry }
      })
      for (const r of rows) {
        await window.acde.insert({
          table: currentParent.table,
          data: {
            entry: currentParent.entry,
            item: r.item,
            Reference: r.Reference,
            Chance: r.Chance,
            QuestRequired: r.QuestRequired,
            LootMode: r.LootMode,
            GroupId: r.GroupId,
            MinCount: r.MinCount,
            MaxCount: r.MaxCount,
            Comment: r.Comment
          }
        })
      }
      setSqlPreview(
        `-- Перезаписано ${rows.length} записей в ${currentParent.table} для ${parentField}=${currentParent.entry}`
      )
      alert('Сохранено')
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const drillRef = (ref: number): void => {
    setRefStack([
      ...refStack,
      { table: 'reference_loot_template', entry: ref }
    ])
  }

  const popRef = (): void => {
    setRefStack(refStack.slice(0, -1))
  }

  const totalChance = useMemo(
    () => rows.filter((r) => r.Chance > 0).reduce((acc, r) => acc + r.Chance, 0),
    [rows]
  )

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b p-2">
        <div className="text-xs text-muted-foreground">
          {currentParent.table} → {parentField}={currentParent.entry}
        </div>
        {refStack.length > 0 && (
          <Button size="sm" variant="outline" onClick={popRef}>
            ← Назад
          </Button>
        )}
        <div className="flex-1" />
        <div
          className={`text-xs ${
            totalChance > 100 ? 'text-destructive' : 'text-muted-foreground'
          }`}
        >
          Сумма шансов: {totalChance.toFixed(2)}%
        </div>
        <Button size="sm" onClick={addRow}>
          <Plus className="h-3.5 w-3.5" /> Строка
        </Button>
        <Button size="sm" onClick={saveAll}>
          Сохранить всё
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-muted">
            <tr>
              <th className="px-2 py-1 text-left">Item</th>
              <th className="px-2 py-1 text-left">Название</th>
              <th className="px-2 py-1 text-right">Chance</th>
              <th className="px-2 py-1 text-right">Group</th>
              <th className="px-2 py-1 text-right">Min</th>
              <th className="px-2 py-1 text-right">Max</th>
              <th className="px-2 py-1 text-right">Ref</th>
              <th className="px-2 py-1 text-left">Comment</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const item = items[r.item]
              const refName = r.Reference ? refEntries[r.Reference] : ''
              return (
                <tr key={i} className="border-t">
                  <td className="px-2 py-0.5">
                    <Input
                      type="number"
                      value={r.item}
                      onChange={(e) => updateRow(i, { item: +e.target.value })}
                      className="h-7 w-24 text-xs"
                    />
                  </td>
                  <td className="px-2 py-0.5 text-muted-foreground">
                    {item ? String(item.name ?? '') : refName || ''}
                  </td>
                  <td className="px-2 py-0.5">
                    <Input
                      type="number"
                      step="0.01"
                      value={r.Chance}
                      onChange={(e) => updateRow(i, { Chance: +e.target.value })}
                      className="ml-auto h-7 w-20 text-xs"
                    />
                  </td>
                  <td className="px-2 py-0.5">
                    <Input
                      type="number"
                      value={r.GroupId}
                      onChange={(e) => updateRow(i, { GroupId: +e.target.value })}
                      className="ml-auto h-7 w-14 text-xs"
                    />
                  </td>
                  <td className="px-2 py-0.5">
                    <Input
                      type="number"
                      value={r.MinCount}
                      onChange={(e) => updateRow(i, { MinCount: +e.target.value })}
                      className="ml-auto h-7 w-14 text-xs"
                    />
                  </td>
                  <td className="px-2 py-0.5">
                    <Input
                      type="number"
                      value={r.MaxCount}
                      onChange={(e) => updateRow(i, { MaxCount: +e.target.value })}
                      className="ml-auto h-7 w-14 text-xs"
                    />
                  </td>
                  <td className="px-2 py-0.5">
                    <div className="flex items-center gap-1">
                      <Input
                        type="number"
                        value={r.Reference}
                        onChange={(e) => updateRow(i, { Reference: +e.target.value })}
                        className="h-7 w-20 text-xs"
                      />
                      {r.Reference > 0 && (
                        <button
                          className="text-muted-foreground hover:text-foreground"
                          onClick={() => drillRef(r.Reference)}
                          title="Открыть reference_loot"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-2 py-0.5">
                    <Input
                      value={r.Comment ?? ''}
                      onChange={(e) => updateRow(i, { Comment: e.target.value })}
                      className="h-7 text-xs"
                    />
                  </td>
                  <td className="px-2 py-0.5">
                    <Button size="icon" variant="ghost" onClick={() => void removeRow(i)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="py-6 text-center text-xs text-muted-foreground">
            Нет записей. Нажмите «Строка» чтобы добавить.
          </div>
        )}
      </div>
    </div>
  )
}