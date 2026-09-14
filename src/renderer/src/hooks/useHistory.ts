import { useCallback, useRef, useState } from 'react'

export interface HistoryState<T> {
    value: T
    canUndo: boolean
    canRedo: boolean
    set: (v: T) => void
    undo: () => void
    redo: () => void
    reset: (v: T) => void
    history: T[]
    index: number
}

export function useHistory<T>(initial: T, maxSize = 100): HistoryState<T> {
    const [history, setHistory] = useState<T[]>([initial])
    const [index, setIndex] = useState(0)
    const lastValue = useRef<T>(initial)
    lastValue.current = history[index]

    const set = useCallback(
        (v: T) => {
            setHistory((h) => {
                const trimmed = h.slice(0, index + 1)
                const next = [...trimmed, v]
                if (next.length > maxSize) next.shift()
                return next
            })
            setIndex((i) => Math.min(i + 1, maxSize - 1))
        },
        [index, maxSize]
    )

    const undo = useCallback(() => {
        setIndex((i) => Math.max(0, i - 1))
    }, [])

    const redo = useCallback(() => {
        setIndex((i) => Math.min(history.length - 1, i + 1))
    }, [history.length])

    const reset = useCallback((v: T) => {
        setHistory([v])
        setIndex(0)
    }, [])

    return {
        value: history[index],
        canUndo: index > 0,
        canRedo: index < history.length - 1,
        set,
        undo,
        redo,
        reset,
        history,
        index
    }
}