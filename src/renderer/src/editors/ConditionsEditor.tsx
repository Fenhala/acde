import { useEffect, useState } from 'react'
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
import { CONDITION_TYPE, SOURCE_TYPE } from '@/data/conditionsEnums'

interface Props {
  sourceType: number
  sourceGroup: number
  sourceEntry: number
}

interface CondRow {
  SourceTypeOrReferenceId: number
  SourceGroup: number
  SourceEntry: number
  SourceId: number
  ElseGroup: number
  ConditionTypeOrReference: number
  ConditionTarget: number
  ConditionValue1: number
  ConditionValue2: number
  ConditionValue3: number
  NegativeCondition: number
  ErrorType: number
  ErrorTextId: number
  ScriptName: string
  Comment: string
}

export function ConditionsEditor({
  sourceType,
  sourceGroup,
  sourceEntry
}: Props): JSX.Element {
  const [rows, setRows] = useState<CondRow[]>([])
  const [dirty, setDirty] = useState(false)

  const load = async (): Promise<void> => {
    const r = await window.acde.select({
      table: 'conditions',
      where: { SourceTypeOrReferenceId: sourceType, SourceEntry: sourceEntry },
      order: 'ElseGroup'
    })
    setRows(r.rows as CondRow[])
    setDirty(false)
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceType, sourceGroup, sourceEntry])

  const add = (): void => {
    setRows([
      ...rows,
      {
        SourceTypeOrReferenceId: sourceType,
        SourceGroup: sourceGroup,
        SourceEntry: sourceEntry,
        SourceId: 0,
        ElseGroup: 0,
        ConditionTypeOrReference: 1,
        ConditionTarget: 0,
        ConditionValue1: 0,
        ConditionValue2: 0,
        ConditionValue3: 0,
        NegativeCondition: 0,
        ErrorType: 0,
        ErrorTextId: 0,
        ScriptName: '',
        Comment: ''
      }
    ])
    setDirty(true)
  }

  const update = (i: number, patch: Partial<CondRow>): void => {
    const s = rows.slice()
    s[i] = { ...s[i], ...patch }
    setRows(s)
    setDirty(true)
  }

  const remove = async (i: number): Promise<void> => {
    if (!confirm('Удалить условие?')) return
    const r = rows[i]
    try {
      await window.acde.delete({
        table: 'conditions',
        where: {
          SourceTypeOrReferenceId: r.SourceTypeOrReferenceId,
          SourceGroup: r.SourceGroup,
          SourceEntry: r.SourceEntry,
          SourceId: r.SourceId,
          ElseGroup: r.ElseGroup,
          ConditionTypeOrReference: r.ConditionTypeOrReference,
          ConditionTarget: r.ConditionTarget
        }
      })
      setRows(rows.filter((_, k) => k !== i))
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const save = async (): Promise<void> => {
    try {
      await window.acde.delete({
        table: 'conditions',
        where: {
          SourceTypeOrReferenceId: sourceType,
          SourceEntry: sourceEntry
        }
      })
      for (const r of rows) await window.acde.insert({ table: 'conditions', data: r })
      setDirty(false)
      alert('Сохранено')
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b p-2">
        <div className="text-xs text-muted-foreground">
          conditions → SourceType={sourceType}, SourceEntry={sourceEntry} ({SOURCE_TYPE[sourceType] ?? '?'})
        </div>
        <div className="flex-1" />
        <Button size="sm" variant="outline" onClick={load}>
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
        <Button size="sm" onClick={add}>
          <Plus className="h-3.5 w-3.5" /> Условие
        </Button>
        <Button size="sm" onClick={save} disabled={!dirty}>
          <Save className="h-3.5 w-3.5" /> Сохранить
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-muted">
            <tr>
              <th className="px-2 py-1 text-left">ConditionType</th>
              <th className="w-20 px-2 py-1 text-right">ElseGroup</th>
              <th className="w-20 px-2 py-1 text-right">Target</th>
              <th className="w-20 px-2 py-1 text-right">Value1</th>
              <th className="w-20 px-2 py-1 text-right">Value2</th>
              <th className="w-20 px-2 py-1 text-right">Value3</th>
              <th className="w-16 px-2 py-1 text-right">Neg</th>
              <th className="w-16 px-2 py-1 text-right">Error</th>
              <th className="px-2 py-1 text-left">Comment</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t">
                <td className="px-2 py-0.5">
                  <Select
                    value={String(r.ConditionTypeOrReference)}
                    onValueChange={(v) =>
                      update(i, { ConditionTypeOrReference: +v })
                    }
                  >
                    <SelectTrigger className="h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {Object.entries(CONDITION_TYPE).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {k} — {v}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                {(['ElseGroup', 'ConditionTarget', 'ConditionValue1', 'ConditionValue2', 'ConditionValue3', 'NegativeCondition', 'ErrorType'] as const).map((field) => (
                  <td key={field} className="px-2 py-0.5">
                    <Input
                      type="number"
                      value={r[field]}
                      onChange={(e) => update(i, { [field]: +e.target.value } as Partial<CondRow>)}
                      className="ml-auto h-7 w-16 text-xs"
                    />
                  </td>
                ))}
                <td className="px-2 py-0.5">
                  <Input
                    value={r.Comment ?? ''}
                    onChange={(e) => update(i, { Comment: e.target.value })}
                    className="h-7 text-xs"
                  />
                </td>
                <td className="px-2 py-0.5">
                  <Button size="icon" variant="ghost" onClick={() => void remove(i)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="py-8 text-center text-xs text-muted-foreground">
            Нет условий. Нажмите «Условие» чтобы добавить.
          </div>
        )}
      </div>
    </div>
  )
}