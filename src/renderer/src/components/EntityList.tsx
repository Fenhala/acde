import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Trash2
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ContextMenu, type ContextMenuItem } from '@/components/ContextMenu'
import { FiltersBar } from '@/components/FiltersBar'
import { BatchEditDialog } from '@/components/BatchEditDialog'
import { useDebounce } from '@/hooks/useDebounce'
import { useAppStore } from '@/store/appStore'
import type { ListFilter } from '@shared/types'

const PAGE_SIZE = 50

interface Props {
  refreshKey: number
  onRefresh: () => void
}

interface FieldDef {
  name: string
  type: 'number' | 'string'
}

export function EntityList({ refreshKey, onRefresh }: Props): JSX.Element {
  const { selectedTable, selectedRow, setSelectedRow, setSqlPreview } = useAppStore()
  const [rows, setRows] = useState<Record<string, unknown>[]>([])
  const [fields, setFields] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const dSearch = useDebounce(search, 300)
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const [selectedKeys, setSelectedKeys] = useState<Set<unknown>>(new Set())
  const lastClickedRef = useRef<number>(-1)
  const [batchOpen, setBatchOpen] = useState(false)
  const [filters, setFilters] = useState<ListFilter[]>([])
  const [showFilters, setShowFilters] = useState(false)

  const pkColumn = useMemo(() => guessPk(selectedTable), [selectedTable])
  const fieldDefs = useMemo<FieldDef[]>(() => buildFieldDefs(selectedTable), [selectedTable])

  useEffect(() => {
    setPage(0)
    setSearch('')
    setSelectedKeys(new Set())
    setFilters([])
    lastClickedRef.current = -1
  }, [selectedTable])

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTable, page, dSearch, refreshKey, filters])

  const load = async (): Promise<void> => {
    if (!window.acde) return
    try {
      const complexFilter = filters.some((f) => f.op !== '=')
      if (complexFilter) {
        const parts: string[] = []
        const params: unknown[] = []
        for (const f of filters) {
          parts.push(`\`${f.field}\` ${f.op} ?`)
          params.push(parseValue(f.value))
        }
        if (dSearch) {
          parts.push(`\`${pkColumn}\` = ?`)
          params.push(Number.isNaN(+dSearch) ? dSearch : +dSearch)
        }
        const whereSql = parts.length ? ' WHERE ' + parts.join(' AND ') : ''
        const sql = `SELECT * FROM \`${selectedTable}\`${whereSql} ORDER BY \`${pkColumn}\` LIMIT ? OFFSET ?`
        const queryParams = [...params, PAGE_SIZE, page * PAGE_SIZE]
        const res = await window.acde.query({ sql, params: queryParams })
        const cnt = await window.acde.query({
          sql: `SELECT COUNT(*) AS c FROM \`${selectedTable}\`${whereSql}`,
          params
        })
        setRows(res.rows as Record<string, unknown>[])
        setFields(res.fields)
        setTotal(Number((cnt.rows[0] as { c: number } | undefined)?.c ?? 0))
      } else {
        const where: Record<string, unknown> = {}
        if (dSearch) where[pkColumn] = Number.isNaN(+dSearch) ? dSearch : +dSearch
        for (const f of filters) where[f.field] = parseValue(f.value)
        const res = await window.acde.select({
          table: selectedTable,
          where,
          limit: PAGE_SIZE,
          offset: page * PAGE_SIZE,
          order: pkColumn
        })
        setRows(res.rows as Record<string, unknown>[])
        setFields(res.fields)
        setTotal(await window.acde.count({ table: selectedTable }))
      }
    } catch (e) {
      console.error(e)
    }
  }

  const handleClick = (
    e: React.MouseEvent,
    row: Record<string, unknown>,
    index: number
  ): void => {
    const key = row[pkColumn]
    const next = new Set(selectedKeys)

    if (e.shiftKey && lastClickedRef.current >= 0) {
      const start = Math.min(lastClickedRef.current, index)
      const end = Math.max(lastClickedRef.current, index)
      for (let i = start; i <= end; i++) next.add(rows[i][pkColumn])
    } else if (e.ctrlKey || e.metaKey) {
      if (next.has(key)) next.delete(key)
      else next.add(key)
      lastClickedRef.current = index
    } else {
      next.clear()
      next.add(key)
      lastClickedRef.current = index
    }

    setSelectedKeys(next)
    setSelectedRow(row)
  }

  const toggleAll = (checked: boolean): void => {
    if (checked) setSelectedKeys(new Set(rows.map((r) => r[pkColumn])))
    else setSelectedKeys(new Set())
  }

  const add = (): void => {
    const newRow: Record<string, unknown> = {}
    fields.forEach((f) => (newRow[f] = null))
    newRow[pkColumn] = 0
    setSelectedRow(newRow)
  }

  const del = async (): Promise<void> => {
    if (!selectedRow) return
    if (!confirm(`Удалить запись ${selectedRow[pkColumn]} из ${selectedTable}?`)) return
    try {
      await window.acde.delete({
        table: selectedTable,
        where: { [pkColumn]: selectedRow[pkColumn] }
      })
      setSelectedKeys(new Set())
      onRefresh()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const batchDel = async (): Promise<void> => {
    const keys = Array.from(selectedKeys)
    if (!keys.length) return
    if (!confirm(`Удалить ${keys.length} записей из ${selectedTable}?`)) return
    try {
      await window.acde.batchDelete({ table: selectedTable, pk: pkColumn, keys })
      setSelectedKeys(new Set())
      onRefresh()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const applyBatch = async (data: Record<string, unknown>): Promise<void> => {
    const keys = Array.from(selectedKeys)
    if (!keys.length || !Object.keys(data).length) return
    try {
      const r = await window.acde.batchUpdate({
        table: selectedTable,
        pk: pkColumn,
        keys,
        data
      })
      alert(`Обновлено ${r.affected} записей`)
      onRefresh()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const cloneSelected = async (): Promise<void> => {
    if (!selectedRow) return
    const newKeyStr = prompt(
      `Клонировать ${selectedRow[pkColumn]} как:`,
      String(Number(selectedRow[pkColumn]) + 1)
    )
    if (!newKeyStr) return
    try {
      await window.acde.batchClone({
        table: selectedTable,
        pk: pkColumn,
        key: selectedRow[pkColumn] as string | number,
        newKey: Number.isNaN(+newKeyStr) ? newKeyStr : +newKeyStr
      })
      onRefresh()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const exportSelected = async (): Promise<void> => {
    const keys = Array.from(selectedKeys)
    if (!keys.length) return
    const r = await window.acde.batchExportSql({
      table: selectedTable,
      pk: pkColumn,
      keys
    })
    await navigator.clipboard.writeText(r.sql)
    alert('SQL скопирован в буфер обмена')
  }

  const exportBundle = async (): Promise<void> => {
    if (!selectedRow) return
    const r = await window.acde.bundleBuild({
      table: selectedTable,
      key: selectedRow[pkColumn] as string | number
    })
    setSqlPreview(r.sql)
    const copy = confirm('Скопировать в буфер обмена? (Отмена — сохранить в файл)')
    if (copy) {
      await navigator.clipboard.writeText(r.sql)
      alert('SQL-пакет скопирован')
    } else {
      const s = await window.acde.bundleSave({
        table: selectedTable,
        key: selectedRow[pkColumn] as string | number
      })
      if (s.ok) alert('Сохранено: ' + s.path)
    }
  }

  const exportBundleFile = async (): Promise<void> => {
    if (!selectedRow) return
    const s = await window.acde.bundleSave({
      table: selectedTable,
      key: selectedRow[pkColumn] as string | number
    })
    if (s.ok) alert('Сохранено: ' + s.path)
  }

  const viewRow = async (): Promise<void> => {
    if (!selectedRow) return
    const sql = await window.acde.previewSql({
      action: 'update',
      table: selectedTable,
      data: selectedRow,
      where: { [pkColumn]: selectedRow[pkColumn] }
    })
    setSqlPreview(sql)
  }

  const rowContext = (): ContextMenuItem[] => [
    { label: 'Открыть', icon: <Eye className="h-3.5 w-3.5" />, onClick: viewRow, disabled: !selectedRow },
    { label: 'Клонировать', icon: <Copy className="h-3.5 w-3.5" />, onClick: cloneSelected, disabled: !selectedRow },
    { separator: true, label: '', onClick: () => undefined },
    { label: 'SQL-пакет со связями', icon: <FileText className="h-3.5 w-3.5" />, onClick: exportBundle, disabled: !selectedRow },
    { label: 'Сохранить пакет в файл', icon: <Download className="h-3.5 w-3.5" />, onClick: exportBundleFile, disabled: !selectedRow },
    { label: 'Экспорт выбранных (SQL)', icon: <Download className="h-3.5 w-3.5" />, onClick: exportSelected, disabled: selectedKeys.size === 0 },
    { separator: true, label: '', onClick: () => undefined },
    { label: 'Удалить', icon: <Trash2 className="h-3.5 w-3.5" />, onClick: del, disabled: !selectedRow, destructive: true }
  ]

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const allChecked = rows.length > 0 && rows.every((r) => selectedKeys.has(r[pkColumn]))
  const someChecked = selectedKeys.size > 0

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b p-2">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-8 pl-7 text-xs"
            placeholder={`Поиск по ${pkColumn}…`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button
          size="sm"
          variant={showFilters || filters.length ? 'default' : 'outline'}
          onClick={() => setShowFilters((v) => !v)}
        >
          <Filter className="h-3.5 w-3.5" />
        </Button>
        <Button size="sm" variant="outline" onClick={onRefresh}>
          <RefreshCw className="h-3.5 w-3.5" />
        </Button>
        <Button size="sm" onClick={add}>
          <Plus className="h-3.5 w-3.5" /> Создать
        </Button>
        <Button size="sm" variant="destructive" onClick={del} disabled={!selectedRow}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      {showFilters && (
        <FiltersBar fields={fieldDefs} filters={filters} onChange={setFilters} />
      )}

      {someChecked && (
        <div className="flex items-center gap-2 border-b bg-accent/40 px-2 py-1.5 text-xs">
          <span className="font-medium">{selectedKeys.size} выбрано</span>
          <div className="flex-1" />
          <Button size="sm" variant="outline" onClick={() => setBatchOpen(true)}>
            <Edit3 className="h-3.5 w-3.5" /> Изменить
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={cloneSelected}
            disabled={!selectedRow}
          >
            <Copy className="h-3.5 w-3.5" /> Клонировать
          </Button>
          <Button size="sm" variant="outline" onClick={exportSelected}>
            Экспорт SQL
          </Button>
          <Button size="sm" variant="destructive" onClick={batchDel}>
            <Trash2 className="h-3.5 w-3.5" /> Удалить
          </Button>
        </div>
      )}

      <ContextMenu items={rowContext()}>
        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 z-10 bg-muted">
              <tr>
                <th className="w-8 px-2 py-1.5">
                  <Checkbox checked={allChecked} onCheckedChange={(v) => toggleAll(!!v)} />
                </th>
                {fields.slice(0, 5).map((f) => (
                  <th key={f} className="px-2 py-1.5 text-left font-semibold">
                    {f}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const key = r[pkColumn]
                const isSelected = selectedKeys.has(key)
                return (
                  <tr
                    key={i}
                    className={`cursor-pointer hover:bg-accent ${
                      isSelected ? 'bg-accent' : ''
                    }`}
                    onClick={(e) => handleClick(e, r, i)}
                  >
                    <td className="px-2 py-1" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(v) => {
                          const next = new Set(selectedKeys)
                          if (v) next.add(key)
                          else next.delete(key)
                          setSelectedKeys(next)
                        }}
                      />
                    </td>
                    {fields.slice(0, 5).map((f) => (
                      <td key={f} className="max-w-[240px] truncate px-2 py-1">
                        {String(r[f] ?? '')}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </ContextMenu>

      <div className="flex items-center justify-between border-t px-2 py-1 text-xs">
        <div className="text-muted-foreground">{total} записей</div>
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <span>
            {page + 1} / {pages}
          </span>
          <Button
            size="icon"
            variant="ghost"
            disabled={page >= pages - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <BatchEditDialog
        open={batchOpen}
        onOpenChange={setBatchOpen}
        fields={fields}
        onApply={applyBatch}
        count={selectedKeys.size}
      />
    </div>
  )
}

function guessPk(table: string): string {
  if (table.startsWith('creature_template')) return 'entry'
  if (table.startsWith('item_template')) return 'entry'
  if (table.startsWith('quest_template')) return 'ID'
  if (table === 'gameobject_template') return 'entry'
  if (table === 'gameobject') return 'guid'
  if (table === 'npc_vendor') return 'entry'
  if (table === 'npc_trainer') return 'ID'
  if (table === 'trainer') return 'Id'
  if (table === 'trainer_spell') return 'TrainerId'
  if (table === 'smart_scripts') return 'entryorguid'
  if (table === 'conditions') return 'SourceEntry'
  if (table.endsWith('_loot_template')) return 'entry'
  return 'entry'
}

function parseValue(v: string | number): string | number {
  const s = String(v)
  if (s !== '' && !Number.isNaN(+s) && /^-?\d+(\.\d+)?$/.test(s)) return +s
  return s
}

function buildFieldDefs(table: string): FieldDef[] {
  if (table === 'creature_template') {
    return [
      { name: 'entry', type: 'number' },
      { name: 'name', type: 'string' },
      { name: 'subname', type: 'string' },
      { name: 'minlevel', type: 'number' },
      { name: 'maxlevel', type: 'number' },
      { name: 'faction', type: 'number' },
      { name: 'rank', type: 'number' },
      { name: 'type', type: 'number' },
      { name: 'npcflag', type: 'number' },
      { name: 'lootid', type: 'number' }
    ]
  }
  if (table === 'item_template') {
    return [
      { name: 'entry', type: 'number' },
      { name: 'name', type: 'string' },
      { name: 'class', type: 'number' },
      { name: 'subclass', type: 'number' },
      { name: 'Quality', type: 'number' },
      { name: 'ItemLevel', type: 'number' },
      { name: 'RequiredLevel', type: 'number' },
      { name: 'displayid', type: 'number' }
    ]
  }
  if (table === 'quest_template') {
    return [
      { name: 'ID', type: 'number' },
      { name: 'LogTitle', type: 'string' },
      { name: 'QuestLevel', type: 'number' },
      { name: 'MinLevel', type: 'number' },
      { name: 'ZoneOrSort', type: 'number' }
    ]
  }
  return [{ name: guessPk(table), type: 'number' }]
}