import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type { ListFilter } from '@shared/types'

interface FieldDef {
  name: string
  type: 'number' | 'string'
  hint?: string
}

interface Props {
  fields: FieldDef[]
  filters: ListFilter[]
  onChange: (filters: ListFilter[]) => void
}

const OPS_BY_TYPE: Record<'number' | 'string', ListFilter['op'][]> = {
  number: ['=', '!=', '>', '<', '>=', '<='],
  string: ['=', '!=', 'LIKE']
}

export function FiltersBar({ fields, filters, onChange }: Props): JSX.Element {
  const [draft, setDraft] = useState<ListFilter>({
    field: fields[0]?.name ?? '',
    op: '=',
    value: ''
  })

  const add = (): void => {
    if (!draft.field) return
    onChange([...filters, { ...draft }])
    setDraft({ field: fields[0]?.name ?? '', op: '=', value: '' })
  }

  const remove = (i: number): void => onChange(filters.filter((_, k) => k !== i))

  const fieldDef = fields.find((f) => f.name === draft.field)
  const ops = fieldDef ? OPS_BY_TYPE[fieldDef.type] : OPS_BY_TYPE.number

  return (
    <div className="space-y-1 border-b bg-muted/20 p-2">
      {filters.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {filters.map((f, i) => (
            <div
              key={i}
              className="flex items-center gap-1 rounded-md bg-accent px-2 py-0.5 text-xs"
            >
              <span className="font-mono">{f.field}</span>
              <span>{f.op}</span>
              <span className="font-medium">{String(f.value)}</span>
              <button
                onClick={() => remove(i)}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-1">
        <Select
          value={draft.field}
          onValueChange={(v) => setDraft({ ...draft, field: v, op: '=' })}
        >
          <SelectTrigger className="h-7 w-40 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {fields.map((f) => (
              <SelectItem key={f.name} value={f.name}>
                {f.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={draft.op}
          onValueChange={(v) => setDraft({ ...draft, op: v as ListFilter['op'] })}
        >
          <SelectTrigger className="h-7 w-20 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ops.map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          className="h-7 flex-1 text-xs"
          value={String(draft.value)}
          onChange={(e) => setDraft({ ...draft, value: e.target.value })}
          placeholder="Значение"
        />
        <Button size="icon" variant="outline" onClick={add}>
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}