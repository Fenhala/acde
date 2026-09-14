const BASE_ORDER = [
    'common.MPQ',
    'common-2.MPQ',
    'expansion.MPQ',
    'lichking.MPQ',
    'patch.MPQ',
    'patch-2.MPQ',
    'patch-3.MPQ',
    'patch-4.MPQ'
]

const LOCALE_ORDER = (locale: string): string[] => [
    `base-${locale}.MPQ`,
    `backup-${locale}.MPQ`,
    `locale-${locale}.MPQ`,
    `speech-${locale}.MPQ`,
    `expansion-locale-${locale}.MPQ`,
    `expansion-speech-${locale}.MPQ`,
    `lichking-locale-${locale}.MPQ`,
    `lichking-speech-${locale}.MPQ`,
    `patch-${locale}.MPQ`,
    `patch-${locale}-2.MPQ`,
    `patch-${locale}-3.MPQ`,
    `patch-${locale}-4.MPQ`
]

/**
 * Возвращает абсолютные пути ко всем MPQ в порядке возрастания приоритета.
 */
export async function buildPriorityList(
    dataDir: string,
    locale: string,
    listDir: (dir: string) => Promise<string[]>
): Promise<string[]> {
    const path = await import('node:path')
    const fs = await import('node:fs/promises')

    const baseFiles = await listDir(dataDir).catch(() => [])
    const localeDir = path.join(dataDir, locale)
    const localeFiles = await listDir(localeDir).catch(() => [])

    const lowerToActualBase = new Map(baseFiles.map((f) => [f.toLowerCase(), f]))
    const lowerToActualLocale = new Map(localeFiles.map((f) => [f.toLowerCase(), f]))

    const result: string[] = []

    for (const name of BASE_ORDER) {
        const actual = lowerToActualBase.get(name.toLowerCase())
        if (!actual) continue
        const full = path.join(dataDir, actual)
        const stat = await fs.stat(full).catch(() => null)
        if (stat?.isFile()) result.push(full)
    }

    for (const name of LOCALE_ORDER(locale)) {
        const actual = lowerToActualLocale.get(name.toLowerCase())
        if (!actual) continue
        const full = path.join(localeDir, actual)
        const stat = await fs.stat(full).catch(() => null)
        if (stat?.isFile()) result.push(full)
    }

    return result
}