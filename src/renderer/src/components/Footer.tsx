import { useAppStore } from '@/store/appStore'
import { cn } from '@/utils/cn'

export function Footer(): JSX.Element {
  const { issues, sqlPreview, connected } = useAppStore()
  const errors = issues.filter((i) => i.severity === 'error').length
  const warnings = issues.filter((i) => i.severity === 'warning').length

  return (
    <footer className="flex h-8 items-center gap-3 border-t bg-card px-3 text-xs">
      <span
        className={cn(
          'flex items-center gap-1',
          connected ? 'text-green-500' : 'text-muted-foreground'
        )}
      >
        ● {connected ? 'Connected' : 'Disconnected'}
      </span>
      <span className="flex-1 truncate text-muted-foreground">
        {sqlPreview ? 'SQL: ' + sqlPreview.slice(0, 120) : '—'}
      </span>
      {errors > 0 && <span className="text-destructive">{errors} errors</span>}
      {warnings > 0 && <span className="text-yellow-500">{warnings} warnings</span>}
    </footer>
  )
}