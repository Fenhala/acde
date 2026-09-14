import { useEffect, useState } from 'react'
import { Archive, CheckCircle2, FolderOpen, Package, XCircle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
}

export function DbcSettingsDialog({ open, onOpenChange }: Props): JSX.Element {
  const [tab, setTab] = useState('folder')
  const [path, setPath] = useState('')
  const [dataDir, setDataDir] = useState('')
  const [locale, setLocale] = useState('enUS')
  const [locales, setLocales] = useState<string[]>([])
  const [status, setStatus] = useState<{
    item: number
    display: number
    faction: number
  } | null>(null)
  const [mpqStatus, setMpqStatus] = useState<{
    open: boolean
    locale: string
    archives: string[]
  } | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    void window.acde.dbcStatus().then(setStatus)
    void window.acde.mpqStatus().then(setMpqStatus)
    const savedPath = localStorage.getItem('acde.dbcDir')
    const savedData = localStorage.getItem('acde.dataDir')
    const savedLocale = localStorage.getItem('acde.locale')
    if (savedPath) setPath(savedPath)
    if (savedData) setDataDir(savedData)
    if (savedLocale) setLocale(savedLocale)
  }, [open])

  const pickFolder = async (): Promise<void> => {
    const r = await window.acde.dbcPickDir()
    if (r.ok && r.path) setPath(r.path)
  }

  const pickData = async (): Promise<void> => {
    const r = await window.acde.mpqPickDir()
    if (r.ok && r.path) {
      setDataDir(r.path)
      const ls = await window.acde.mpqListLocales(r.path)
      setLocales(ls)
      if (ls.length && !ls.includes(locale)) setLocale(ls[0])
    }
  }

  const loadFromFolder = async (): Promise<void> => {
    if (!path) return
    setLoading(true)
    try {
      const r = await window.acde.dbcLoad(path)
      if (r.ok) {
        localStorage.setItem('acde.dbcDir', path)
        const s = await window.acde.dbcStatus()
        setStatus(s)
        alert(
          `Загружено из папки:\nItem: ${r.counts.Item}\nCreatureDisplayInfo: ${r.counts.CreatureDisplayInfo}\nFaction: ${r.counts.Faction}`
        )
      }
    } finally {
      setLoading(false)
    }
  }

  const openMpq = async (): Promise<void> => {
    if (!dataDir) return
    setLoading(true)
    try {
      const r = await window.acde.mpqOpen({ dataDir, locale })
      if (!r.ok) {
        alert(r.error ?? 'Ошибка открытия MPQ')
        return
      }
      localStorage.setItem('acde.dataDir', dataDir)
      localStorage.setItem('acde.locale', locale)
      setMpqStatus(await window.acde.mpqStatus())
      alert(`Открыто MPQ-архивов: ${r.archives}\nLocale: ${r.locale}`)
    } finally {
      setLoading(false)
    }
  }

  const loadFromMpq = async (): Promise<void> => {
    setLoading(true)
    try {
      const r = await window.acde.dbcLoadFromMpq()
      if (!r.ok) {
        alert(r.error ?? 'Ошибка загрузки DBC из MPQ')
        return
      }
      const s = await window.acde.dbcStatus()
      setStatus(s)
      alert(
        `Загружено из MPQ:\nItem: ${r.counts?.Item}\nCreatureDisplayInfo: ${r.counts?.CreatureDisplayInfo}\nFaction: ${r.counts?.Faction}`
      )
    } finally {
      setLoading(false)
    }
  }

  const closeMpq = async (): Promise<void> => {
    await window.acde.mpqClose()
    setMpqStatus(await window.acde.mpqStatus())
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogTitle className="mb-3 text-base font-semibold">
          DBC справочники
        </DialogTitle>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="folder">
              <FolderOpen className="mr-1 h-3.5 w-3.5" /> Папка с DBC
            </TabsTrigger>
            <TabsTrigger value="mpq">
              <Package className="mr-1 h-3.5 w-3.5" /> MPQ (Data клиента)
            </TabsTrigger>
          </TabsList>

          <TabsContent value="folder">
            <div className="space-y-3 pt-2">
              <div className="flex gap-2">
                <input
                  className="flex-1 rounded-md border border-input bg-background px-2 py-1 text-xs"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                  placeholder="/path/to/dbc"
                />
                <Button size="sm" variant="outline" onClick={pickFolder}>
                  <FolderOpen className="h-3.5 w-3.5" /> Папка
                </Button>
              </div>
              <Button size="sm" onClick={loadFromFolder} disabled={loading || !path}>
                {loading ? 'Загрузка…' : 'Загрузить из папки'}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="mpq">
            <div className="space-y-3 pt-2">
              <div className="flex gap-2">
                <input
                  className="flex-1 rounded-md border border-input bg-background px-2 py-1 text-xs"
                  value={dataDir}
                  onChange={(e) => setDataDir(e.target.value)}
                  placeholder="/path/to/WoW/Data"
                />
                <Button size="sm" variant="outline" onClick={pickData}>
                  <FolderOpen className="h-3.5 w-3.5" /> Data
                </Button>
              </div>
              <div>
                <Label>Локаль</Label>
                <div className="flex gap-2">
                  <Select value={locale} onValueChange={setLocale}>
                    <SelectTrigger className="h-8 w-40 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(locales.length
                        ? locales
                        : ['enUS', 'ruRU', 'deDE', 'frFR', 'esES', 'zhCN', 'zhTW', 'koKR']
                      ).map((l) => (
                        <SelectItem key={l} value={l}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={openMpq}
                    disabled={loading || !dataDir}
                  >
                    <Archive className="h-3.5 w-3.5" /> Открыть MPQ
                  </Button>
                  {mpqStatus?.open && (
                    <Button size="sm" variant="outline" onClick={closeMpq}>
                      Закрыть
                    </Button>
                  )}
                </div>
              </div>

              {mpqStatus?.open && (
                <div className="space-y-1 rounded-md border p-2 text-xs">
                  <div className="flex items-center gap-1 text-green-500">
                    <CheckCircle2 className="h-3 w-3" />
                    Открыто: {mpqStatus.archives.length} архивов, locale={mpqStatus.locale}
                  </div>
                  <div className="break-all text-muted-foreground">
                    {mpqStatus.archives
                      .map((a) => a.split(/[\\/]/).slice(-2).join('/'))
                      .join(' → ')}
                  </div>
                </div>
              )}

              <Button
                size="sm"
                onClick={loadFromMpq}
                disabled={loading || !mpqStatus?.open}
              >
                {loading ? 'Чтение…' : 'Загрузить DBC из MPQ'}
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        {status && (
          <div className="mt-3 space-y-0.5 border-t pt-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              {status.item > 0 ? (
                <CheckCircle2 className="h-3 w-3 text-green-500" />
              ) : (
                <XCircle className="h-3 w-3 text-destructive" />
              )}
              Item.dbc: {status.item} записей
            </div>
            <div className="flex items-center gap-1">
              {status.display > 0 ? (
                <CheckCircle2 className="h-3 w-3 text-green-500" />
              ) : (
                <XCircle className="h-3 w-3 text-destructive" />
              )}
              CreatureDisplayInfo.dbc: {status.display} записей
            </div>
            <div className="flex items-center gap-1">
              {status.faction > 0 ? (
                <CheckCircle2 className="h-3 w-3 text-green-500" />
              ) : (
                <XCircle className="h-3 w-3 text-destructive" />
              )}
              Faction.dbc: {status.faction} записей
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}