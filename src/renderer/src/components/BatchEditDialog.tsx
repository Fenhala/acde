import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  fields: string[]
  onApply: (data: Record<string, unknown>) => void
  count: number
}

export function BatchEditDialog({
  open,
  onOpenChange,
  fields,
  onApply,
  count
}: Props): JSX.Element {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({})
  const [values, setValues] = useState<Record<string, string>>({})

  const apply = (): void => {
    const data: Record<string, unknown> = {}
    for (const f of fields) {
      if (!enabled[f]) continue
      const raw = values[f] ?? ''
      const num = Number(raw)
      data[f] =
        raw !== '' && !Number.isNaN(num) && /^-?\d+(\.\d+)?$/.test(raw) ? num : raw
    }
    onApply(data)
    setEnabled({})
    setValues({})
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogTitle className="mb-2 text-base font-semibold">
          Массовое редактирование ({count} записей)
        </DialogTitle>
        <div className="max-h-96 overflow-auto rounded-md border">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-muted">
              <tr>
                <th className="w-8 px-2 py-1" />
                <th className="px-2 py-1 text-left">Поле</th>
                <th className="px-2 py-1 text-left">Значение</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((f) => (
                <tr key={f} className="border-t">
                  <td className="px-2 py-1">
                    <Checkbox
                      checked={!!enabled[f]}
                      onCheckedChange={(v) => setEnabled({ ...enabled, [f]: !!v })}
                    />
                  </td>
                  <td className="px-2 py-1 font-mono">{f}</td>
                  <td className="px-2 py-1">
                    <Input
                      className="h-7 text-xs"
                      disabled={!enabled[f]}
                      value={values[f] ?? ''}
                      onChange={(e) => setValues({ ...values, [f]: e.target.value })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button onClick={apply}>Применить</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}