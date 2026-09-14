import { useEffect, useMemo, useState } from 'react'
import { Plus, RotateCcw, Save, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { SMART_ACTION, SMART_EVENT, SMART_TARGET } from '@/data/smartEnums'
import type { SmartScriptRow } from '@shared/types'

interface Props {
  entryOrGuid: number
  sourceType?: number
}

const EMPTY = (entryOrGuid: number, sourceType: number, id: number): SmartScriptRow => ({
  entryorguid: entryOrGuid,
  source_type: sourceType,
  id,
  link: 0,
  event_type: 0,
  event_phase_mask: 0,
  event_chance: 100,
  event_flags: 0,
  event_param1: 0,
  event_param2: 0,
  event_param3: 0,
  event_param4: 0,
  event_param5: 0,
  action_type: 0,
  action_param1: 0,
  action_param2: 0,
  action_param3: 0,
  action_param4: 0,
  action_param5: 0,
  action_param6: 0,
  target_type: 0,
  target_param1: 0,
  target_param2: 0,
  target_param3: 0,
  target_param4: 0,
  target_x: 0,
  target_y: 0,
  target_z: 0,
  target_o: 0,
  comment: ''
})

export function SmartAIEditor({
  entryOrGuid,
  sourceType = 0
}: Props): JSX.Element {
  const [rows, setRows] = useState<SmartScriptRow[]>([])
  const [dirty, setDirty] = useState(false)

  const load = async (): Promise<void> => {
    if (!entryOrGuid) return
    const r = await window.acde.smartLoad({ entryOrGuid, sourceType })
    setRows(r)
    setDirty(false)
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryOrGuid, sourceType])

  const add = (): void => {
    const nextId = rows.length ? Math.max(...rows.map((r) => r.id)) + 1 : 0
    setRows([...rows, EMPTY(entryOrGuid, sourceType, nextId)])
    setDirty(true)
  }

  const update = (idx: number, patch: Partial<SmartScriptRow>): void => {
    const s = rows.slice()
    s[idx] = { ...s[idx], ...patch, comment: '' }
    setRows(s)
    setDirty(true)
  }

  const remove = (idx: number): void => {
    if (!confirm('Удалить строку?')) return
    setRows(rows.filter((_, i) => i !== idx))
    setDirty(true)
  }

  const save = async (): Promise<void> => {
    try {
      const withComments = rows.map((r) => ({ ...r, comment: buildComment(r) }))
      const res = await window.acde.smartSave({ entryOrGuid, sourceType, rows: withComments })
      setRows(withComments)
      setDirty(false)
      alert(`Сохранено ${res.count} строк`)
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const hasErrors = useMemo(
    () => rows.some((r) => r.event_type == null || r.action_type == null || r.target_type == null),
    [rows]
  )

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b p-2">
        <div className="text-xs text-muted-foreground">
          smart_scripts → entryorguid={entryOrGuid}, source_type={sourceType}
        </div>
        <div className="flex-1" />
        <Button size="sm" variant="outline" onClick={load}>
          <RotateCcw className="h-3.5 w-3.5" /> Перезагрузить
        </Button>
        <Button size="sm" onClick={add}>
          <Plus className="h-3.5 w-3.5" /> Строка
        </Button>
        <Button size="sm" onClick={save} disabled={!dirty}>
          <Save className="h-3.5 w-3.5" /> Сохранить
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 z-10 bg-muted">
            <tr>
              <th className="w-10 px-2 py-1 text-right">id</th>
              <th className="w-12 px-2 py-1 text-right">link</th>
              <th className="px-2 py-1 text-left">Event</th>
              <th className="px-2 py-1 text-left">Action</th>
              <th className="px-2 py-1 text-left">Target</th>
              <th className="w-16 px-2 py-1 text-right">Chance</th>
              <th className="px-2 py-1 text-left">Comment</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t align-top">
                <td className="px-2 py-1">
                  <Input
                    type="number"
                    value={r.id}
                    onChange={(e) => update(i, { id: +e.target.value })}
                    className="ml-auto h-7 w-14 text-xs"
                  />
                </td>
                <td className="px-2 py-1">
                  <Input
                    type="number"
                    value={r.link}
                    onChange={(e) => update(i, { link: +e.target.value })}
                    className="ml-auto h-7 w-14 text-xs"
                  />
                </td>
                <td className="px-2 py-1">
                  <EnumPicker
                    value={r.event_type}
                    defs={SMART_EVENT}
                    onChange={(v) => update(i, { event_type: v })}
                  />
                  <ParamRow
                    values={[
                      r.event_param1,
                      r.event_param2,
                      r.event_param3,
                      r.event_param4,
                      r.event_param5
                    ]}
                    onChange={(idx, v) =>
                      update(i, { [`event_param${idx + 1}`]: v } as Partial<SmartScriptRow>)
                    }
                  />
                </td>
                <td className="px-2 py-1">
                  <EnumPicker
                    value={r.action_type}
                    defs={SMART_ACTION}
                    onChange={(v) => update(i, { action_type: v })}
                  />
                  <ParamRow
                    values={[
                      r.action_param1,
                      r.action_param2,
                      r.action_param3,
                      r.action_param4,
                      r.action_param5,
                      r.action_param6
                    ]}
                    onChange={(idx, v) =>
                      update(i, { [`action_param${idx + 1}`]: v } as Partial<SmartScriptRow>)
                    }
                  />
                </td>
                <td className="px-2 py-1">
                  <EnumPicker
                    value={r.target_type}
                    defs={SMART_TARGET}
                    onChange={(v) => update(i, { target_type: v })}
                  />
                  <ParamRow
                    values={[
                      r.target_param1,
                      r.target_param2,
                      r.target_param3,
                      r.target_param4
                    ]}
                    onChange={(idx, v) =>
                      update(i, { [`target_param${idx + 1}`]: v } as Partial<SmartScriptRow>)
                    }
                  />
                </td>
                <td className="px-2 py-1">
                  <Input
                    type="number"
                    value={r.event_chance}
                    onChange={(e) => update(i, { event_chance: +e.target.value })}
                    className="ml-auto h-7 w-16 text-xs"
                  />
                </td>
                <td className="max-w-[280px] px-2 py-1 text-muted-foreground">
                  {r.comment || buildComment(r) || '—'}
                </td>
                <td className="px-2 py-1">
                  <Button size="icon" variant="ghost" onClick={() => remove(i)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="py-8 text-center text-xs text-muted-foreground">
            Нет SAI-скриптов. Нажмите «Строка» чтобы добавить.
          </div>
        )}
      </div>

      {hasErrors && (
        <div className="border-t bg-destructive/10 px-3 py-1 text-xs text-destructive">
          Обнаружены незаполненные обязательные поля
        </div>
      )}
    </div>
  )
}

