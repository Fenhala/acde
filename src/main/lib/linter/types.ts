import type { LintIssue, Severity } from '@shared/types'

export interface RuleContext {
    db: LinterDb
    dbc: LinterDbc
    cache: LinterCache
}

export interface LinterDb {
    exists(table: string, where: Record<string, unknown>): Promise<boolean>
    count(table: string, where: Record<string, unknown>): Promise<number>
    query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>
    select<T = Record<string, unknown>>(
        table: string,
        where?: Record<string, unknown>,
        limit?: number
    ): Promise<T[]>
}

export interface LinterDbc {
    faction: { has(id: number): boolean; getName(id: number): string | undefined }
    item: { has(id: number): boolean; get(id: number): unknown }
    display: { has(id: number): boolean; get(id: number): unknown }
}

export interface LinterCache {
    item(entry: number): Promise<Record<string, unknown> | null>
    creature(entry: number): Promise<Record<string, unknown> | null>
}

export interface LintRule {
    id: string
    severity: Severity
    table: string
    description: string
    check: (row: Record<string, any>, ctx: RuleContext) => boolean | Promise<boolean>
    message: (row: Record<string, any>, ctx: RuleContext) => string | Promise<string>
    field?: string
    pkField?: string
}

export interface LintRunOptions {
    tables?: string[]
    severities?: Severity[]
    disabledRules?: string[]
    severityOverrides?: Record<string, Severity>
    ignore?: { rule: string; entry: string | number }[]
    onProgress?: (info: {
        table: string
        processed: number
        total: number
        issues: number
    }) => void
}

export type { LintIssue }