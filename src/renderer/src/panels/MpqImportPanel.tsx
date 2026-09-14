import { useState } from 'react'
import { AlertTriangle, CheckCircle2, FolderOpen, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type { ConflictResolution, PatchAnalysis } from '@shared/types'

export function MpqImportPanel(): JSX.Element {
  const [filePath, setFilePath] = useState('')
  const [analysis, setAnalysis] = useState<PatchAnalysis | null>(null)
  const [selectedTables, setSelectedTables] = useState<Record<string, boolean>>({})
  const [resolutions, setResolutions] = useState<Record<string, ConflictResolution>>({})
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')

  const pick = async (): Promise<void> => {
    const r = await window.acde.mpqImportPick()
    if (r.ok && r.path) {
      setFilePath(r.path)
      setAnalysis(null)
      setResult('')
    }
  }

  const analyze = async (): Promise<void> => {
    if (!filePath) return
    setBusy(true)
    setResult('')
    try {
      const r = await window.acde.mpqImportAnalyze(filePath)
      if (!r.ok) {
        setResult('Ошибка: ' + r.error)
        return
      }
      if (!r.analysis) return
      setAnalysis(r.analysis)
      const sel: Record<string, boolean> = {}
      const res: Record<string, ConflictResolution> = {}
      for (const t of Object.keys(r.analysis.sqlPreview)) {
        sel[t] = true
        res[t] = 'take_patch'
      }
      setSelectedTables(sel)
      setResolutions(res)
    } finally {
      setBusy(false)
    }
  }

  const apply = async (): Promise<void> => {
    if (!analysis) return
    setBusy(true)
    setResult('')
    try {
      const tables = Object.entries(selectedTables)
        .filter(([, v]) => v)
        .map(([k]) => k)
      const r = await window.acde.mpqImportApply({
        fileOrDir: filePath,
        tables,
        resolutions
      })
      if (!r.ok) setResult('Ошибки: ' + r.errors.join('; '))
      else
        setResult(
          `Импорт завершён. Вставлено: ${r.inserted}, обновлено: ${r.updated}, удалено: ${r.deleted}, пропущено: ${r.skipped}`
        )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b p-2">
        <div className="text-sm font-semibold">Импорт из MPQ-патчей</div>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-3 p-3">
          <div className="flex gap-2">
            <input
              className="flex-1 rounded-md border border-input bg-background px-2 py-1 text-xs"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              placeholder="/path/to/patch-Z.MPQ или /path/to/patch-dir/"
            />
            <Button size="sm" variant="outline" onClick={pick}>
              <FolderOpen className="h-3.5 w-3.5" /> Обзор
            </Button>
            <Button size="sm" onClick={analyze} disabled={busy || !filePath}>
              {busy ? 'Анализ…' : 'Анализ патча'}
            </Button>
          </div>

          {analysis && (
            <>
              <div className="space-y-1 rounded-md border p-3 text-xs">
                <div className="mb-1 font-semibold">Содержимое патча</div>
                <div>DBC: {analysis.dbcFiles.length} файлов</div>
                <div>SQL: {analysis.sqlFiles.length} файлов</div>
                <div>Lua: {analysis.luaFiles.length} файлов</div>
                <div>Модели/текстуры: {analysis.modelFiles.length} файлов</div>
              </div>

              <div>
                <div className="mb-1 text-xs font-semibold">Таблицы для импорта</div>
                {Object.entries(analysis.sqlPreview).map(([table, p]) => (
                  <div key={table} className="mb-1 rounded-md border p-2 text-xs">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={!!selectedTables[table]}
                        onCheckedChange={(v) =>
                          setSelectedTables({ ...selectedTables, [table]: !!v })
                        }
                      />
                      <span className="font-mono">{table}</span>
                      <span className="text-green-500">+{p.newRows}</span>
                      <span className="text-yellow-500">~{p.updateRows}</span>
                      <span className="text-destructive">-{p.deleteRows}</span>
                      {p.conflicts.length > 0 && (
                        <span className="flex items-center gap-1 text-yellow-500">
                          <AlertTriangle className="h-3 w-3" />
                          Конфликтов: {p.conflicts.length}
                        </span>
                      )}
                    </div>
                    {p.conflicts.length > 0 && selectedTables[table] && (
                      <div className="ml-6 mt-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Label>Разрешение:</Label>
                          <Select
                            value={resolutions[table] ?? 'take_patch'}
                            onValueChange={(v) =>
                              setResolutions({
                                ...resolutions,
                                [table]: v as ConflictResolution
                              })
                            }
                          >
                            <SelectTrigger className="h-7 w-48 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="take_patch">Взять из патча</SelectItem>
                              <SelectItem value="keep_current">Оставить в БД</SelectItem>
                              <SelectItem value="skip">Пропустить</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="text-muted-foreground">
                          Примеры:{' '}
                          {p.conflicts.slice(0, 3).map((c, i) => (
                            <div key={i}>
                              [{String(c.key)}] {c.field}: {String(c.current)} →{' '}
                              {String(c.incoming)}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <Button size="sm" variant="destructive" onClick={apply} disabled={busy}>
                <Play className="h-3.5 w-3.5" /> {busy ? 'Импорт…' : 'Применить импорт'}
              </Button>

              {result && (
                <div
                  className={`flex items-center gap-1 text-xs ${
                    result.startsWith('Ошибки') ? 'text-destructive' : 'text-green-500'
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {result}
                </div>
              )}
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}