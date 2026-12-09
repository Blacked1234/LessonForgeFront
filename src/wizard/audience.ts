import type { Audience } from '../api/types'

export function audienceText(a: Audience): string {
  const age = a.ageGroup === 'ADULTS' ? 'dorośli' : a.ageGroup === 'TEENS' ? 'młodzież' : a.ageGroup === 'CHILDREN' ? 'dzieci' : null
  const size = a.oneToOne ? '1:1' : a.groupSize ? `${a.groupSize} os.` : null
  const mode = a.mode === 'ONLINE' ? 'online' : a.mode === 'IN_PERSON' ? 'stacjonarnie' : null
  return [age, size, mode].filter(Boolean).join(', ') || 'bez szczegółów'
}
