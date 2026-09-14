import { Button } from '@/components/ui/button'
import type { FlagDef } from '@/components/FlagsSelector'

export interface FlagPreset {
  name: string
  field: string
  value: number
}

export const NPCFLAG_PRESETS: FlagPreset[] = [
  { name: 'Vendor', field: 'npcflag', value: 128 },
  { name: 'Gossip', field: 'npcflag', value: 1 },
  { name: 'Questgiver', field: 'npcflag', value: 2 },
  { name: 'Trainer', field: 'npcflag', value: 16 },
  { name: 'Class Trainer', field: 'npcflag', value: 32 },
  { name: 'Repair', field: 'npcflag', value: 4096 },
  { name: 'Flightmaster', field: 'npcflag', value: 8192 },
  { name: 'Spirit Healer', field: 'npcflag', value: 16384 },
  { name: 'Innkeeper', field: 'npcflag', value: 65536 },
  { name: 'Banker', field: 'npcflag', value: 131072 },
  { name: 'Battlemaster', field: 'npcflag', value: 1048576 },
  { name: 'Auctioneer', field: 'npcflag', value: 2097152 },
  { name: 'Stablemaster', field: 'npcflag', value: 4194304 },
  { name: 'Mailbox', field: 'npcflag', value: 67108864 }
]

interface Props {
  field: string
  current: number
  defs: FlagDef[]
  onChange: (v: number) => void
}

export function FlagPresets({ field, current, onChange }: Props): JSX.Element | null {
  if (field !== 'npcflag') return null
  return (
    <div className="mt-1 rounded-md border bg-muted/20 p-2">
      <div className="mb-1 text-[10px] uppercase text-muted-foreground">Пресеты</div>
      <div className="flex flex-wrap gap-1">
        {NPCFLAG_PRESETS.map((p) => {
          const active = (current & p.value) === p.value
          return (
            <Button
              key={p.name}
              size="sm"
              variant={active ? 'default' : 'outline'}
              className="h-6 px-1.5 text-[10px]"
              onClick={() => onChange(active ? current & ~p.value : current | p.value)}
            >
              {p.name}
            </Button>
          )
        })}
      </div>
    </div>
  )
}