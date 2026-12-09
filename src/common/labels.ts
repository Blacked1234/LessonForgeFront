import type { LessonSummary } from '../api/types'

export const statusLabel: Record<LessonSummary['status'], string> = {
  DRAFT: 'Szkic',
  QUEUED: 'Przygotowuje się…',
  GENERATING: 'Przygotowuje się…',
  READY: 'Gotowa',
  FAILED: 'Nie udało się',
}

export const languageName: Record<string, string> = { EN: 'Angielski', DE: 'Niemiecki', FR: 'Francuski', ES: 'Hiszpański' }

export const planName: Record<string, string> = { FREE: 'Free', STANDARD: 'Standard', PRO: 'Pro' }

export const goalName: Record<string, string> = {
  GENERAL: 'ogólna komunikacja', EXAM: 'egzamin', WORK: 'praca', TRAVEL: 'podróże', SCHOOL: 'szkoła', CUSTOM: 'własny cel',
}
