import type { LintRule } from '@/lib/linter/types'

const MAX_EVENT = 66
const MAX_ACTION = 100
const MAX_TARGET = 30

export const smartRules: LintRule[] = [
    {
        id: 'SMART_EVENT_TYPE',
        severity: 'error',
        table: 'smart_scripts',
        description: 'event_type валиден',
        check: (r) => (r.event_type ?? -1) >= 0 && (r.event_type ?? -1) <= MAX_EVENT,
        message: (r) => `event_type=${r.event_type} вне 0..${MAX_EVENT}`,
        field: 'event_type',
        pkField: 'entryorguid'
    },
    {
        id: 'SMART_ACTION_TYPE',
        severity: 'error',
        table: 'smart_scripts',
        description: 'action_type валиден',
        check: (r) => (r.action_type ?? -1) >= 0 && (r.action_type ?? -1) <= MAX_ACTION,
        message: (r) => `action_type=${r.action_type} вне 0..${MAX_ACTION}`,
        field: 'action_type',
        pkField: 'entryorguid'
    },
    {
        id: 'SMART_TARGET_TYPE',
        severity: 'error',
        table: 'smart_scripts',
        description: 'target_type валиден',
        check: (r) => (r.target_type ?? -1) >= 0 && (r.target_type ?? -1) <= MAX_TARGET,
        message: (r) => `target_type=${r.target_type} вне 0..${MAX_TARGET}`,
        field: 'target_type',
        pkField: 'entryorguid'
    },
    {
        id: 'SMART_CHANCE_RANGE',
        severity: 'warning',
        table: 'smart_scripts',
        description: 'event_chance 0..100',
        check: (r) => (r.event_chance ?? 100) >= 0 && (r.event_chance ?? 100) <= 100,
        message: (r) => `event_chance=${r.event_chance} вне 0..100`,
        field: 'event_chance',
        pkField: 'entryorguid'
    }
]