import { db } from '@/lib/db/manager'
import { factionDbc } from '@/lib/dbc/faction'
import { itemDbc } from '@/lib/dbc/items'
import { displayInfoDbc } from '@/lib/dbc/displayInfo'
import { ALL_RULES, resolveTable, pkOf } from '@/lib/linter/rules'
import { makeContext } from '@/lib/linter/context'
import type { LintRule, LintRunOptions } from '@/lib/linter/types'
import type { LintIssue, LintReport, RuleInfo } from '@shared/types'

export async function runLinter(opts: LintRunOptions = {}): Promise<LintReport> {
    const startedAt = Date.now()
    const issues: LintIssue[] = []

    const disabled = new Set(opts.disabledRules ?? [])
    const ignoreSet = new Set((opts.ignore ?? []).map((i) => `${i.rule}:${i.entry}`))
    const severityFilter =
        opts.severities && opts.severities.length
            ? new Set(opts.severities)
            : new Set(['error', 'warning', 'info'])
    const tableFilter =
        opts.tables && opts.tables.length ? new Set(opts.tables) : null

    const byTable = new Map<string, LintRule[]>()
    for (const rule of ALL_RULES) {
        if (disabled.has(rule.id)) continue
        const sev = opts.severityOverrides?.[rule.id] ?? rule.severity
        if (!severityFilter.has(sev)) continue
        for (const table of resolveTable(rule)) {
            if (tableFilter && !tableFilter.has(table)) continue
            if (!byTable.has(table)) byTable.set(table, [])
            byTable.get(table)!.push({ ...rule, severity: sev })
        }
    }

    let totalRows = 0
    const ctx = makeContext()

    for (const [table, rules] of byTable) {
        let rows: Record<string, any>[] = []
        try {
            const res = await db.select(table, {})
            rows = res.rows as Record<string, any>[]
        } catch {
            continue
        }
        totalRows += rows.length
        let processed = 0
        for (const row of rows) {
            processed++
            for (const rule of rules) {
                const pk = pkOf(table, rule.pkField)
                const entry = row[pk] ?? 0
                if (ignoreSet.has(`${rule.id}:${entry}`)) continue
                try {
                    const ok = await rule.check(row, ctx)
                    if (!ok) {
                        issues.push({
                            ruleId: rule.id,
                            severity: rule.severity,
                            table,
                            entry,
                            message: await rule.message(row, ctx),
                            field: rule.field
                        })
                    }
                } catch {
                    /* skip */
                }
            }
            if (opts.onProgress && processed % 100 === 0) {
                opts.onProgress({ table, processed, total: rows.length, issues: issues.length })
            }
        }
        if (opts.onProgress) {
            opts.onProgress({ table, processed, total: rows.length, issues: issues.length })
        }
    }

    const finishedAt = Date.now()
    return {
        startedAt,
        finishedAt,
        durationMs: finishedAt - startedAt,
        scannedTables: Array.from(byTable.keys()),
        scannedRows: totalRows,
        issues,
        summary: {
            errors: issues.filter((i) => i.severity === 'error').length,
            warnings: issues.filter((i) => i.severity === 'warning').length,
            infos: issues.filter((i) => i.severity === 'info').length
        },
        dbcAvailable: {
            faction: factionDbc.size() > 0,
            item: itemDbc.size() > 0,
            display: displayInfoDbc.size() > 0
        }
    }
}

export function reportToJson(report: LintReport): string {
    return JSON.stringify(report, null, 2)
}

export function reportToHtml(report: LintReport): string {
    const rows = report.issues
        .map(
            (i) => `
    <tr class="sev-${i.severity}">
      <td>${escapeHtml(i.severity)}</td>
      <td>${escapeHtml(i.ruleId)}</td>
      <td>${escapeHtml(i.table)}</td>
      <td>${escapeHtml(String(i.entry))}</td>
      <td>${escapeHtml(i.field ?? '')}</td>
      <td>${escapeHtml(i.message)}</td>
    </tr>`
        )
        .join('')
    return `<!doctype html>
<html><head><meta charset="utf-8"><title>ACDE Lint Report</title>
<style>
body{font-family:system-ui,sans-serif;margin:20px;background:#0e141b;color:#eaeef4}
h1{margin:0 0 8px 0}
.summary{display:flex;gap:16px;margin:12px 0}
.summary div{padding:8px 16px;border-radius:6px;background:#1c242e}
.error{color:#ff6b6b}
.warning{color:#f0c000}
.info{color:#5ec5ff}
table{border-collapse:collapse;width:100%;font-size:13px}
th,td{border:1px solid #2a3441;padding:6px 10px;text-align:left;vertical-align:top}
th{background:#1c242e}
tr.sev-error{background:rgba(255,107,107,0.08)}
tr.sev-warning{background:rgba(240,192,0,0.05)}
</style></head>
<body>
<h1>ACDE Content Linter</h1>
<div>Дата: ${new Date(report.startedAt).toLocaleString()}, длительность: ${report.durationMs} мс, строк: ${report.scannedRows}</div>
<div class="summary">
  <div class="error">Errors: ${report.summary.errors}</div>
  <div class="warning">Warnings: ${report.summary.warnings}</div>
  <div class="info">Info: ${report.summary.infos}</div>
</div>
<table>
<thead><tr><th>Severity</th><th>Rule</th><th>Table</th><th>Entry</th><th>Field</th><th>Message</th></tr></thead>
<tbody>${rows}</tbody>
</table>
</body></html>`
}

function escapeHtml(s: string): string {
    return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
}

export const RULE_INDEX: RuleInfo[] = ALL_RULES.map((r) => ({
    id: r.id,
    severity: r.severity,
    table: r.table,
    description: r.description
}))