function EnumPicker({
  value,
  defs,
  onChange
}: {
  value: number
  defs: Record<number, string>
  onChange: (v: number) => void
}): JSX.Element {
  return (
    <div className="flex items-center gap-1">
      <Select value={String(value)} onValueChange={(v) => onChange(+v)}>
        <SelectTrigger className="h-7 flex-1 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {Object.entries(defs).map(([k, v]) => (
            <SelectItem key={k} value={k}>
              {k} — {v}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        type="number"
        value={value}
        onChange={(e) => onChange(+e.target.value)}
        className="h-7 w-16 text-xs"
      />
    </div>
  )
}

function ParamRow({
  values,
  onChange
}: {
  values: number[]
  onChange: (idx: number, v: number) => void
}): JSX.Element {
  return (
    <div className="mt-0.5 flex gap-0.5">
      {values.map((v, i) => (
        <Input
          key={i}
          type="number"
          value={v}
          onChange={(e) => onChange(i, +e.target.value)}
          placeholder={`p${i + 1}`}
          className="h-6 w-12 text-[10px]"
        />
      ))}
    </div>
  )
}

function buildComment(r: SmartScriptRow): string {
  const ev = SMART_EVENT[r.event_type] ?? `Event#${r.event_type}`
  const ac = SMART_ACTION[r.action_type] ?? `Action#${r.action_type}`
  const tg = SMART_TARGET[r.target_type] ?? `Target#${r.target_type}`
  return `${ev} - ${ac} - ${tg}`
}