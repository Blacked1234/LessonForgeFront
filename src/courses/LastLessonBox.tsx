import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { apiFetch } from '../api/client'
import type { CourseLesson, LessonResponse } from '../api/types'
import { lessonKey } from '../lesson/useLessonPolling'
import styles from './Courses.module.css'

/** „Ostatnie zajęcia”: co było na najnowszej gotowej lekcji (gramatyka, słownictwo, materiały, praca domowa). */
export function LastLessonBox({ lesson }: { lesson: CourseLesson }) {
  const detail = useQuery({ queryKey: lessonKey(lesson.id), queryFn: () => apiFetch<LessonResponse>(`/api/lessons/${lesson.id}`) }).data
  const meta = detail?.content?.meta
  const materials = meta?.sourceRefs.length ? meta.sourceRefs : detail?.materials.map((m) => m.originalName) ?? []
  const rows: Array<[string, string | undefined]> = [
    ['Gramatyka', meta?.grammar.join('; ')],
    ['Słownictwo', meta?.vocabulary.join(', ')],
    ['Materiały', materials.join('; ')],
    ['Praca domowa', detail?.content?.homework.task],
  ]
  return (
    <section className={styles.ostatnie} aria-labelledby="ostatnie-zajecia">
      <div className={styles.et}><h2 id="ostatnie-zajecia">Ostatnie zajęcia</h2> · <span>lekcja {lesson.lessonNo}</span></div>
      <h3><Link to={`/lekcje/${lesson.id}`}>{lesson.title ?? 'Lekcja bez tytułu'}</Link></h3>
      <dl>
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    </section>
  )
}
