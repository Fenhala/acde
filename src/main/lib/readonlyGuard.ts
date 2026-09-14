/**
 * Запрещает мутации в auth и characters БД.
 * Разрешена запись только в БД, помеченную как world (текущее подключение).
 */
export class ReadonlyGuard {
    private readonly WRITE_FORBIDDEN = new Set(['auth', 'characters'])
    private worldDb = ''

    setWorldDatabase(name: string): void {
        this.worldDb = name.toLowerCase()
    }

    getWorldDatabase(): string {
        return this.worldDb
    }

    isWriteAllowed(database: string): boolean {
        const db = database.toLowerCase()
        if (this.WRITE_FORBIDDEN.has(db)) return false
        return db === this.worldDb
    }

    assert(database: string): void {
        if (!this.isWriteAllowed(database)) {
            throw new Error(
                `Запись в БД "${database}" запрещена. Разрешена только world-БД (${this.worldDb || 'не подключена'
                }).`
            )
        }
    }
}

export const readonlyGuard = new ReadonlyGuard()