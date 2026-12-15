import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../../api/client'
import type { LessonContent, LessonResponse, ReserveTask, Stage, StageKey } from '../../api/types'
import { lessonKey } from '../useLessonPolling'

export type HandoutDraft = Pick<LessonContent, 'studentHandout' | 'homework' | 'cards'>
export type SectionKey = StageKey | 'RESERVE_TASK' | 'HANDOUT' | 'NOTES'
export type SectionValues = { [K in StageKey]: Stage } & {
  RESERVE_TASK: ReserveTask
  HANDOUT: HandoutDraft
  NOTES: LessonContent['teacherNotes']
}
export type Edits = { [K in SectionKey]?: SectionValues[K] }

/** Wstawia jedną sekcję do treści lekcji. */
export function mergeSection<K extends SectionKey>(content: LessonContent, key: K, value: SectionValues[K]): LessonContent {
  switch (key) {
    case 'RESERVE_TASK': return { ...content, reserveTask: value as ReserveTask }
    case 'HANDOUT': return { ...content, ...(value as HandoutDraft) }
    case 'NOTES': return { ...content, teacherNotes: value as LessonContent['teacherNotes'] }
    default: return { ...content, stages: content.stages.map((s) => (s.key === key ? (value as Stage) : s)) }
  }
}

export function sectionOf<K extends SectionKey>(content: LessonContent, key: K): SectionValues[K] {
  const value = key === 'RESERVE_TASK' ? content.reserveTask
    : key === 'HANDOUT' ? { studentHandout: content.studentHandout, homework: content.homework, cards: content.cards }
    : key === 'NOTES' ? content.teacherNotes
    : content.stages.find((s) => s.key === key)
  return structuredClone(value) as SectionValues[K]
}

/**
 * Edycja lekcji z osobnym buforem na każdą sekcję. Nowa treść z serwera (np. poprawka AI innego etapu)
 * podmienia tylko bazę, a otwarte bufory zostają; zapis wysyła całą lekcję: bazę z podmienioną sekcją.
 */
export function useLessonDraft(lesson: LessonResponse) {
  const queryClient = useQueryClient()
  const [content, setContent] = useState<LessonContent>(() => lesson.content!)
  const [editing, setEditing] = useState<Edits>({})

  useEffect(() => { if (lesson.content) setContent(lesson.content) }, [lesson.content])

  const startEdit = useCallback((key: SectionKey) => {
    setEditing((e) => (e[key] ? e : { ...e, [key]: sectionOf(content, key) }))
  }, [content])
  const updateEdit = useCallback(<K extends SectionKey>(key: K, value: SectionValues[K]) => {
    setEditing((e) => ({ ...e, [key]: value }))
  }, [])
  const cancelEdit = useCallback((key: SectionKey) => {
    setEditing((e) => { const { [key]: _drop, ...rest } = e; return rest })
  }, [])
  const applyServerSection = useCallback(<K extends SectionKey>(key: K, value: SectionValues[K]) => {
    setContent((c) => mergeSection(c, key, value))
  }, [])

  /** `refreshBase`: gdy trwa poprawka AI, zapis bierze najnowszą treść z serwera, żeby nie cofnąć świeżej wersji etapu. */
  const saveSection = useCallback(async (key: SectionKey, { refreshBase = false } = {}) => {
    const value = editing[key]
    if (!value) return
    const base = refreshBase ? ((await apiFetch<LessonResponse>(`/api/lessons/${lesson.id}`)).content ?? content) : content
    const merged = mergeSection(base, key, value as never)
    const saved = await apiFetch<LessonResponse>(`/api/lessons/${lesson.id}`, { method: 'PATCH', json: { content: merged } })
    if (saved.content) setContent(saved.content)
    queryClient.setQueryData(lessonKey(lesson.id), saved)
    cancelEdit(key)
  }, [editing, content, lesson.id, queryClient, cancelEdit])

  return { content, editing, startEdit, updateEdit, cancelEdit, applyServerSection, saveSection, dirty: Object.keys(editing).length > 0 }
}
