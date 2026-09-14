import { cn } from '@/utils/cn'
import { useAppStore } from '@/store/appStore'

interface Cat {
  title: string
  items: { table: string; label: string }[]
}

const CATEGORIES: Cat[] = [
  {
    title: 'Существа',
    items: [
      { table: 'creature_template', label: 'Creature Template' },
      { table: 'creature_equip_template', label: 'Equip Template' },
      { table: 'creature_template_addon', label: 'Template Addon' },
      { table: 'creature_template_spell', label: 'Template Spell' },
      { table: 'creature_template_resistance', label: 'Resistance' },
      { table: 'creature_template_movement', label: 'Movement' }
    ]
  },
  {
    title: 'Предметы',
    items: [
      { table: 'item_template', label: 'Item Template' },
      { table: 'item_loot_template', label: 'Item Loot' }
    ]
  },
  {
    title: 'Квесты',
    items: [
      { table: 'quest_template', label: 'Quest Template' },
      { table: 'quest_template_addon', label: 'Quest Addon' },
      { table: 'creature_queststarter', label: 'Quest Starters' },
      { table: 'creature_questender', label: 'Quest Enders' }
    ]
  },
  {
    title: 'Лут',
    items: [
      { table: 'creature_loot_template', label: 'Creature Loot' },
      { table: 'gameobject_loot_template', label: 'GameObject Loot' },
      { table: 'reference_loot_template', label: 'Reference Loot' },
      { table: 'disenchant_loot_template', label: 'Disenchant Loot' },
      { table: 'prospecting_loot_template', label: 'Prospecting Loot' },
      { table: 'milling_loot_template', label: 'Milling Loot' },
      { table: 'skinning_loot_template', label: 'Skinning Loot' },
      { table: 'pickpocketing_loot_template', label: 'Pickpocket Loot' },
      { table: 'fishing_loot_template', label: 'Fishing Loot' },
      { table: 'spell_loot_template', label: 'Spell Loot' },
      { table: 'mail_loot_template', label: 'Mail Loot' }
    ]
  },
  {
    title: 'NPC',
    items: [
      { table: 'npc_vendor', label: 'Vendor' },
      { table: 'npc_trainer', label: 'Trainer' },
      { table: 'trainer', label: 'Trainer (legacy)' },
      { table: 'trainer_spell', label: 'Trainer Spell' },
      { table: 'creature_default_trainer', label: 'Default Trainer' }
    ]
  },
  {
    title: 'GameObjects',
    items: [
      { table: 'gameobject_template', label: 'GO Template' },
      { table: 'gameobject', label: 'GO Spawns' }
    ]
  },
  {
    title: 'Скрипты',
    items: [
      { table: 'smart_scripts', label: 'SmartAI' },
      { table: 'conditions', label: 'Conditions' }
    ]
  },
  {
    title: 'Репутация / Профессии',
    items: [
      { table: 'creature_onkill_reputation', label: 'OnKill Reputation' },
      { table: 'reputation_reward_rate', label: 'Reward Rate' },
      { table: 'reputation_spillover_template', label: 'Spillover' },
      { table: 'skill_discovery_template', label: 'Skill Discovery' },
      { table: 'skill_extra_item_template', label: 'Skill Extra Item' },
      { table: 'skill_perfect_item_template', label: 'Skill Perfect Item' }
    ]
  },
  {
    title: 'Инструменты',
    items: [
      { table: '__linter', label: 'Content Linter' },
      { table: '__assets', label: 'Менеджер ассетов' },
      { table: '__batch', label: 'Массовый редактор SQL' },
      { table: '__mpqImport', label: 'Импорт из MPQ' }
    ]
  }
]

export function Sidebar(): JSX.Element {
  const { selectedTable, setSelectedTable } = useAppStore()
  return (
    <aside className="w-56 overflow-y-auto border-r bg-card">
      <div className="space-y-3 p-2">
        {CATEGORIES.map((cat) => (
          <div key={cat.title}>
            <div className="px-2 py-1 text-[10px] font-semibold uppercase text-muted-foreground">
              {cat.title}
            </div>
            <div className="space-y-0.5">
              {cat.items.map((it) => (
                <button
                  key={it.table}
                  onClick={() => setSelectedTable(it.table)}
                  className={cn(
                    'w-full rounded-md px-2 py-1 text-left text-xs hover:bg-accent',
                    selectedTable === it.table && 'bg-accent text-accent-foreground'
                  )}
                >
                  {it.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </aside>
  )
}