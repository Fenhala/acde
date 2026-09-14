export interface DBConfig {
  host: string
  port: number
  user: string
  password: string
  database: string
  name?: string
}

export interface Profile {
  id: string
  name: string
  config: DBConfig
  createdAt: number
  updatedAt: number
}

export interface QueryResult {
  rows: unknown[]
  fields: string[]
  affectedRows?: number
  insertId?: number
}

export type Severity = 'error' | 'warning' | 'info'

export interface ValidationIssue {
  severity: Severity
  field: string
  message: string
}

export interface EquipStats {
  armor: number
  damageMin: number
  damageMax: number
  attackPower: number
  health: number
  mana: number
}

export interface SmartScriptRow {
  entryorguid: number
  source_type: number
  id: number
  link: number
  event_type: number
  event_phase_mask: number
  event_chance: number
  event_flags: number
  event_param1: number
  event_param2: number
  event_param3: number
  event_param4: number
  event_param5: number
  action_type: number
  action_param1: number
  action_param2: number
  action_param3: number
  action_param4: number
  action_param5: number
  action_param6: number
  target_type: number
  target_param1: number
  target_param2: number
  target_param3: number
  target_param4: number
  target_x: number
  target_y: number
  target_z: number
  target_o: number
  comment: string
}

export interface ListFilter {
  field: string
  op: '=' | '>' | '<' | '>=' | '<=' | '!=' | 'LIKE'
  value: string | number
}

/* ------- Linter ------- */

export interface LintIssue {
  ruleId: string
  severity: Severity
  table: string
  entry: string | number
  message: string
  field?: string
}

export interface LintReport {
  startedAt: number
  finishedAt: number
  durationMs: number
  scannedTables: string[]
  scannedRows: number
  issues: LintIssue[]
  summary: { errors: number; warnings: number; infos: number }
  dbcAvailable: { faction: boolean; item: boolean; display: boolean }
}

export interface RuleInfo {
  id: string
  severity: Severity
  table: string
  description: string
}

/* ------- Assets ------- */

export interface AssetUsage {
  table: string
  entry: number
  field: string
  displayId: number
}

export interface AssetScanReport {
  scannedAt: number
  models: {
    creature: AssetUsage[]
    item: AssetUsage[]
    gameobject: AssetUsage[]
  }
  dbcSizes: { creatureDisplay: number }
  broken: { table: string; entry: number; displayId: number; reason: string }[]
  unused: { displayId: number; name: string }[]
  duplicates: { displayId: number; tables: string[]; entries: number[] }[]
}

/* ------- BatchSql ------- */

export type BatchOp = 'update' | 'insert' | 'delete' | 'replace' | 'arithmetic'

export interface BatchCondition {
  field: string
  op: '=' | '!=' | '>' | '<' | '>=' | '<=' | 'LIKE' | 'IN'
  value: string | number | (string | number)[]
}

export interface BatchSpec {
  table: string
  op: BatchOp
  where: BatchCondition[]
  set?: { field: string; value: string | number }
  arithmetic?: { field: string; op: '+' | '-' | '*' | '/'; value: number }
  replace?: { field: string; find: string; replaceWith: string }
  insertTemplate?: Record<string, unknown>
  insertCount?: number
}

export interface BatchPreview {
  sql: string
  affected: number
  sample: { key: string | number; before: Record<string, unknown>; after: Record<string, unknown> }[]
  warnings: string[]
}

export interface BatchLogEntry {
  id: string
  timestamp: number
  spec: BatchSpec
  affected: number
  backupTable: string
  sql: string
  status: 'applied' | 'rolled_back' | 'failed'
  error?: string
}

export interface BatchExecuteResult {
  ok: boolean
  affected: number
  backupTable: string
  logId: string
  error?: string
}

/* ------- MPQ Import ------- */

export interface PatchAnalysis {
  archives: string[]
  dbcFiles: string[]
  sqlFiles: string[]
  luaFiles: string[]
  modelFiles: string[]
  sqlPreview: Record<
    string,
    {
      newRows: number
      updateRows: number
      deleteRows: number
      conflicts: { key: string | number; field: string; current: unknown; incoming: unknown }[]
    }
  >
}

export type ConflictResolution = 'keep_current' | 'take_patch' | 'skip'

export interface ImportResult {
  ok: boolean
  inserted: number
  updated: number
  deleted: number
  skipped: number
  errors: string[]
}