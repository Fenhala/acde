import { useEffect, useRef, useState } from 'react'
import { cn } from '@/utils/cn'

export interface ContextMenuItem {
  label: string
  icon?: React.ReactNode
  onClick: () => void
  disabled?: boolean
  destructive?: boolean
  separator?: boolean
}

interface Props {
  items: ContextMenuItem[]
  children: React.ReactNode
  onContext?: (e: React.MouseEvent) => void
}

export function ContextMenu({ items, children, onContext }: Props): JSX.Element {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent): void => {
      if (ref.current && ref.current.contains(e.target as Node)) return
      setOpen(false)
    }
    const onEsc = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('mousedown', close)
    window.addEventListener('keydown', onEsc)
    return () => {
      window.removeEventListener('mousedown', close)
      window.removeEventListener('keydown', onEsc)
    }
  }, [open])

  const handle = (e: React.MouseEvent): void => {
    e.preventDefault()
    onContext?.(e)
    const menuWidth = 220
    const menuHeight = items.length * 30
    const x = Math.min(e.clientX, window.innerWidth - menuWidth - 4)
    const y = Math.min(e.clientY, window.innerHeight - menuHeight - 4)
    setPos({ x, y })
    setOpen(true)
  }

  return (
    <>
      <div onContextMenu={handle}>{children}</div>
      {open && (
        <div
          ref={ref}
          className="fixed z-50 min-w-[200px] rounded-md border bg-popover py-1 shadow-lg"
          style={{ left: pos.x, top: pos.y }}
        >
          {items.map((it, i) =>
            it.separator ? (
              <div key={i} className="my-1 border-t" />
            ) : (
              <button
                key={i}
                disabled={it.disabled}
                onClick={() => {
                  setOpen(false)
                  it.onClick()
                }}
                className={cn(
                  'flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs hover:bg-accent disabled:opacity-50 disabled:hover:bg-transparent',
                  it.destructive && 'text-destructive hover:text-destructive'
                )}
              >
                {it.icon}
                {it.label}
              </button>
            )
          )}
        </div>
      )}
    </>
  )
}