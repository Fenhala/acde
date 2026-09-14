import { useState } from 'react'
import { AlertTriangle, Download, Package, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { AssetScanReport, AssetUsage } from '@shared/types'

export function AssetsPanel(): JSX.Element {
  const [report, setReport] = useState<AssetScanReport | null>(null)
  const [running, setRunning] = useState(false)
  const [selected, setSelected] = useState<AssetUsage | null>(null)

  const scan = async (): Promise<void> => {
    setRunning(true)
    try {
      setReport(await window.acde.assetsScan())
    } finally {
      setRunning(false)
    }
  }

  const totalUsed = report
    ? report.models.creature.length +
      report.models.item.length +
      report.models.gameobject.length
    : 0

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b p-2">
        <div className="text-sm font-semibold">Менеджер ассетов</div>
        <div className="flex-1" />
        <Button size="sm" onClick={scan} disabled={running}>
          <RefreshCw className={`h-3.5 w-3.5 ${running ? 'animate-spin' : ''}`} />
          {running ? 'Сканирование…' : 'Сканировать'}
        </Button>
        {report && (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void window.acde.assetsExportCsv(report)}
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void window.acde.assetsExportJson(report)}
            >
              <Download className="h-3.5 w-3.5" /> JSON
            </Button>
          </>
        )}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[280px_1fr]">
        <div className="space-y-2 overflow-auto border-r p-2">
          {report && (
            <>
              <div className="text-xs">
                <div className="mb-1 font-semibold">Статистика</div>
                <div className="text-muted-foreground">
                  Всего использований: {totalUsed}
                </div>
                <div className="text-muted-foreground">
                  CreatureDisplayInfo.dbc: {report.dbcSizes.creatureDisplay}
                </div>
                <div className="text-destructive">
                  Битых: {report.broken.length}
                </div>
                <div className="text-yellow-500">
                  Дубликатов: {report.duplicates.length}
                </div>
              </div>
              <div className="space-y-0.5 text-xs">
                <div className="mb-1 font-semibold">Категории</div>
                <Cat name="Модели существ" count={report.models.creature.length} />
                <Cat name="Модели предметов" count={report.models.item.length} />
                <Cat name="Модели GameObjects" count={report.models.gameobject.length} />
                {report.broken.length > 0 && (
                  <div className="flex items-center gap-1 text-destructive">
                    <AlertTriangle className="h-3 w-3" />
                    Битые ({report.broken.length})
                  </div>
                )}
              </div>
            </>
          )}
          {!report && (
            <div className="p-2 text-xs text-muted-foreground">
              Нажмите «Сканировать» для сбора информации об ассетах
            </div>
          )}
        </div>

        <div className="flex min-h-0 flex-col">
          {report && (
            <ScrollArea className="flex-1">
              <div className="space-y-4 p-3">
                {report.broken.length > 0 && (
                  <Section title="Битые ссылки" tone="destructive">
                    {report.broken.map((b, i) => (
                      <div
                        key={i}
                        className="flex cursor-pointer items-center gap-2 rounded px-2 py-0.5 text-xs hover:bg-accent"
                        onClick={() =>
                          setSelected({
                            table: b.table,
                            entry: b.entry,
                            field: 'displayid',
                            displayId: b.displayId
                          })
                        }
                      >
                        <Package className="h-3 w-3 opacity-50" />
                        <span className="w-32 font-mono">
                          {b.table}#{b.entry}
                        </span>
                        <span>DisplayID {b.displayId}</span>
                        <span className="ml-auto text-destructive">{b.reason}</span>
                      </div>
                    ))}
                  </Section>
                )}

                {report.duplicates.length > 0 && (
                  <Section title="Дубликаты DisplayID" tone="warning">
                    {report.duplicates.slice(0, 100).map((d, i) => (
                      <div key={i} className="rounded px-2 py-0.5 text-xs hover:bg-accent">
                        <span className="font-mono">DisplayID {d.displayId}</span>
                        <span className="ml-2 text-muted-foreground">
                          {d.tables.join(', ')} — {d.entries.slice(0, 5).join(', ')}
                          {d.entries.length > 5 ? '…' : ''}
                        </span>
                      </div>
                    ))}
                  </Section>
                )}

                <Section title={`Модели существ (${report.models.creature.length})`}>
                  {report.models.creature.slice(0, 200).map((u, i) => (
                    <UsageRow key={i} u={u} onClick={() => setSelected(u)} />
                  ))}
                </Section>
                <Section title={`Модели предметов (${report.models.item.length})`}>
                  {report.models.item.slice(0, 200).map((u, i) => (
                    <UsageRow key={i} u={u} onClick={() => setSelected(u)} />
                  ))}
                </Section>
                <Section title={`Модели GameObjects (${report.models.gameobject.length})`}>
                  {report.models.gameobject.slice(0, 200).map((u, i) => (
                    <UsageRow key={i} u={u} onClick={() => setSelected(u)} />
                  ))}
                </Section>
              </div>
            </ScrollArea>
          )}

          {selected && (
            <div className="border-t p-2 text-xs">
              <div className="mb-1 font-semibold">Выбрано</div>
              <div>Таблица: {selected.table}</div>
              <div>Entry: {selected.entry}</div>
              <div>Поле: {selected.field}</div>
              <div>DisplayID: {selected.displayId}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Cat({ name, count }: { name: string; count: number }): JSX.Element {
  return (
    <div className="flex items-center justify-between">
      <span>▸ {name}</span>
      <span className="text-muted-foreground">{count}</span>
    </div>
  )
}

function Section({
  title,
  children,
  tone
}: {
  title: string
  children: React.ReactNode
  tone?: 'destructive' | 'warning'
}): JSX.Element {
  const cls =
    tone === 'destructive'
      ? 'text-destructive'
      : tone === 'warning'
        ? 'text-yellow-500'
        : ''
  return (
    <div>
      <div className={`mb-1 text-xs font-semibold ${cls}`}>{title}</div>
      <div>{children}</div>
    </div>
  )
}

function UsageRow({
  u,
  onClick
}: {
  u: AssetUsage
  onClick: () => void
}): JSX.Element {
  return (
    <div
      className="flex cursor-pointer items-center gap-2 rounded px-2 py-0.5 text-xs hover:bg-accent"
      onClick={onClick}
    >
      <span className="w-40 truncate font-mono">
        {u.table}#{u.entry}
      </span>
      <span className="w-24 text-muted-foreground">{u.field}</span>
      <span>→ {u.displayId}</span>
    </div>
  )
}