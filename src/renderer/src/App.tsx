import { useEffect, useState } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Footer } from '@/components/Footer'
import { EntityList } from '@/components/EntityList'
import { MonacoSQLPreview } from '@/components/MonacoSQLPreview'
import { ConnectionDialog } from '@/components/ConnectionDialog'
import { DbcSettingsDialog } from '@/components/DbcSettingsDialog'
import { CreatureEditor } from '@/editors/CreatureEditor'
import { GenericEditor } from '@/editors/GenericEditor'
import { ItemEditor } from '@/editors/ItemEditor'
import { LootEditor } from '@/editors/LootEditor'
import { VendorEditor } from '@/editors/VendorEditor'
import { TrainerEditor } from '@/editors/TrainerEditor'
import { QuestEditor } from '@/editors/QuestEditor'
import { SmartAIEditor } from '@/editors/SmartAIEditor'
import { ConditionsEditor } from '@/editors/ConditionsEditor'
import { LinterPanel } from '@/panels/LinterPanel'
import { AssetsPanel } from '@/panels/AssetsPanel'
import { BatchSqlPanel } from '@/panels/BatchSqlPanel'
import { MpqImportPanel } from '@/panels/MpqImportPanel'
import { useAppStore } from '@/store/appStore'

const LOOT_TABLES = new Set([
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
])

export default function App(): JSX.Element {
  const { selectedTable, selectedRow, connected, setConnected, setWriteAllowed, theme } =
    useAppStore()
  const [connOpen, setConnOpen] = useState(false)
  const [dbcOpen, setDbcOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    if (!window.acde) return
    void window.acde.status().then(async (s) => {
      setConnected(s.connected, s.config)
      if (s.connected) {
        const r = await window.acde.readonly()
        setWriteAllowed(r.writeAllowed)
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const ctrl = e.ctrlKey || e.metaKey
      if (ctrl && e.key.toLowerCase() === 's') {
        e.preventDefault()
        document.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
          if (b.textContent?.includes('Сохранить')) b.click()
        })
      }
      if (ctrl && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        document
          .querySelectorAll<HTMLButtonElement>('button[title^="Undo"]')
          .forEach((b) => b.click())
      }
      if (ctrl && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault()
        document
          .querySelectorAll<HTMLButtonElement>('button[title^="Redo"]')
          .forEach((b) => b.click())
      }
      if (e.key === 'F5') {
        e.preventDefault()
        setRefreshKey((k) => k + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const renderEditor = (): JSX.Element => {
    if (selectedTable === '__linter') return <LinterPanel />
    if (selectedTable === '__assets') return <AssetsPanel />
    if (selectedTable === '__batch') return <BatchSqlPanel />
    if (selectedTable === '__mpqImport') return <MpqImportPanel />

    if (!connected) {
      return (
        <div className="p-6 text-sm text-muted-foreground">
          Подключитесь к базе данных, чтобы начать работу.
        </div>
      )
    }

    if (selectedTable === 'creature_template') return <CreatureEditor />
    if (selectedTable === 'item_template') return <ItemEditor />
    if (selectedTable === 'quest_template') return <QuestEditor />

    if (selectedTable === 'smart_scripts' && selectedRow) {
      const entry = selectedRow.entryorguid
      const st = (selectedRow.source_type as number | undefined) ?? 0
      if (entry != null)
        return <SmartAIEditor entryOrGuid={Number(entry)} sourceType={Number(st)} />
    }

    if (selectedTable === 'conditions' && selectedRow) {
      return (
        <ConditionsEditor
          sourceType={Number(selectedRow.SourceTypeOrReferenceId ?? 0)}
          sourceGroup={Number(selectedRow.SourceGroup ?? 0)}
          sourceEntry={Number(selectedRow.SourceEntry ?? 0)}
        />
      )
    }

    if (LOOT_TABLES.has(selectedTable) && selectedRow) {
      return (
        <LootEditor
          table={selectedTable}
          parentKey={selectedRow.entry as string | number}
          parentField="entry"
        />
      )
    }

    if (selectedTable === 'npc_vendor' && selectedRow?.entry) {
      return <VendorEditor entry={Number(selectedRow.entry)} />
    }

    if (
      (selectedTable === 'creature_default_trainer' ||
        selectedTable === 'npc_trainer' ||
        selectedTable === 'trainer' ||
        selectedTable === 'trainer_spell') &&
      selectedRow
    ) {
      const entry =
        (selectedRow.CreatureId as number | undefined) ??
        (selectedRow.entry as number | undefined) ??
        (selectedRow.ID as number | undefined)
      if (entry) return <TrainerEditor entry={Number(entry)} />
    }

    return <GenericEditor table={selectedTable} />
  }

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-screen w-screen flex-col">
        <Header
          onConnect={() => setConnOpen(true)}
          onDbc={() => setDbcOpen(true)}
          onExport={async () => {
            const r = await window.acde.exportSql({ table: selectedTable })
            if (r.ok) alert('Сохранено: ' + r.path)
          }}
          onImport={async () => {
            const r = await window.acde.importSql()
            if (r.ok) alert(`Выполнено ${r.executed}/${r.total}`)
          }}
        />
        <div className="flex min-h-0 flex-1">
          <Sidebar />
          <main className="flex min-w-0 flex-1">
            <section className="flex min-h-0 w-[480px] flex-col border-r">
              <EntityList
                refreshKey={refreshKey}
                onRefresh={() => setRefreshKey((k) => k + 1)}
              />
            </section>
            <section className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1">{renderEditor()}</div>
              <MonacoSQLPreview />
            </section>
          </main>
        </div>
        <Footer />
      </div>
      <ConnectionDialog open={connOpen} onOpenChange={setConnOpen} />
      <DbcSettingsDialog open={dbcOpen} onOpenChange={setDbcOpen} />
    </TooltipProvider>
  )
}