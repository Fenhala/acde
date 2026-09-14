import { useEffect, useMemo, useRef, useState } from 'react'

export function useDirty<T extends Record<string, unknown>>(
    original: T | null,
    current: T | null
): {
    dirty: boolean
    diff: Partial<T>
    changes: { field: string; from: unknown; to: unknown }[]
} {
    const originalRef = useRef<T | null>(null)
    const [state, setState] = useState<{
        dirty: boolean
        diff: Partial<T>
        changes: { field: string; from: unknown; to: unknown }[]
    }>({ dirty: false, diff: {}, changes: [] })

    useEffect(() => {
        originalRef.current = original ? { ...original } : null
    }, [original])

    const key = useMemo(() => JSON.stringify(current), [current])

    useEffect(() => {
        const orig = originalRef.current
        if (!orig || !current) {
            setState({ dirty: false, diff: {}, changes: [] })
            return
        }
        const diff: Partial<T> = {}
        const changes: { field: string; from: unknown; to: unknown }[] = []
        const allKeys = new Set([...Object.keys(orig), ...Object.keys(current)])
        for (const k of allKeys) {
            const a = (orig as Record<string, unknown>)[k]
            const b = (current as Record<string, unknown>)[k]
            if (a !== b) {
                ; (diff as Record<string, unknown>)[k] = b
                changes.push({ field: k, from: a, to: b })
            }
        }
        setState({ dirty: changes.length > 0, diff, changes })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key])

    return state
}