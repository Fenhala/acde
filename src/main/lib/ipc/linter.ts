import { ipcMain, dialog } from 'electron'
import fs from 'node:fs/promises'
import { runLinter, reportToJson, reportToHtml, RULE_INDEX } from '@/lib/linter/runner'
import type { LintReport } from '@shared/types'

export function registerLinterIpc(): void {
    ipcMain.handle('linter:rules', () => RULE_INDEX)

    ipcMain.handle('linter:run', async (event, opts: Record<string, unknown>) => {
        const report = await runLinter({
            ...opts,
            onProgress: (info) => {
                event.sender.send('linter:progress', info)
            }
        })
        return report
    })

    ipcMain.handle('linter:exportJson', async (_e, report: LintReport) => {
        const { canceled, filePath } = await dialog.showSaveDialog({
            defaultPath: 'lint-report.json',
            filters: [{ name: 'JSON', extensions: ['json'] }]
        })
        if (canceled || !filePath) return { ok: false }
        await fs.writeFile(filePath, reportToJson(report), 'utf8')
        return { ok: true, path: filePath }
    })

    ipcMain.handle('linter:exportHtml', async (_e, report: LintReport) => {
        const { canceled, filePath } = await dialog.showSaveDialog({
            defaultPath: 'lint-report.html',
            filters: [{ name: 'HTML', extensions: ['html'] }]
        })
        if (canceled || !filePath) return { ok: false }
        await fs.writeFile(filePath, reportToHtml(report), 'utf8')
        return { ok: true, path: filePath }
    })

    ipcMain.handle('linter:exportCiJson', async (_e, report: LintReport) => {
        const { canceled, filePath } = await dialog.showSaveDialog({
            defaultPath: 'lint-report.json',
            filters: [{ name: 'JSON', extensions: ['json'] }]
        })
        if (canceled || !filePath) return { ok: false }
        const ci = {
            errors: report.summary.errors,
            warnings: report.summary.warnings,
            infos: report.summary.infos,
            issues: report.issues
        }
        await fs.writeFile(filePath, JSON.stringify(ci, null, 2), 'utf8')
        return { ok: true, path: filePath }
    })
}