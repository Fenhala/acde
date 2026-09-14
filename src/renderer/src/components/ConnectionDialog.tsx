import { useEffect, useState } from 'react'
import { Save, Trash2, Upload } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAppStore } from '@/store/appStore'
import type { DBConfig, Profile } from '@shared/types'

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
}

const EMPTY: DBConfig = {
  host: '127.0.0.1',
  port: 3306,
  user: 'root',
  password: '',
  database: 'world'
}

export function ConnectionDialog({ open, onOpenChange }: Props): JSX.Element {
  const { setConnected, setWriteAllowed } = useAppStore()
  const [cfg, setCfg] = useState<DBConfig>(EMPTY)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null)

  useEffect(() => {
    if (open) void loadProfiles()
  }, [open])

  const loadProfiles = async (): Promise<void> => {
    const list = await window.acde.profilesList()
    setProfiles(list)
  }

  const connect = async (): Promise<void> => {
    setLoading(true)
    setError('')
    try {
      await window.acde.connect(cfg)
      setConnected(true, cfg)
      const ro = await window.acde.readonly()
      setWriteAllowed(ro.writeAllowed)
      onOpenChange(false)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  const saveProfile = async (): Promise<void> => {
    const name = prompt(
      'Название профиля:',
      `${cfg.user}@${cfg.host}/${cfg.database}`
    )
    if (!name) return
    const id = activeProfileId ?? crypto.randomUUID()
    if (activeProfileId) {
      await window.acde.profilesUpdate({
        id,
        patch: { name, config: cfg }
      })
    } else {
      const p = await window.acde.profilesAdd({ id, name, config: cfg })
      setActiveProfileId(p.id)
    }
    await loadProfiles()
  }

  const loadProfile = (p: Profile): void => {
    setCfg(p.config)
    setActiveProfileId(p.id)
  }

  const removeProfile = async (id: string): Promise<void> => {
    if (!confirm('Удалить профиль?')) return
    await window.acde.profilesRemove(id)
    if (activeProfileId === id) setActiveProfileId(null)
    await loadProfiles()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogTitle className="mb-3 text-base font-semibold">
          Подключение к БД world
        </DialogTitle>

        {profiles.length > 0 && (
          <div className="mb-3">
            <Label>Профили</Label>
            <div className="mt-1 flex flex-wrap gap-1">
              {profiles.map((p) => (
                <div
                  key={p.id}
                  className={`flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-xs ${
                    activeProfileId === p.id ? 'bg-accent' : ''
                  }`}
                  onClick={() => loadProfile(p)}
                >
                  <Upload className="h-3 w-3" />
                  {p.name}
                  <button
                    className="ml-1 text-muted-foreground hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation()
                      void removeProfile(p.id)
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label>Host</Label>
            <Input
              value={cfg.host}
              onChange={(e) => setCfg({ ...cfg, host: e.target.value })}
            />
          </div>
          <div>
            <Label>Port</Label>
            <Input
              type="number"
              value={cfg.port}
              onChange={(e) => setCfg({ ...cfg, port: +e.target.value })}
            />
          </div>
          <div>
            <Label>Database</Label>
            <Input
              value={cfg.database}
              onChange={(e) => setCfg({ ...cfg, database: e.target.value })}
            />
          </div>
          <div>
            <Label>User</Label>
            <Input
              value={cfg.user}
              onChange={(e) => setCfg({ ...cfg, user: e.target.value })}
            />
          </div>
          <div>
            <Label>Password</Label>
            <Input
              type="password"
              value={cfg.password}
              onChange={(e) => setCfg({ ...cfg, password: e.target.value })}
            />
          </div>
        </div>

        {error && <div className="mt-3 break-all text-xs text-destructive">{error}</div>}

        <div className="mt-4 flex items-center gap-2">
          <Button variant="outline" onClick={saveProfile}>
            <Save className="h-3.5 w-3.5" /> Сохранить профиль
          </Button>
          <div className="flex-1" />
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button disabled={loading} onClick={connect}>
            {loading ? 'Подключение…' : 'Подключиться'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}