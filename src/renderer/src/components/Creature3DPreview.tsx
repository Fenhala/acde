import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Viewer3D } from '@/components/Viewer3D'

interface Props {
  creature: Record<string, unknown>
  items: { slot1?: number; slot2?: number; slot3?: number }
}

export function Creature3DPreview({ creature, items }: Props): JSX.Element {
  const [qualities, setQualities] = useState<[number, number, number]>([0, 0, 0])
  const [loading, setLoading] = useState(false)

  const load = async (): Promise<void> => {
    setLoading(true)
    try {
      const out: [number, number, number] = [0, 0, 0]
      const ids = [items.slot1, items.slot2, items.slot3]
      for (let i = 0; i < 3; i++) {
        const id = ids[i]
        if (id && id > 0) {
          const it = await window.acde.cacheItem(id)
          out[i] = ((it as { Quality?: number } | null)?.Quality ?? 1) + 1
        }
      }
      setQualities(out)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.slot1, items.slot2, items.slot3])

  return (
    <div className="relative">
      <Viewer3D
        modelId={
          (creature.displayid1 as number | undefined) ??
          (creature.displayid as number | undefined) ??
          0
        }
        quality1={qualities[0]}
        quality2={qualities[1]}
        quality3={qualities[2]}
        height={420}
      />
      <div className="absolute left-2 top-2 rounded bg-black/50 px-2 py-1 text-[10px] text-white">
        Model:{' '}
        {(creature.displayid1 as number | undefined) ??
          (creature.displayid as number | undefined) ??
          '—'}{' '}
        · Slots: {items.slot1 ?? 0} / {items.slot2 ?? 0} / {items.slot3 ?? 0}
      </div>
      <Button
        size="icon"
        variant="outline"
        className="absolute right-2 top-2"
        onClick={load}
        disabled={loading}
      >
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
      </Button>
    </div>
  )
}