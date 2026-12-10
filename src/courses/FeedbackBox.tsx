import * as ToggleGroup from '@radix-ui/react-toggle-group'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import type { ReviewItemsResponse } from '../api/types'
import { plural } from '../common/plural'
import ui from '../ui/ui.module.css'
import styles from './Courses.module.css'
import { courseKey, coursesKey, reviewItemsKey } from './useCourses'

type Mark = 'REMEMBERED' | 'DIFFICULT'

/** „Po lekcji N: jak poszło?” — lektor zaznacza tylko to, co chce; wysyłamy wyłącznie zaznaczone elementy. */
export function FeedbackBox({ courseId, lessonNo, dueNextCount }: { courseId: string; lessonNo: number; dueNextCount: number }) {
  const queryClient = useQueryClient()
  const items = useQuery({
    queryKey: [...reviewItemsKey(courseId), 'last'],
    queryFn: () => apiFetch<ReviewItemsResponse>(`/api/courses/${courseId}/review-items/last-lesson`),
  }).data
  const [changed, setChanged] = useState<Record<string, Mark | null>>({})
  const save = useMutation({
    mutationFn: (marks: Array<{ itemId: string; result: Mark }>) =>
      apiFetch(`/api/courses/${courseId}/review-items/feedback`, { method: 'POST', json: { items: marks } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: coursesKey })
      void queryClient.invalidateQueries({ queryKey: courseKey(courseId) })
      void queryClient.invalidateQueries({ queryKey: reviewItemsKey(courseId) })
    },
  })
  if (!items || items.items.length === 0) return null

  const saved = (i: ReviewItemsResponse['items'][number]): Mark | null =>
    i.feedbackLessonNo === lessonNo && i.lastResult !== 'NONE' ? i.lastResult : null
  const markOf = (i: ReviewItemsResponse['items'][number]) => (i.id in changed ? changed[i.id] : saved(i))
  const marks = items.items.flatMap((i) => { const m = markOf(i); return m ? [{ itemId: i.id, result: m }] : [] })

  return (
    <section className={styles.powt} aria-labelledby="jak-poszlo">
      <h2 id="jak-poszlo">Po lekcji {lessonNo}: jak poszło?</h2>
      <p className={styles.wstep}>Zaznacz tylko to, co sprawiało kłopot. Wróci już na lekcji {items.nextLessonNo}. Reszta idzie zwykłym rytmem.</p>
      {items.items.map((i) => (
        <div key={i.id} className={styles.el}>
          <div>{i.text}
            <div className={styles.skad}>
              {i.introducedLessonNo != null && i.introducedLessonNo !== lessonNo ? `z lekcji ${i.introducedLessonNo}, powtórka` : i.introducedLessonNo != null ? `z lekcji ${lessonNo}` : 'dopisane ręcznie'}
            </div>
          </div>
          <ToggleGroup.Root type="single" className={styles.oc} aria-label={i.text} value={markOf(i) ?? ''}
            onValueChange={(v) => { save.reset(); setChanged((c) => ({ ...c, [i.id]: (v || null) as Mark | null })) }}>
            <ToggleGroup.Item value="REMEMBERED" aria-label={`${i.text}: pamięta`}>pamięta</ToggleGroup.Item>
            <ToggleGroup.Item value="DIFFICULT" aria-label={`${i.text}: kłopot`}>kłopot</ToggleGroup.Item>
          </ToggleGroup.Root>
        </div>
      ))}
      {save.isError && <p role="alert" className={ui.bladPola}>{save.error instanceof ApiError ? save.error.detail : 'Nie udało się zapisać.'}</p>}
      <div className={styles.dol}>
        <span className={ui.male} role="status">
          {save.isSuccess && 'Zapisano. '}Na lekcji {items.nextLessonNo} w powtórce: {plural(dueNextCount, 'element', 'elementy', 'elementów')}
        </span>
        <button type="button" className={ui.cichy} disabled={save.isPending} onClick={() => save.mutate(marks)}>Zapisz</button>
      </div>
    </section>
  )
}
