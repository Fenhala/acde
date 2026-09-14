import fs from 'node:fs/promises'
import path from 'node:path'
import { db } from '@/lib/db/manager'
import { itemDbc } from '@/lib/dbc/items'
import { displayInfoDbc } from '@/lib/dbc/displayInfo'
import { factionDbc } from '@/lib/dbc/faction'
import { runLinter, reportToJson, reportToHtml } from '@/lib/linter/runner'
import type { DBConfig, LintReport, Severity } from '@shared/types'

interface CliConfig {
    connection: DBConfig
    rules?: Record<string, Severity>
    ignore?: { rule: string; entry: string | number }[]
    dbc?: { dir?: string }
}

interface CliArgs {
    config?: string
    format: 'json' | 'html' | 'text'
    output?: string
    failOn: 'error' | 'warning' | 'never'
    tables?: string[]
    disable?: string[]
}

export async function runLinterCli(argv: string[]): Promise<number> {
    const args = parseArgs(argv)
    if (!args.config) {
        console.error('Не указан --config')
        return 3
    }

    let cfg: CliConfig
    try {
        const raw = await fs.readFile(args.config, 'utf8')
        cfg = JSON.parse(raw)
    } catch (e) {
        console.error('Ошибка чтения конфига:', e)
        return 3
    }

    try {
        await db.connect(cfg.connection)
    } catch (e) {
        console.error('Ошибка подключения к БД:', e)
        return 3
    }

    if (cfg.dbc?.dir) {
        await itemDbc.load(cfg.dbc.dir).catch(() => 0)
        await displayInfoDbc.load(cfg.dbc.dir).catch(() => 0)
        await factionDbc.load(cfg.dbc.dir).catch(() => 0)
    }

    const report = await runLinter({
        tables: args.tables,
        disabledRules: args.disable,
        severityOverrides: cfg.rules,
        ignore: cfg.ignore,
        onProgress: (info) => {
            process.stderr.write(
                `\r[${info.table}] ${info.processed}/${info.total} — issues: ${info.issues}    `
            )
        }
    })
    process.stderr.write('\n')

    const rendered =
        args.format === 'json'
            ? reportToJson(report)
            : args.format === 'html'
                ? reportToHtml(report)
                : renderText(report)

    if (args.output) {
        await fs.mkdir(path.dirname(args.output), { recursive: true }).catch(() => undefined)
        await fs.writeFile(args.output, rendered, 'utf8')
        console.log(`Отчёт записан в ${args.output}`)
    } else {
        console.log(rendered)
    }

    await db.disconnect()

    if (args.failOn === 'never') return 0
    if (report.summary.errors > 0) return 2
    if (args.failOn === 'warning' && report.summary.warnings > 0) return 1
    return 0
}

function renderText(report: LintReport): string {
    const lines: string[] = []
    lines.push('ACDE Content Linter')
    lines.push(`Duration: ${report.durationMs} ms, Rows: ${report.scannedRows}`)
    lines.push(
        `Errors: ${report.summary.errors}, Warnings: ${report.summary.warnings}, Info: ${report.summary.infos}`
    )
    lines.push('')
    for (const i of report.issues) {
        lines.push(
            `[${i.severity.toUpperCase()}] ${i.ruleId} ${i.table}#${i.entry} ${i.field ? `(${i.field}) ` : ''
            }${i.message}`
        )
    }
    return lines.join('\n')
}

function parseArgs(argv: string[]): CliArgs {
    const out: CliArgs = { format: 'text', failOn: 'error' }
    for (const a of argv) {
        if (a.startsWith('--config=')) out.config = a.slice(9)
        else if (a.startsWith('--format=')) out.format = a.slice(9) as CliArgs['format']
        else if (a.startsWith('--output=')) out.output = a.slice(9)
        else if (a.startsWith('--fail-on=')) out.failOn = a.slice(10) as CliArgs['failOn']
        else if (a.startsWith('--tables=')) out.tables = a.slice(9).split(',')
        else if (a.startsWith('--disable=')) out.disable = a.slice(10).split(',')
    }
    return out
}