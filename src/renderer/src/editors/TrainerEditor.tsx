import { useEffect, useState } from 'react'
import { Link2, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface Props {
  entry: number
}

interface TrainerSpell {
  TrainerId: number
  SpellId: number
  MoneyCost: number
  ReqSkillLine: number
  ReqSkillRank: number
  ReqLevel: number
}

export function TrainerEditor({ entry }: Props): JSX.Element {
  const [trainerId, setTrainerId] = useState<number | null>(null)
  const [rows, setRows] = useState<TrainerSpell[]>([])
  const [status, setStatus] = useState('')

  const load = async (): Promise<void> => {
    const link = await window.acde.select({
      table: 'creature_default_trainer',
      where: { CreatureId: entry },
      limit: 1
    })
    if (!link.rows.length) {
      setTrainerId(null)
      setRows([])
      setStatus('Нет привязки creature_default_trainer')
      return
    }
    const tid = Number((link.rows[0] as { TrainerId: number }).TrainerId)
    setTrainerId(tid)
    setStatus(`TrainerId=${tid}`)
    const spells = await window.acde.select({
      table: 'trainer_spell',
      where: { TrainerId: tid },
      order: 'SpellId'
    })
    setRows(spells.rows as TrainerSpell[])
  }

  useEffect(() => {
    if (entry) void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry])

  const bindTrainer = async (): Promise<void> => {
    const val = prompt('TrainerId:', '1')
    if (!val) return
    const tid = Number(val)
    try {
      const exists = await window.acde.select({
        table: 'creature_default_trainer',
        where: { CreatureId: entry },
        limit: 1
      })
      if (exists.rows.length) {
        await window.acde.update({
          table: 'creature_default_trainer',
          data: { TrainerId: tid },
          where: { CreatureId: entry }
        })
      } else {
        await window.acde.insert({
          table: 'creature_default_trainer',
          data: { CreatureId: entry, TrainerId: tid }
        })
      }
      await load()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const unbind = async (): Promise<void> => {
    if (!confirm('Отвязать тренера от NPC?')) return
    try {
      await window.acde.delete({
        table: 'creature_default_trainer',
        where: { CreatureId: entry }
      })
      await load()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const addRow = (): void => {
    if (!trainerId) return
    setRows([
      ...rows,
      {
        TrainerId: trainerId,
        SpellId: 0,
        MoneyCost: 0,
        ReqSkillLine: 0,
        ReqSkillRank: 0,
        ReqLevel: 0
      }
    ])
  }

  const update = (i: number, patch: Partial<TrainerSpell>): void => {
    const s = rows.slice()
    s[i] = { ...s[i], ...patch }
    setRows(s)
  }

  const remove = async (i: number): Promise<void> => {
    const r = rows[i]
    if (!confirm(`Удалить заклинание ${r.SpellId}?`)) return
    try {
      await window.acde.delete({
        table: 'trainer_spell',
        where: { TrainerId: r.TrainerId, SpellId: r.SpellId }
      })
      setRows(rows.filter((_, k) => k !== i))
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  const saveAll = async (): Promise<void> => {
    if (!trainerId) return
    try {
      await window.acde.delete({ table: 'trainer_spell', where: { TrainerId: trainerId } })
      for (const r of rows) await window.acde.insert({ table: 'trainer_spell', data: r })
      alert('Сохранено')
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b p-2">
        <div className="text-xs text-muted-foreground">{status}</div>
        <div className="flex-1" />
        <Button size="sm" variant="outline" onClick={bindTrainer}>
          <Link2 className="h-3.5 w-3.5" /> Привязать
        </Button>
        {trainerId != null && (
          <Button size="sm" variant="outline" onClick={unbind}>
            Отвязать
          </Button>
        )}
        <Button size="sm" onClick={addRow} disabled={!trainerId}>
          <Plus className="h-3.5 w-3.5" /> Заклинание
        </Button>
        <Button size="sm" onClick={saveAll} disabled={!trainerId}>
          Сохранить
        </Button>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-muted">
            <tr>
              <th className="px-2 py-1 text-right">SpellId</th>
              <th className="px-2 py-1 text-right">MoneyCost</th>
              <th className="px-2 py-1 text-right">ReqSkillLine</th>
              <th className="px-2 py-1 text-right">ReqSkillRank</th>
              <th className="px-2 py-1 text-right">ReqLevel</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t">
                <td className="px-2 py-0.5">
                  <Input
                    type="number"
                    value={r.SpellId}
                    onChange={(e) => update(i, { SpellId: +e.target.value })}
                    className="ml-auto h-7 w-24 text-xs"
                  />
                </td>
                <td className="px-2 py-0.5">
                  <Input
                    type="number"
                    value={r.MoneyCost}
                    onChange={(e) => update(i, { MoneyCost: +e.target.value })}
                    className="ml-auto h-7 w-24 text-xs"
                  />
                </td>
                <td className="px-2 py-0.5">
                  <Input
                    type="number"
                    value={r.ReqSkillLine}
                    onChange={(e) => update(i, { ReqSkillLine: +e.target.value })}
                    className="ml-auto h-7 w-24 text-xs"
                  />
                </td>
                <td className="px-2 py-0.5">
                  <Input
                    type="number"
                    value={r.ReqSkillRank}
                    onChange={(e) => update(i, { ReqSkillRank: +e.target.value })}
                    className="ml-auto h-7 w-24 text-xs"
                  />
                </td>
                <td className="px-2 py-0.5">
                  <Input
                    type="number"
                    value={r.ReqLevel}
                    onChange={(e) => update(i, { ReqLevel: +e.target.value })}
                    className="ml-auto h-7 w-20 text-xs"
                  />
                </td>
                <td className="px-2 py-0.5">
                  <Button size="icon" variant="ghost" onClick={() => void remove(i)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}