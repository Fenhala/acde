import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type {
  DBConfig,
  Profile,
  QueryResult,
  ValidationIssue,
  EquipStats,
  SmartScriptRow,
  LintReport,
  RuleInfo,
  AssetScanReport,
  BatchSpec,
  BatchPreview,
  BatchExecuteResult,
  BatchLogEntry,
  PatchAnalysis,
  ConflictResolution,
  ImportResult
} from '@shared/types'

const acde = {
  /* ---- DB ---- */
  connect: (cfg: DBConfig) => ipcRenderer.invoke('db:connect', cfg),
  disconnect: () => ipcRenderer.invoke('db:disconnect'),
  status: (): Promise<{ connected: boolean; config: DBConfig | null }> =>
    ipcRenderer.invoke('db:status'),
  readonly: (): Promise<{ world: string; writeAllowed: boolean }> =>
    ipcRenderer.invoke('db:readonly'),
  select: (args: {
    table: string
    where?: Record<string, unknown>
    order?: string
    limit?: number
    offset?: number
  }): Promise<QueryResult> => ipcRenderer.invoke('db:select', args),
  query: (args: { sql: string; params?: unknown[] }): Promise<QueryResult> =>
    ipcRenderer.invoke('db:query', args),
  insert: (args: {
    table: string
    data: Record<string, unknown>
  }): Promise<QueryResult> => ipcRenderer.invoke('db:insert', args),
  update: (args: {
    table: string
    data: Record<string, unknown>
    where: Record<string, unknown>
  }): Promise<QueryResult> => ipcRenderer.invoke('db:update', args),
  delete: (args: {
    table: string
    where: Record<string, unknown>
  }): Promise<QueryResult> => ipcRenderer.invoke('db:delete', args),
  count: (args: {
    table: string
    where?: Record<string, unknown>
  }): Promise<number> => ipcRenderer.invoke('db:count', args),
  countWhere: (args: {
    table: string
    where: Record<string, unknown>
  }): Promise<number> => ipcRenderer.invoke('db:countWhere', args),
  search: (args: {
    table: string
    column: string
    query: string
    limit?: number
  }): Promise<QueryResult> => ipcRenderer.invoke('db:search', args),
  searchMulti: (args: {
    table: string
    columns: string[]
    query: string
    limit?: number
  }): Promise<QueryResult> => ipcRenderer.invoke('db:searchMulti', args),
  tables: (): Promise<string[]> => ipcRenderer.invoke('db:tables'),
  exists: (args: {
    table: string
    column: string
    value: unknown
  }): Promise<boolean> => ipcRenderer.invoke('db:exists', args),
  previewSql: (args: {
    action: 'insert' | 'update' | 'delete'
    table: string
    data?: Record<string, unknown>
    where?: Record<string, unknown>
  }): Promise<string> => ipcRenderer.invoke('sql:preview', args),
  validate: (args: {
    table: string
    row: Record<string, unknown>
  }): Promise<ValidationIssue[]> => ipcRenderer.invoke('validate', args),

  /* ---- Export / Import ---- */
  exportSql: (args: { table: string; where?: Record<string, unknown> }) =>
    ipcRenderer.invoke('export:sql', args),
  exportJson: (args: { table: string; where?: Record<string, unknown> }) =>
    ipcRenderer.invoke('export:json', args),
  exportCsv: (args: { table: string; where?: Record<string, unknown> }) =>
    ipcRenderer.invoke('export:csv', args),
  importSql: () => ipcRenderer.invoke('import:sql'),
  importJson: (args: { table: string }) => ipcRenderer.invoke('import:json', args),

  /* ---- Batch ---- */
  batchUpdate: (args: {
    table: string
    pk: string
    keys: (string | number)[]
    data: Record<string, unknown>
  }) => ipcRenderer.invoke('batch:update', args),
  batchDelete: (args: {
    table: string
    pk: string
    keys: (string | number)[]
  }) => ipcRenderer.invoke('batch:delete', args),
  batchClone: (args: {
    table: string
    pk: string
    key: string | number
    newKey: string | number
    related?: { table: string; fk: string; pk?: string }[]
  }) => ipcRenderer.invoke('batch:clone', args),
  batchExportSql: (args: {
    table: string
    pk: string
    keys: (string | number)[]
  }): Promise<{ sql: string }> => ipcRenderer.invoke('batch:exportSql', args),

  /* ---- Profiles ---- */
  profilesList: (): Promise<Profile[]> => ipcRenderer.invoke('profiles:list'),
  profilesAdd: (p: Omit<Profile, 'createdAt' | 'updatedAt'>): Promise<Profile> =>
    ipcRenderer.invoke('profiles:add', p),
  profilesUpdate: (args: {
    id: string
    patch: Partial<Profile>
  }): Promise<Profile | null> => ipcRenderer.invoke('profiles:update', args),
  profilesRemove: (id: string): Promise<boolean> =>
    ipcRenderer.invoke('profiles:remove', id),

  /* ---- SmartAI ---- */
  smartLoad: (args: {
    entryOrGuid: number
    sourceType?: number
  }): Promise<SmartScriptRow[]> => ipcRenderer.invoke('smart:load', args),
  smartSave: (args: {
    entryOrGuid: number
    sourceType?: number
    rows: SmartScriptRow[]
  }): Promise<{ ok: boolean; count: number }> => ipcRenderer.invoke('smart:save', args),

  /* ---- DBC ---- */
  dbcPickDir: (): Promise<{ ok: boolean; path?: string }> =>
    ipcRenderer.invoke('dbc:pickDir'),
  dbcLoad: (
    dir: string
  ): Promise<{
    ok: boolean
    counts: { Item: number; CreatureDisplayInfo: number; Faction: number }
  }> => ipcRenderer.invoke('dbc:load', dir),
  dbcLoadFromMpq: (): Promise<{
    ok: boolean
    counts?: { Item: number; CreatureDisplayInfo: number; Faction: number }
    error?: string
  }> => ipcRenderer.invoke('dbc:loadFromMpq'),
  dbcItem: (entry: number) => ipcRenderer.invoke('dbc:item', entry),
  dbcDisplay: (id: number) => ipcRenderer.invoke('dbc:display', id),
  dbcFaction: (id: number) => ipcRenderer.invoke('dbc:faction', id),
  dbcFactionName: (id: number): Promise<string | null> =>
    ipcRenderer.invoke('dbc:factionName', id),
  dbcStatus: (): Promise<{ item: number; display: number; faction: number }> =>
    ipcRenderer.invoke('dbc:status'),

  /* ---- Cache ---- */
  cacheItem: (entry: number) => ipcRenderer.invoke('cache:item', entry),
  cacheCreature: (entry: number) => ipcRenderer.invoke('cache:creature', entry),
  cacheStats: () => ipcRenderer.invoke('cache:stats'),
  cacheClear: () => ipcRenderer.invoke('cache:clear'),
  cacheInvalidateItem: (entry: number) => ipcRenderer.invoke('cache:invalidateItem', entry),
  cacheInvalidateCreature: (entry: number) =>
    ipcRenderer.invoke('cache:invalidateCreature', entry),

  /* ---- Item extras ---- */
  computeDps: (
    entry: number
  ): Promise<{ dps: number; avg: number; speed: number } | null> =>
    ipcRenderer.invoke('item:computeDps', entry),
  searchFuzzy: (args: { query: string; limit?: number }) =>
    ipcRenderer.invoke('item:searchFuzzy', args),

  /* ---- Drafts ---- */
  draftSave: (args: { key: string; data: unknown }) =>
    ipcRenderer.invoke('draft:save', args),
  draftLoad: (key: string) => ipcRenderer.invoke('draft:load', key),
  draftList: () => ipcRenderer.invoke('draft:list'),
  draftDelete: (key: string) => ipcRenderer.invoke('draft:delete', key),
  draftClear: () => ipcRenderer.invoke('draft:clear'),

  /* ---- Stats ---- */
  computeStats: (args: { creature: unknown; items: unknown[] }): Promise<EquipStats> =>
    ipcRenderer.invoke('stats:compute', args),

  /* ---- Bundle ---- */
  bundleBuild: (args: {
    table: string
    key: string | number
  }): Promise<{ sql: string }> => ipcRenderer.invoke('bundle:build', args),
  bundleSave: (args: {
    table: string
    key: string | number
  }): Promise<{ ok: boolean; path?: string }> => ipcRenderer.invoke('bundle:save', args),

  /* ---- MPQ ---- */
  mpqPickDir: () => ipcRenderer.invoke('mpq:pickDir'),
  mpqListLocales: (dataDir: string): Promise<string[]> =>
    ipcRenderer.invoke('mpq:listLocales', dataDir),
  mpqOpen: (args: {
    dataDir: string
    locale: string
  }): Promise<{ ok: boolean; archives?: number; locale?: string; error?: string }> =>
    ipcRenderer.invoke('mpq:open', args),
  mpqClose: () => ipcRenderer.invoke('mpq:close'),
  mpqStatus: (): Promise<{ open: boolean; locale: string; archives: string[] }> =>
    ipcRenderer.invoke('mpq:status'),
  mpqHas: (pathInMpq: string): Promise<boolean> =>
    ipcRenderer.invoke('mpq:has', pathInMpq),
  mpqExtract: (args: {
    pathInMpq: string
    outputPath: string
  }): Promise<{ ok: boolean; size?: number; error?: string }> =>
    ipcRenderer.invoke('mpq:extract', args),

  /* ---- MPQ Import ---- */
  mpqImportPick: () => ipcRenderer.invoke('mpqImport:pick'),
  mpqImportAnalyze: (
    fileOrDir: string
  ): Promise<{ ok: boolean; analysis?: PatchAnalysis; error?: string }> =>
    ipcRenderer.invoke('mpqImport:analyze', fileOrDir),
  mpqImportApply: (opts: {
    fileOrDir: string
    tables?: string[]
    entries?: Record<string, (string | number)[]>
    resolutions?: Record<string, ConflictResolution>
  }): Promise<ImportResult> => ipcRenderer.invoke('mpqImport:apply', opts),
  mpqImportImportLua: (args: {
    fileOrDir: string
    targetDir: string
  }): Promise<{ ok: boolean; count?: number; error?: string }> =>
    ipcRenderer.invoke('mpqImport:importLua', args),

  /* ---- Linter ---- */
  linterRules: (): Promise<RuleInfo[]> => ipcRenderer.invoke('linter:rules'),
  linterRun: (opts: Record<string, unknown>): Promise<LintReport> =>
    ipcRenderer.invoke('linter:run', opts),
  linterExportJson: (report: LintReport) =>
    ipcRenderer.invoke('linter:exportJson', report),
  linterExportHtml: (report: LintReport) =>
    ipcRenderer.invoke('linter:exportHtml', report),
  linterExportCiJson: (report: LintReport) =>
    ipcRenderer.invoke('linter:exportCiJson', report),
  onLinterProgress: (cb: (info: unknown) => void): (() => void) => {
    const h = (_: unknown, info: unknown): void => cb(info)
    ipcRenderer.on('linter:progress', h)
    return () => ipcRenderer.removeListener('linter:progress', h)
  },

  /* ---- Assets ---- */
  assetsScan: (): Promise<AssetScanReport> => ipcRenderer.invoke('assets:scan'),
  assetsExportCsv: (report: AssetScanReport) =>
    ipcRenderer.invoke('assets:exportCsv', report),
  assetsExportJson: (report: AssetScanReport) =>
    ipcRenderer.invoke('assets:exportJson', report),

  /* ---- BatchSafe ---- */
  batchSafePreview: (spec: BatchSpec): Promise<{ ok: boolean; preview?: BatchPreview; error?: string }> =>
    ipcRenderer.invoke('batchSafe:preview', spec),
  batchSafeExecute: (spec: BatchSpec): Promise<BatchExecuteResult> =>
    ipcRenderer.invoke('batchSafe:execute', spec),
  batchSafeRollback: (args: {
    logId: string
  }): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('batchSafe:rollback', args),
  batchSafeHistory: (): Promise<BatchLogEntry[]> =>
    ipcRenderer.invoke('batchSafe:history')
}

export type AcdeApi = typeof acde

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('acde', acde)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.acde = acde
}