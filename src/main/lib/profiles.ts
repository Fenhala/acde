import { app } from 'electron'
import path from 'node:path'
import fs from 'node:fs/promises'
import type { DBConfig } from '@shared/types'

export interface Profile {
    id: string
    name: string
    config: DBConfig
    createdAt: number
    updatedAt: number
}

const PROFILES_FILE = (): string => path.join(app.getPath('userData'), 'profiles.json')

class ProfileStore {
    private cache: Profile[] | null = null

    async load(): Promise<Profile[]> {
        if (this.cache) return this.cache
        try {
            const raw = await fs.readFile(PROFILES_FILE(), 'utf8')
            this.cache = JSON.parse(raw)
        } catch {
            this.cache = []
        }
        return this.cache!
    }

    async save(profiles: Profile[]): Promise<void> {
        this.cache = profiles
        await fs.mkdir(path.dirname(PROFILES_FILE()), { recursive: true })
        await fs.writeFile(PROFILES_FILE(), JSON.stringify(profiles, null, 2), 'utf8')
    }

    async add(profile: Omit<Profile, 'createdAt' | 'updatedAt'>): Promise<Profile> {
        const list = await this.load()
        const now = Date.now()
        const p: Profile = { ...profile, createdAt: now, updatedAt: now }
        list.push(p)
        await this.save(list)
        return p
    }

    async update(id: string, patch: Partial<Profile>): Promise<Profile | null> {
        const list = await this.load()
        const idx = list.findIndex((p) => p.id === id)
        if (idx < 0) return null
        list[idx] = { ...list[idx], ...patch, updatedAt: Date.now() }
        await this.save(list)
        return list[idx]
    }

    async remove(id: string): Promise<boolean> {
        const list = await this.load()
        const next = list.filter((p) => p.id !== id)
        if (next.length === list.length) return false
        await this.save(next)
        return true
    }
}

export const profiles = new ProfileStore()