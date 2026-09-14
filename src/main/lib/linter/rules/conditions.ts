import type { LintRule } from '@/lib/linter/types'

const VALID_SOURCE_MIN = 0
const VALID_SOURCE_MAX = 30
const VALID_COND_MIN = 1
const VALID_COND_MAX = 45

export const conditionRules: LintRule[] = [
    {
        id: 'COND_SOURCE_TYPE',
        severity: 'error',
        table: 'conditions',
        description: 'SourceTypeOrReferenceId валиден',
        check: (r) => {
            const v = r.SourceTypeOrReferenceId ?? -1
            return v >= VALID_SOURCE_MIN && v <= VALID_SOURCE_MAX
        },
        message: (r) =>
            `SourceTypeOrReferenceId=${r.SourceTypeOrReferenceId} вне ${VALID_SOURCE_MIN}..${VALID_SOURCE_MAX}`,
        field: 'SourceTypeOrReferenceId',
        pkField: 'SourceEntry'
    },
    {
        id: 'COND_CONDITION_TYPE',
        severity: 'error',
        table: 'conditions',
        description: 'ConditionTypeOrReference валиден',
        check: (r) => {
            const v = r.ConditionTypeOrReference ?? -1
            return v >= VALID_COND_MIN && v <= VALID_COND_MAX
        },
        message: (r) =>
            `ConditionTypeOrReference=${r.ConditionTypeOrReference} вне ${VALID_COND_MIN}..${VALID_COND_MAX}`,
        field: 'ConditionTypeOrReference',
        pkField: 'SourceEntry'
    },
    {
        id: 'COND_NEGATIVE',
        severity: 'warning',
        table: 'conditions',
        description: 'NegativeCondition 0/1',
        check: (r) => [0, 1].includes(r.NegativeCondition ?? 0),
        message: (r) => `NegativeCondition=${r.NegativeCondition} не 0/1`,
        field: 'NegativeCondition',
        pkField: 'SourceEntry'
    }
]