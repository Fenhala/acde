import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/components/ui/tabs'
import { PropertyGrid } from '@/components/PropertyGrid'
import { Creature3DPreview } from '@/components/Creature3DPreview'
import { EquipTab } from '@/editors/EquipTab'
import { useAppStore } from '@/store/appStore'

export function CreatureEditor(): JSX.Element {
  const { selectedRow, setSqlPreview, setIssues, writeAllowed } = useAppStore()
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null)
  const [tab, setTab] = useState('main')

  useEffect(() => {
    setDraft(selectedRow ? { ...selectedRow } : null)
  }, [selectedRow])

  useEffect(() => {
    if (!draft) return
    const isNew = !draft.entry
    void (async () => {
      const sql = await window.acde.previewSql({
        action: isNew ? 'insert' : 'update',
        table: 'creature_template',
        data: draft,
        where: { entry: draft.entry }
      })
      setSqlPreview(sql)
      setIssues(await window.acde.validate({ table: 'creature_template', row: draft }))
    })()
  }, [draft, setSqlPreview, setIssues])

  const save = async (): Promise<void> => {
    if (!draft || !writeAllowed) {
      alert('Запись запрещена (read-only режим)')
      return
    }
    const isNew = !draft.entry
    try {
      if (isNew) {
        const id = prompt('Entry для нового существа:', '900000')
        if (!id) return
        draft.entry = Number(id)
        await window.acde.insert({ table: 'creature_template', data: draft })
      } else {
        await window.acde.update({
          table: 'creature_template',
          data: draft,
          where: { entry: draft.entry }
        })
        await window.acde.cacheInvalidateCreature(Number(draft.entry))
      }
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  if (!draft) {
    return <div className="p-6 text-sm text-muted-foreground">Выберите существо</div>
  }

  return (
    <div className="flex h-full flex-col">
      <Tabs value={tab} onValueChange={setTab} className="flex h-full flex-col">
        <TabsList>
          <TabsTrigger value="main">Основное</TabsTrigger>
          <TabsTrigger value="equip">Экипировка</TabsTrigger>
          <TabsTrigger value="3d">3D</TabsTrigger>
        </TabsList>
        <div className="flex-1 overflow-auto">
          <TabsContent value="main">
            <PropertyGrid
              row={draft}
              onChange={setDraft}
              columns={4}
              readOnlyKeys={['entry']}
            />
          </TabsContent>
          <TabsContent value="equip">
            <EquipTab creature={draft} />
          </TabsContent>
          <TabsContent value="3d">
            <div className="p-3">
              <Creature3DPreview creature={draft} items={{ slot1: 0, slot2: 0, slot3: 0 }} />
            </div>
          </TabsContent>
        </div>
      </Tabs>
      <div className="flex justify-end border-t p-2">
        <Button size="sm" onClick={save} disabled={!writeAllowed}>
          Сохранить
        </Button>
      </div>
    </div>
  )
}