interface CacheEntry<T> {
    value: T
    expires: number
}

export class TtlCache<T> {
    private map = new Map<unknown, CacheEntry<T>>()

    constructor(private ttlMs: number = 5 * 60 * 1000) { }

    get(key: unknown): T | undefined {
        const e = this.map.get(key)
        if (!e) return undefined
        if (e.expires < Date.now()) {
            this.map.delete(key)
            return undefined
        }
        return e.value
    }

    set(key: unknown, value: T): void {
        this.map.set(key, { value, expires: Date.now() + this.ttlMs })
    }

    delete(key: unknown): void {
        this.map.delete(key)
    }

    clear(): void {
        this.map.clear()
    }

    size(): number {
        return this.map.size
    }
}