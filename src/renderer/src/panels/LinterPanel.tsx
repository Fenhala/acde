import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, FileDown, Filter, Play, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAppStore } from '@/store/appStore'
import type { LintReport, RuleInfo, Severity } from '@shared/types'

const TABLE_GROUPS: Record<string, string[]> = {
  creature_template: ['creature_template'],
  item_template: ['item_template'],
  quest_template: ['quest_template'],
  creature_equip_template: ['creature_equip_template'],
  loot: [
    'creature_loot_template',
    'gameobject_loot_template',
    'item_loot_template',
    'reference_loot_template',
    'disenchant_loot_template',
    'prospecting_loot_template',
    'milling_loot_template',
    'pickpocketing_loot_template',
    'skinning_loot_template',
    'spell_loot_template',
    'mail_loot_template',
    'fishing_loot_template'
  ],
  smart_scripts: ['smart_scripts'],
  conditions: ['conditions'],
  npc_vendor: ['npc_vendor']
}

export function LinterPanel(): JSX.Element {
  const { setSelectedTable, setSelectedRow } = useAppStore()
  const [rules, setRules] = useState<RuleInfo[]>([])
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [sevError, setSevError] = useState(true)
  const [sevWarning, setSevWarning] = useState(true)
  const [sevInfo, setSevInfo] = useState(false)
  const [running, setRunning] = useState(false)
  const [report, setReport] = useState<LintReport | null>(null)
  const [filterTable, setFilterTable] = useState('all')

  useEffect(() => {
    void window.acde.linterRules().then(setRules)
  }, [])

  const toggleGroup = (name: string, value: boolean): void => {
    const next = { ...selected }
    for (const t of TABLE_GROUPS[name]) next[t] = value
    setSelected(next)
  }

  const run = async (): Promise<void> => {
    setRunning(true)
    setReport(null)
    try {
      const tables = Object.entries(selected)
        .filter(([, v]) => v)
        .map(([k]) => k)
      const severities: Severity[] = []
      if (sevError) severities.push('error')
      if (sevWarning) severities.push('warning')
      if (sevInfo) severities.push('info')
      const r = await window.acde.linterRun({ tables, severities })
      setReport(r)
    } finally {
      setRunning(false)
    }
  }

  const grouped = useMemo(() => {
    if (!report) return {}
    const bySev: Record<Severity, Record<string, typeof report.issues>> = {
      error: {},
      warning: {},
      info: {}
    }
    for (const i of report.issues) {
      if (filterTable !== 'all' && i.table !== filterTable) continue
      if (!bySev[i.severity][i.table]) bySev[i.severity][i.table] = []
      bySev[i.severity][i.table].push(i)
    }
    return bySev
  }, [report, filterTable])

  const goTo = (issue: LintReport['issues'][number]): void => {
    setSelectedTable(issue.table)
    setSelectedRow({ [pkOf(issue.table)]: issue.entry })
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b p-2">
        <div className="text-sm font-semibold">Content Linter</div>
        <div className="flex-1" />
        <Button size="sm" onClick={run} disabled={running}>
          <Play className="h-3.5 w-3.5" /> {running ? 'Проверка…' : 'Запустить'}
        </Button>
        {report && (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void window.acde.linterExportJson(report)}
            >
              <Save className="h-3.5 w-3.5" /> JSON
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void window.acde.linterExportHtml(report)}
            >
              <FileDown className="h-3.5 w-3.5" /> HTML
            </Button>
          </>
        )}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[260px_1fr]">
        <div className="overflow-auto border-r p-2">
          <div className="mb-2 text-xs font-semibold">Таблицы</div>
          <div className="space-y-1">
            {Object.entries(TABLE_GROUPS).map(([name, list]) => {
              const allChecked = list.every((t) => selected[t])
              return (
                <label key={name} className="flex cursor-pointer items-center gap-2 text-xs">
                  <Checkbox
                    checked={allChecked}
                    onCheckedChange={(v) => toggleGroup(name, !!v)}
                  />
                  <span>{name}</span>
                </label>
              )
            })}
          </div>
          <div className="mb-2 mt-4 text-xs font-semibold">Severity</div>
          <div className="space-y-1">
            <label className="flex items-center gap-2 text-xs">
              <Checkbox checked={sevError} onCheckedChange={(v) => setSevError(!!v)} />
              <span className="text-destructive">Error</span>
            </label>
            <label className="flex items-center gap-2 text-xs">
              <Checkbox checked={sevWarning} onCheckedChange={(v) => setSevWarning(!!v)} />
              <span className="text-yellow-500">Warning</span>
            </label>
            <label className="flex items-center gap-2 text-xs">
              <Checkbox checked={sevInfo} onCheckedChange={(v) => setSevInfo(!!v)} />
              <span className="text-blue-400">Info</span>
            </label>
          </div>
          <div className="mt-4 text-xs text-muted-foreground">
            Правил зарегистрировано: {rules.length}
          </div>
        </div>

        <div className="flex min-h-0 flex-col">
          {report && (
            <div className="flex items-center gap-3 border-b p-2 text-xs">
              <div className="text-destructive">Errors: {report.summary.errors}</div>
              <div className="text-yellow-500">Warnings: {report.summary.warnings}</div>
              <div className="text-blue-400">Info: {report.summary.infos}</div>
              <div className="text-muted-foreground">Строк: {report.scannedRows}</div>
              <div className="text-muted-foreground">За {report.durationMs} мс</div>
              <div className="flex-1" />
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              <select
                className="rounded-md border border-input bg-background px-2 py-0.5 text-xs"
                value={filterTable}
                onChange={(e) => setFilterTable(e.target.value)}
              >
                <option value="all">все таблицы</option>
                {Array.from(new Set(report.issues.map((i) => i.table))).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          )}
          <ScrollArea className="flex-1">
            {!report && !running && (
              <div className="p-6 text-sm text-muted-foreground">
                Выберите таблицы и нажмите «Запустить»
              </div>
            )}
            {running && <div className="p-6 text-sm text-muted-foreground">Проверка…</div>}
            {report && (
              <div className="space-y-3 p-2">
                {(['error', 'warning', 'info'] as const).map((sev) => {
                  const groups = grouped[sev] ?? {}
                  const count = Object.values(groups).reduce((a, b) => a + b.length, 0)
                  if (count === 0) return null
                  return (
                    <div key={sev}>
                      <div
                        className={`mb-1 text-xs font-semibold ${
                          sev === 'error'
                            ? 'text-destructive'
                            : sev === 'warning'
                              ? 'text-yellow-500'
                              : 'text-blue-400'
                        }`}
                      >
                        {sev.toUpperCase()} ({count})
                      </div>
                      {Object.entries(groups).map(([table, list]) => (
                        <div key={table} className="mb-2 ml-2">
                          <div className="mb-0.5 text-xs text-muted-foreground">
                            {table}
                          </div>
                          {list.map((it, i) => (
                            <div
                              key={i}
                              className="flex cursor-pointer items-center gap-2 rounded px-2 py-0.5 text-xs hover:bg-accent"
                              onClick={() => goTo(it)}
                            >
                              <span className="w-28 truncate font-mono text-muted-foreground">
                                [{it.ruleId}]
                              </span>
                              <span className="w-24 truncate text-muted-foreground">
                                #{it.entry}
                              </span>
                              <span className="flex-1 truncate">{it.message}</span>
                              <ArrowRight className="h-3 w-3 opacity-50" />
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )
                })}
                {report.issues.length === 0 && (
                  <div className="p-4 text-sm text-green-500">Проблем не найдено ✓</div>
                )}
              </div>
            )}
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}

function pkOf(table: string): string {
  if (table === 'creature_template') return 'entry'
  if (table === 'creature_equip_template') return 'CreatureID'
  if (table === 'item_template') return 'entry'
  if (table === 'quest_template') return 'ID'
  if (table === 'smart_scripts') return 'entryorguid'
  if (table === 'conditions') return 'SourceEntry'
  if (table === 'npc_vendor') return 'entry'
  if (table.endsWith('_loot_template')) return 'entry'
  return 'entry'
}