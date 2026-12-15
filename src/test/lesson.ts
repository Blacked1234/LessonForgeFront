import type { LessonContent, LessonResponse } from '../api/types'
import example from './fixtures/lesson-example.json'
import sample from './fixtures/lesson-sample.json'

/** Prawdziwy przykład treści lekcji: kopia pliku, który backend sprawdza w SampleLessonsTest (fixtures/samples). */
export const sampleContent = sample as unknown as LessonContent

/** Lekcja w nowym formacie (krótki plan, karta z klocków): kopia prompts/lesson-example.json z backendu. */
export const exampleContent = example as unknown as LessonContent

export function lessonResponse(over: Partial<LessonResponse> = {}): LessonResponse {
  return {
    id: 'l7', status: 'READY', language: 'EN', cefrLevel: 'B1', lessonType: 'GRAMMAR', durationMin: 60, scriptLanguage: 'PL',
    courseId: 'c1', lessonNo: 7, topic: 'Podróże', audience: { ageGroup: 'ADULTS', groupSize: 8, mode: 'IN_PERSON', oneToOne: false },
    learnerGoal: null, content: sampleContent,
    latestJob: { id: 'j1', scope: 'FULL', status: 'SUCCEEDED', createdAt: '2026-12-09T18:00:00Z', finishedAt: '2026-12-09T18:01:00Z' },
    materials: [{ materialId: 'm1', originalName: 'English File B1.pdf', pageFrom: 42, pageTo: 44, available: true }],
    sectionRegensUsed: 2,
    createdAt: '2026-12-09T18:00:00Z', updatedAt: '2026-12-09T18:01:00Z',
    ...over,
  }
}
