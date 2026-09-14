import { useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogTitle
} from '@/components/ui/dialog'

export interface FlagDef {
  bit: number
  label: string
}

interface Props {
  value: number
  defs: FlagDef[]
  onChange: (value: number) => void
  label?: string
}

export function FlagsSelector({ value, defs, onChange, label }: Props): JSX.Element {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(value)

  const toggle = (bit: number, on: boolean): void => {
    setDraft(on ? draft | (1 << bit) : draft & ~(1 << bit))
  }

  const active = defs.filter((d) => (value & (1 << d.bit)) !== 0)

  const apply = (): void => {
    onChange(draft)
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDraft(value)
          setOpen(true)
        }}
        className="flex h-8 w-full items-center overflow-hidden rounded-md border border-input bg-background px-2 text-left text-xs hover:bg-accent"
        title={active.map((a) => a.label).join(', ')}
      >
        <span className="truncate">
          {label ?? ''} {value}{' '}
          {active.length > 0 && `(${active.map((a) => a.label).join(' | ')})`}
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogTitle className="mb-2 text-sm font-semibold">
            {label ?? 'Флаги'} ({value})
          </DialogTitle>
          <div className="max-h-96 overflow-auto rounded-md border">
            {defs.map((d) => (
              <label
                key={d.bit}
                className="flex cursor-pointer items-center gap-2 border-b px-2 py-1 text-xs hover:bg-accent"
              >
                <Checkbox
                  checked={(draft & (1 << d.bit)) !== 0}
                  onCheckedChange={(v) => toggle(d.bit, !!v)}
                />
                <span className="w-8 font-mono text-muted-foreground">
                  1&lt;&lt;{d.bit}
                </span>
                <span>{d.label}</span>
              </label>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Input
              type="number"
              value={draft}
              onChange={(e) => setDraft(Number(e.target.value) || 0)}
              className="h-8 w-32"
            />
            <div className="flex-1" />
            <Button variant="outline" onClick={() => setDraft(0)}>
              Сброс
            </Button>
            <Button onClick={apply}>Применить</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export const NPCFLAG_DEFS: FlagDef[] = [
  { bit: 0, label: 'GOSSIP' },
  { bit: 1, label: 'QUESTGIVER' },
  { bit: 2, label: 'TRAINER' },
  { bit: 3, label: 'CLASS_TRAINER' },
  { bit: 4, label: 'REPAIR' },
  { bit: 5, label: 'FLIGHTMASTER' },
  { bit: 6, label: 'SPIRITHEALER' },
  { bit: 7, label: 'SPIRITGUIDE' },
  { bit: 8, label: 'INNKEEPER' },
  { bit: 9, label: 'BANKER' },
  { bit: 10, label: 'PETITIONER' },
  { bit: 11, label: 'TABARDDESIGNER' },
  { bit: 12, label: 'BATTLEMASTER' },
  { bit: 13, label: 'AUCTIONEER' },
  { bit: 14, label: 'STABLEMASTER' },
  { bit: 15, label: 'GUILD_BANKER' },
  { bit: 16, label: 'SPELLCLICK' },
  { bit: 17, label: 'PLAYER_VEHICLE' },
  { bit: 18, label: 'MAILBOX' },
  { bit: 19, label: 'ARTIFACT' },
  { bit: 20, label: 'STABLE' },
  { bit: 21, label: 'GUILD_TABARD' },
  { bit: 22, label: 'WORKORDER' },
  { bit: 23, label: 'VENDOR' }
]

export const UNIT_FLAG_DEFS: FlagDef[] = [
  { bit: 0, label: 'SERVER_CONTROLLED' },
  { bit: 1, label: 'NON_ATTACKABLE' },
  { bit: 2, label: 'REMOVE_CLIENT_CONTROL' },
  { bit: 3, label: 'PLAYER_CONTROLLED' },
  { bit: 4, label: 'RENAME' },
  { bit: 5, label: 'PREPARATION' },
  { bit: 6, label: 'UNINTERACTIBLE' },
  { bit: 7, label: 'NPC_MODE' },
  { bit: 8, label: 'IMMUNE_TO_PC' },
  { bit: 9, label: 'IMMUNE_TO_NPC' },
  { bit: 10, label: 'LOOTING' },
  { bit: 11, label: 'PET_IN_COMBAT' },
  { bit: 12, label: 'PVP' },
  { bit: 13, label: 'SILENCED' },
  { bit: 14, label: 'PACIFIED' },
  { bit: 15, label: 'STUNNED' },
  { bit: 16, label: 'IN_COMBAT' },
  { bit: 17, label: 'TAXI_FLIGHT' },
  { bit: 18, label: 'DISARMED' },
  { bit: 19, label: 'CONFUSED' },
  { bit: 20, label: 'FLEEING' },
  { bit: 21, label: 'PLAYER_CONTROLLED_2' },
  { bit: 22, label: 'NOT_SELECTABLE' },
  { bit: 23, label: 'SKINNABLE' },
  { bit: 24, label: 'MOUNT' },
  { bit: 25, label: 'PREVENT_EMOTES_FROM_CHAT_TEXT' },
  { bit: 26, label: 'SHEATHE' },
  { bit: 27, label: 'IMMUNE_TO_KNOCKBACK' }
]

export const MECHANIC_IMMUNE_DEFS: FlagDef[] = [
  { bit: 0, label: 'CHARM' },
  { bit: 1, label: 'DISORIENTED' },
  { bit: 2, label: 'DISARM' },
  { bit: 3, label: 'DISTRACT' },
  { bit: 4, label: 'FEAR' },
  { bit: 5, label: 'GRIP' },
  { bit: 6, label: 'ROOT' },
  { bit: 7, label: 'SLOW_ATTACK' },
  { bit: 8, label: 'SILENCE' },
  { bit: 9, label: 'SLEEP' },
  { bit: 10, label: 'SNARE' },
  { bit: 11, label: 'STUN' },
  { bit: 12, label: 'FREEZE' },
  { bit: 13, label: 'KNOCKOUT' },
  { bit: 14, label: 'BLEED' },
  { bit: 15, label: 'BANDAGE' },
  { bit: 16, label: 'POLYMORPH' },
  { bit: 17, label: 'BANISH' },
  { bit: 18, label: 'SHIELD' },
  { bit: 19, label: 'SHACKLE' },
  { bit: 20, label: 'MOUNTED' },
  { bit: 21, label: 'INFECTED' },
  { bit: 22, label: 'TURNED' },
  { bit: 23, label: 'HORRIFIED' },
  { bit: 24, label: 'INVULNERABLE' },
  { bit: 25, label: 'INTERRUPT' },
  { bit: 26, label: 'DAZED' },
  { bit: 27, label: 'DISCOVER' },
  { bit: 28, label: 'IMMUNE_SHIELD' }
]