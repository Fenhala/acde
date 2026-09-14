import {
  BookOpen,
  Database,
  Download,
  Lock,
  Moon,
  Sun,
  Trash2,
  Unlock,
  Upload
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/appStore'

interface Props {
  onConnect: () => void
  onExport: () => void
  onImport: () => void
  onDbc: () => void
}

export function Header({ onConnect, onExport, onImport, onDbc }: Props): JSX.Element {
  const { connected, theme, setTheme, config, writeAllowed } = useAppStore()

  const clearDrafts = async (): Promise<void> => {
    if (!confirm('Удалить все черновики?')) return
    await window.acde.draftClear()
    alert('Черновики удалены')
  }

  return (
    <header className="flex h-12 items-center gap-2 border-b bg-card px-3">
      <div className="text-sm font-semibold tracking-wide">ACDE</div>
      <div className="text-xs text-muted-foreground">AzerothCore Database Editor</div>
      <div className="flex-1" />
      {connected && (
        <div
          className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs ${
            writeAllowed
              ? 'bg-green-500/10 text-green-500'
              : 'bg-yellow-500/10 text-yellow-500'
          }`}
          title={writeAllowed ? 'Запись разрешена (world)' : 'Read-only режим'}
        >
          {writeAllowed ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
          {writeAllowed ? 'RW' : 'RO'}
        </div>
      )}
      <Button size="sm" variant="outline" onClick={onDbc}>
        <BookOpen className="h-3.5 w-3.5" /> DBC
      </Button>
      <Button size="sm" variant="outline" onClick={clearDrafts}>
        <Trash2 className="h-3.5 w-3.5" /> Drafts
      </Button>
      <Button
        size="sm"
        variant={connected ? 'secondary' : 'default'}
        onClick={onConnect}
      >
        <Database className="h-3.5 w-3.5" />
        {connected ? `${config?.database}@${config?.host}` : 'Подключиться'}
      </Button>
      <Button size="sm" variant="outline" onClick={onExport} disabled={!connected}>
        <Download className="h-3.5 w-3.5" /> Экспорт
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={onImport}
        disabled={!connected || !writeAllowed}
      >
        <Upload className="h-3.5 w-3.5" /> Импорт
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      >
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Button>
    </header>
  )
}