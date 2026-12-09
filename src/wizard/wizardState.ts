import type { Audience, CreateLessonRequest, LearnerGoal } from '../api/types'

export type MaterialPick = { materialId: string; pageFrom?: number; pageTo?: number }

export type WizardDetails = {
  language?: CreateLessonRequest['language']
  cefrLevel?: CreateLessonRequest['cefrLevel']
  lessonType: CreateLessonRequest['lessonType']
  durationMin?: number
  scriptLanguage: CreateLessonRequest['scriptLanguage']
  audience?: Audience
  /** null = jak w kursie */
  learnerGoal: LearnerGoal | null
  topic: string
  grammarFocus: string[]
  vocabFocus: string[]
  /** klucz materiałów, dla których pobrano już podpowiedzi */
  analyzedFor?: string
}

export type WizardState = {
  step: 1 | 2 | 3
  /** single = pojedyncza lekcja bez kursu */
  mode: 'course' | 'single' | null
  courseId: string | null
  materials: MaterialPick[]
  details: WizardDetails
}

const KEY = 'lf.wizard'

export function emptyWizard(): WizardState {
  return {
    step: 1, mode: null, courseId: null, materials: [],
    details: { lessonType: 'MIXED', scriptLanguage: 'PL', learnerGoal: null, topic: '', grammarFocus: [], vocabFocus: [] },
  }
}

/** Stan kreatora w sessionStorage: odświeżenie strony nie gubi wyboru (dane zostają w tej karcie). */
export function loadWizard(): WizardState {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return emptyWizard()
    const parsed = JSON.parse(raw) as WizardState
    return parsed && typeof parsed.step === 'number' ? parsed : emptyWizard()
  } catch {
    return emptyWizard()
  }
}

export function saveWizard(state: WizardState) {
  sessionStorage.setItem(KEY, JSON.stringify(state))
}

export function clearWizard() {
  sessionStorage.removeItem(KEY)
}

export const materialsKey = (materials: MaterialPick[]) =>
  materials.map((m) => `${m.materialId}:${m.pageFrom ?? ''}-${m.pageTo ?? ''}`).join('|')
