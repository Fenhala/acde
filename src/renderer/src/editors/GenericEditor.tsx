import { useEffect, useState } from 'react'
import { RotateCcw, RotateCw } from 'lucide-react'
import { PropertyGrid } from '@/components/PropertyGrid'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/appStore'
import { useHistory } from '@/hooks/useHistory'
import { clearDraft, loadDraft, useAutosave } from '@/hooks/useAutosave'

const PK_MAP: Record<string, string> = {
  creature_template: 'entry',
  item_template: 'entry',
  gameobject_template: 'entry',
  gameobject: 'guid',
  quest_template: 'ID',
  npc_vendor: 'entry',
  npc_trainer: 'ID',
  trainer: 'Id',
  trainer_spell: 'TrainerId',
  smart_scripts: 'entryorguid',
  conditions: 'SourceEntry',
  creature_equip_template: 'CreatureID'
}

export function guessPk(table: string): string {
  if (PK_MAP[table]) return PK_MAP[table]
  if (table.endsWith('_loot_template')) return 'entry'
  if (table.startsWith('creature_')) return 'entry'
  return 'entry'
}

export function GenericEditor({ table }: { table: string }): JSX.Element {
  const { selectedRow, setSelectedRow, setSqlPreview, setIssues } = useAppStore()
  const history = useHistory<Record<string, unknown> | null>(
    selectedRow ? { ...selectedRow } : null
  )
  const [draft, setDraft] = useState<Record<string, unknown> | null>(
    selectedRow ? { ...selectedRow } : null
  )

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
    if (!draft) {
      setSqlPreview('')
      setIssues([])
      return
    }
    const pk = guessPk(table)
    const isNew = draft[pk] == null || draft[pk] === 0
    void (async () => {
      const sql = await window.acde.previewSql({
        action: isNew ? 'insert' : 'update',
        table,
        data: draft,
        where: { [pk]: draft[pk] }
      })
      setSqlPreview(sql)
      setIssues(await window.acde.validate({ table, row: draft }))
    })()
  }, [draft, table, setSqlPreview, setIssues])

  const pk = guessPk(table)
  const draftKey = draft?.[pk] ? `${table}_${draft[pk]}` : null

  useAutosave(draftKey, draft, !!draft)

  useEffect(() => {
    if (!draftKey) return
    void loadDraft<Record<string, unknown>>(draftKey).then((d) => {
      if (d && d[pk] && JSON.stringify(d) !== JSON.stringify(selectedRow)) {
        const restore = confirm('Найден несохранённый черновик. Восстановить?')
        if (restore) {
          history.set(d)
          setDraft(d)
        } else {
          void clearDraft(draftKey)
        }
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey])

  const save = async (): Promise<void> => {
    if (!draft) return
    const isNew = draft[pk] == null || draft[pk] === 0
    try {
      if (isNew) {
        const newId = prompt(`Введите ${pk}:`, '1')
        if (!newId) return
        draft[pk] = Number(newId)
        await window.acde.insert({ table, data: draft })
      } else {
        await window.acde.update({ table, data: draft, where: { [pk]: draft[pk] } })
      }
      await clearDraft(`${table}_${draft[pk]}`)
      setSelectedRow({ ...draft })
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  if (!draft) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Выберите запись или создайте новую
      </div>
    )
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
          {history.index + 1}/{history.history.length}
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        <PropertyGrid
          row={draft}
          onChange={(next) => history.set(next)}
          columns={4}
          readOnlyKeys={[pk]}
        />
      </div>
      <div className="flex justify-end border-t p-2">
        <Button size="sm" onClick={save}>
          Сохранить (Ctrl+S)
        </Button>
      </div>
    </div>
  )
}