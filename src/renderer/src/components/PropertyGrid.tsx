import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  FlagsSelector,
  NPCFLAG_DEFS,
  UNIT_FLAG_DEFS,
  MECHANIC_IMMUNE_DEFS,
  type FlagDef
} from '@/components/FlagsSelector'
import { FlagPresets } from '@/components/FlagPresets'

interface Props {
  row: Record<string, unknown>
  onChange: (row: Record<string, unknown>) => void
  columns?: number
  readOnlyKeys?: string[]
}

const FLAG_FIELDS: Record<string, FlagDef[]> = {
  npcflag: NPCFLAG_DEFS,
  unit_flags: UNIT_FLAG_DEFS,
  mechanic_immune_mask: MECHANIC_IMMUNE_DEFS
}

export function PropertyGrid({
  row,
  onChange,
  columns = 3,
  readOnlyKeys = []
}: Props): JSX.Element {
  const keys = Object.keys(row)
  const update = (k: string, v: unknown): void => onChange({ ...row, [k]: v })

  return (
    <div
      className="grid gap-2 p-3"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {keys.map((k) => (
        <div key={k} className={FLAG_FIELDS[k] ? 'col-span-2' : ''}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Label className="cursor-help">{k}</Label>
            </TooltipTrigger>
            <TooltipContent>{describeField(k)}</TooltipContent>
          </Tooltip>
          {FLAG_FIELDS[k] && FLAG_FIELDS[k].length > 0 ? (
            <>
              <FlagsSelector
                value={Number(row[k]) || 0}
                defs={FLAG_FIELDS[k]}
                onChange={(v) => update(k, v)}
                label={k}
              />
              <FlagPresets
                field={k}
                current={Number(row[k]) || 0}
                defs={FLAG_FIELDS[k]}
                onChange={(v) => update(k, v)}
              />
            </>
          ) : (
            <FieldValue
              key={`${k}-${row[k] === null ? 'n' : typeof row[k]}`}
              v={row[k]}
              onChange={(v) => update(k, v)}
              readOnly={readOnlyKeys.includes(k)}
            />
          )}
        </div>
      ))}
    </div>
  )
}

function FieldValue({
  v,
  onChange,
  readOnly
}: {
  v: unknown
  onChange: (v: unknown) => void
  readOnly?: boolean
}): JSX.Element {
  const [local, setLocal] = useState<string>(v == null ? '' : String(v))
  const isNum = typeof v === 'number'

  useEffect(() => {
    setLocal(v == null ? '' : String(v))
  }, [v])

  return (
    <Input
      type={isNum ? 'number' : 'text'}
      disabled={readOnly}
      value={local}
      onChange={(e) => {
        const raw = e.target.value
        setLocal(raw)
        if (isNum) onChange(raw === '' ? null : Number(raw))
        else onChange(raw)
      }}
      className="h-8 text-xs"
    />
  )
}

function describeField(name: string): string {
  const MAP: Record<string, string> = {
    entry: 'Уникальный идентификатор (Primary Key)',
    name: 'Название',
    subname: 'Подзаголовок',
    minlevel: 'Минимальный уровень',
    maxlevel: 'Максимальный уровень',
    faction: 'Фракция (Faction.dbc)',
    npcflag: 'Флаги NPC (битовая маска)',
    unit_flags: 'Флаги юнита',
    mechanic_immune_mask: 'Маска иммунитета к механикам',
    speed_walk: 'Скорость ходьбы (0.1..10)',
    speed_run: 'Скорость бега (0.1..10)',
    rank: 'Ранг: 0=Normal, 1=Elite, 2=RareElite, 3=Boss, 4=Rare',
    dmgschool: 'Школа урона (0=Physical)',
    BaseAttackTime: 'Базовая скорость атаки (мс)',
    unit_class: 'Класс: 1=Warrior, 2=Paladin, 4=Rogue, 8=Mage',
    AIName: 'Имя AI (SmartAI, AggressorAI и др.)',
    MovementType: 'Тип движения (0..2)',
    HealthModifier: 'Модификатор здоровья',
    ManaModifier: 'Модификатор маны',
    ArmorModifier: 'Модификатор брони',
    DamageModifier: 'Модификатор урона',
    ScriptName: 'Имя C++ скрипта (без пробелов)'
  }
  return MAP[name] ?? name
}