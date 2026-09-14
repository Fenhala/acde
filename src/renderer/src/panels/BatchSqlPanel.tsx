import { useEffect, useState } from 'react'
import { Play, RotateCcw, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type { BatchLogEntry, BatchPreview, BatchSpec } from '@shared/types'

const TABLES = [
  'creature_template',
  'item_template',
  'quest_template',
  'creature_equip_template',
  'smart_scripts',
  'conditions',
  'npc_vendor',
  'creature_loot_template',
  'gameobject_loot_template',
  'reference_loot_template'
]

interface Cond {
  field: string
  op: string
  value: string
}

interface SpecState {
  table: string
  op: string
  where: Cond[]
  setField: string
  setValue: string
  arField: string
  arOp: string
  arValue: string
  replaceField: string
  replaceFind: string
  replaceWith: string
}

export function BatchSqlPanel(): JSX.Element {
  const [spec, setSpec] = useState<SpecState>({
    table: 'creature_template',
    op: 'update',
    where: [{ field: 'entry', op: '=', value: '' }],
    setField: 'HealthModifier',
    setValue: '',
    arField: 'HealthModifier',
    arOp: '+',
    arValue: '1',
    replaceField: 'name',
    replaceFind: '',
    replaceWith: ''
  })
  const [preview, setPreview] = useState<BatchPreview | null>(null)
  const [error, setError] = useState('')
  const [history, setHistory] = useState<BatchLogEntry[]>([])

  useEffect(() => {
    void window.acde.batchSafeHistory().then(setHistory)
  }, [])

  const buildSpec = (): BatchSpec => {
    const base: BatchSpec = {
      table: spec.table,
      op: spec.op as BatchSpec['op'],
      where: spec.where
        .filter((c) => c.field && c.value !== '')
        .map((c) => ({
          field: c.field,
          op: c.op as '=' | '!=' | '>' | '<' | '>=' | '<=' | 'LIKE' | 'IN',
          value: /^-?\d+(\.\d+)?$/.test(c.value) ? +c.value : c.value
        }))
    }
    if (spec.op === 'update')
      base.set = {
        field: spec.setField,
        value: /^-?\d+(\.\d+)?$/.test(spec.setValue) ? +spec.setValue : spec.setValue
      }
    if (spec.op === 'arithmetic')
      base.arithmetic = {
        field: spec.arField,
        op: spec.arOp as '+' | '-' | '*' | '/',
        value: +spec.arValue
      }
    if (spec.op === 'replace')
      base.replace = {
        field: spec.replaceField,
        find: spec.replaceFind,
        replaceWith: spec.replaceWith
      }
    return base
  }

  const doPreview = async (): Promise<void> => {
    setError('')
    setPreview(null)
    const r = await window.acde.batchSafePreview(buildSpec())
    if (!r.ok) setError(r.error ?? 'Ошибка')
    else if (r.preview) setPreview(r.preview)
  }

  const doExecute = async (): Promise<void> => {
    if (!confirm('Выполнить операцию?')) return
    setError('')
    const r = await window.acde.batchSafeExecute(buildSpec())
    if (!r.ok) setError(r.error ?? 'Ошибка')
    else {
      alert(`Выполнено. Затронуто записей: ${r.affected}`)
      setHistory(await window.acde.batchSafeHistory())
      setPreview(null)
    }
  }

  const doRollback = async (logId: string): Promise<void> => {
    if (!confirm('Откатить операцию?')) return
    const r = await window.acde.batchSafeRollback({ logId })
    if (!r.ok) alert(r.error)
    else {
      alert('Откат выполнен')
      setHistory(await window.acde.batchSafeHistory())
    }
  }

  const addCond = (): void =>
    setSpec({ ...spec, where: [...spec.where, { field: '', op: '=', value: '' }] })
  const removeCond = (i: number): void =>
    setSpec({ ...spec, where: spec.where.filter((_, k) => k !== i) })
  const updateCond = (i: number, patch: Partial<Cond>): void =>
    setSpec({
      ...spec,
      where: spec.where.map((c, k) => (k === i ? { ...c, ...patch } : c))
    })

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b p-2">
        <div className="text-sm font-semibold">Массовый редактор SQL</div>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-3 p-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Таблица</Label>
              <Select value={spec.table} onValueChange={(v) => setSpec({ ...spec, table: v })}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TABLES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Операция</Label>
              <Select value={spec.op} onValueChange={(v) => setSpec({ ...spec, op: v })}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="update">Update</SelectItem>
                  <SelectItem value="arithmetic">Arithmetic</SelectItem>
                  <SelectItem value="replace">Replace</SelectItem>
                  <SelectItem value="delete">Delete</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <Label>WHERE</Label>
              <Button size="sm" variant="outline" onClick={addCond}>
                + условие
              </Button>
            </div>
            <div className="space-y-1">
              {spec.where.map((c, i) => (
                <div key={i} className="flex gap-1">
                  <Input
                    className="h-8 text-xs"
                    placeholder="field"
                    value={c.field}
                    onChange={(e) => updateCond(i, { field: e.target.value })}
                  />
                  <Select value={c.op} onValueChange={(v) => updateCond(i, { op: v })}>
                    <SelectTrigger className="h-8 w-24 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['=', '!=', '>', '<', '>=', '<=', 'LIKE', 'IN'].map((o) => (
                        <SelectItem key={o} value={o}>
                          {o}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    className="h-8 flex-1 text-xs"
                    placeholder="value"
                    value={c.value}
                    onChange={(e) => updateCond(i, { value: e.target.value })}
                  />
                  <Button size="icon" variant="ghost" onClick={() => removeCond(i)}>
                    ×
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {spec.op === 'update' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Поле</Label>
                <Input
                  className="h-8 text-xs"
                  value={spec.setField}
                  onChange={(e) => setSpec({ ...spec, setField: e.target.value })}
                />
              </div>
              <div>
                <Label>Значение</Label>
                <Input
                  className="h-8 text-xs"
                  value={spec.setValue}
                  onChange={(e) => setSpec({ ...spec, setValue: e.target.value })}
                />
              </div>
            </div>
          )}

          {spec.op === 'arithmetic' && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Поле</Label>
                <Input
                  className="h-8 text-xs"
                  value={spec.arField}
                  onChange={(e) => setSpec({ ...spec, arField: e.target.value })}
                />
              </div>
              <div>
                <Label>Операция</Label>
                <Select value={spec.arOp} onValueChange={(v) => setSpec({ ...spec, arOp: v })}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['+', '-', '*', '/'].map((o) => (
                      <SelectItem key={o} value={o}>
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Значение</Label>
                <Input
                  className="h-8 text-xs"
                  value={spec.arValue}
                  onChange={(e) => setSpec({ ...spec, arValue: e.target.value })}
                />
              </div>
            </div>
          )}

          {spec.op === 'replace' && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Поле</Label>
                <Input
                  className="h-8 text-xs"
                  value={spec.replaceField}
                  onChange={(e) => setSpec({ ...spec, replaceField: e.target.value })}
                />
              </div>
              <div>
                <Label>Найти</Label>
                <Input
                  className="h-8 text-xs"
                  value={spec.replaceFind}
                  onChange={(e) => setSpec({ ...spec, replaceFind: e.target.value })}
                />
              </div>
              <div>
                <Label>Заменить на</Label>
                <Input
                  className="h-8 text-xs"
                  value={spec.replaceWith}
                  onChange={(e) => setSpec({ ...spec, replaceWith: e.target.value })}
                />
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <Button size="sm" onClick={doPreview}>
              <Search className="h-3.5 w-3.5" /> Предпросмотр
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={doExecute}
              disabled={!preview}
            >
              <Play className="h-3.5 w-3.5" /> Выполнить
            </Button>
          </div>

          {error && <div className="text-xs text-destructive">{error}</div>}

          {preview && (
            <div className="space-y-2 rounded-md border bg-muted/20 p-3">
              <div className="text-xs">
                <span className="font-semibold">Будет изменено: {preview.affected}</span>
                {preview.warnings.length > 0 && (
                  <div className="mt-1 text-yellow-500">
                    {preview.warnings.map((w, i) => (
                      <div key={i}>⚠ {w}</div>
                    ))}
                  </div>
                )}
              </div>
              <pre className="whitespace-pre-wrap rounded border bg-background p-2 font-mono text-xs">
                {preview.sql}
              </pre>
              {preview.sample.length > 0 && (
                <div className="text-xs">
                  <div className="mb-1 font-semibold">Образец изменений:</div>
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left">key</th>
                        <th className="text-left">было</th>
                        <th className="text-left">станет</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.sample.slice(0, 5).map((s, i) => {
                        const changed = Object.keys(s.before).filter(
                          (k) => s.before[k] !== s.after[k]
                        )
                        return (
                          <tr key={i} className="border-b border-border/40">
                            <td className="py-0.5 font-mono">{s.key}</td>
                            <td className="py-0.5 text-muted-foreground">
                              {changed.map((k) => `${k}=${JSON.stringify(s.before[k])}`).join(', ')}
                            </td>
                            <td className="py-0.5 text-green-500">
                              {changed.map((k) => `${k}=${JSON.stringify(s.after[k])}`).join(', ')}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          <div className="border-t pt-3">
            <div className="mb-1 text-xs font-semibold">История операций</div>
            {history.length === 0 && (
              <div className="text-xs text-muted-foreground">Нет операций</div>
            )}
            {history.slice(0, 20).map((h) => (
              <div
                key={h.id}
                className="flex items-center gap-2 border-b border-border/30 py-0.5 text-xs"
              >
                <span className="w-32 text-muted-foreground">
                  {new Date(h.timestamp).toLocaleString()}
                </span>
                <span className="w-40 font-mono">{h.spec.table}</span>
                <span className="w-24">{h.spec.op}</span>
                <span
                  className={
                    h.status === 'applied'
                      ? 'text-green-500'
                      : h.status === 'rolled_back'
                        ? 'text-yellow-500'
                        : 'text-destructive'
                  }
                >
                  {h.status}
                </span>
                <span className="text-muted-foreground">{h.affected} строк</span>
                <div className="flex-1" />
                {h.status === 'applied' && (
                  <Button size="sm" variant="outline" onClick={() => void doRollback(h.id)}>
                    <RotateCcw className="h-3 w-3" /> Откат
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}