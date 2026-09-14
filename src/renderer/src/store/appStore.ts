import { create } from 'zustand'
import type { DBConfig, ValidationIssue } from '@shared/types'

export type Theme = 'light' | 'dark'

interface AppState {
    connected: boolean
    config: DBConfig | null
    writeAllowed: boolean
    theme: Theme
    selectedTable: string
    selectedRow: Record<string, unknown> | null
    sqlPreview: string
    issues: ValidationIssue[]
    setConnected: (c: boolean, cfg?: DBConfig | null) => void
    setWriteAllowed: (v: boolean) => void
    setTheme: (t: Theme) => void
    setSelectedTable: (t: string) => void
    setSelectedRow: (r: Record<string, unknown> | null) => void
    setSqlPreview: (s: string) => void
    setIssues: (i: ValidationIssue[]) => void
}

export const useAppStore = create<AppState>((set) => ({
    connected: false,
    config: null,
    writeAllowed: true,
    theme: 'dark',
    selectedTable: 'creature_template',
    selectedRow: null,
    sqlPreview: '',
    issues: [],
    setConnected: (c, cfg = null) => set({ connected: c, config: cfg }),
    setWriteAllowed: (v) => set({ writeAllowed: v }),
    setTheme: (t) => set({ theme: t }),
    setSelectedTable: (t) =>
        set({ selectedTable: t, selectedRow: null, sqlPreview: '', issues: [] }),
    setSelectedRow: (r) => set({ selectedRow: r }),
    setSqlPreview: (s) => set({ sqlPreview: s }),
    setIssues: (i) => set({ issues: i })
}))