import { useEffect, useRef } from 'react'

export function useAutosave<T>(
    key: string | null,
    value: T,
    enabled: boolean,
    delayMs = 1500
): void {
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const lastSaved = useRef<string>('')

    useEffect(() => {
        if (!enabled || !key || !window.acde) return
        const serialized = JSON.stringify(value)
        if (serialized === lastSaved.current) return
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(async () => {
            try {
                await window.acde.draftSave({ key, data: value })
                lastSaved.current = serialized
            } catch {
                /* silent */
            }
        }, delayMs)
        return () => {
            if (timer.current) clearTimeout(timer.current)
        }
    }, [key, value, enabled, delayMs])
}

export async function loadDraft<T>(key: string): Promise<T | null> {
    if (!window.acde) return null
    const d = await window.acde.draftLoad(key)
    return d ? (d.data as T) : null
}

export async function clearDraft(key: string): Promise<void> {
    if (!window.acde) return
    await window.acde.draftDelete(key)
}