import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { useParams } from 'react-router'
import { useCourses } from '../courses/useCourses'
import { usageKey } from '../quota/useUsage'
import ui from '../ui/ui.module.css'
import { Failed } from './Failed'
import { EditableLesson } from './edit/EditableLesson'
import { Preparing } from './Preparing'
import { useLessonPolling } from './useLessonPolling'

/** /lekcje/:id — przygotowywanie, błąd albo gotowa lekcja, zależnie od statusu. */
export function LessonPage() {
  const { id = '' } = useParams()
  const { lesson, fetchedAt, reconnecting, error } = useLessonPolling(id)
  const queryClient = useQueryClient()

  // Lekcja właśnie się przygotowała (albo nie): listy, kurs, bank powtórek i limit są już nieaktualne.
  const status = lesson?.status
  const before = useRef(status)
  useEffect(() => {
    const was = before.current
    before.current = status
    if ((was === 'QUEUED' || was === 'GENERATING') && (status === 'READY' || status === 'FAILED')) {
      for (const key of [['lessons'], ['courses'], ['course'], ['review-items'], usageKey]) void queryClient.invalidateQueries({ queryKey: key })
    }
  }, [status, queryClient])

  const course = useCourses().data?.find((c) => c.id === lesson?.courseId)
  if (error?.status === 404) return <main style={{ padding: 40 }}><h1>Nie znaleziono lekcji</h1></main>
  if (!lesson) return <main aria-busy="true" style={{ padding: 40 }}>{error && <p className={ui.komunikat}>{error.detail}</p>}</main>
  if (lesson.status === 'FAILED') return <Failed lesson={lesson} />
  if (lesson.status !== 'READY' || !lesson.content) return <Preparing lesson={lesson} course={course} reconnecting={reconnecting} />
  return <EditableLesson key={lesson.id} lesson={lesson} course={course} fetchedAt={fetchedAt} />
}
