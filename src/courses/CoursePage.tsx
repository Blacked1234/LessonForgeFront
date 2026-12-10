import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import type { CourseLesson, CourseResponse } from '../api/types'
import { goalName, languageName, statusLabel } from '../common/labels'
import { fullDate, relativeDate } from '../common/relativeDate'
import { Modal } from '../ui/Modal'
import ui from '../ui/ui.module.css'
import { audienceText } from '../wizard/audience'
import { CourseForm } from './CourseForm'
import styles from './Courses.module.css'
import { FeedbackBox } from './FeedbackBox'
import { LastLessonBox } from './LastLessonBox'
import { ReviewBank } from './ReviewBank'
import { courseKey, coursesKey, useCourses } from './useCourses'

const VISIBLE = 3

function Lessons({ lessons }: { lessons: CourseLesson[] }) {
  const [all, setAll] = useState(false)
  const hidden = all ? [] : lessons.slice(VISIBLE)
  const numbers = hidden.flatMap((l) => (l.lessonNo != null ? [l.lessonNo] : []))
  return (
    <section aria-labelledby="lekcje-kursu">
      <h2 id="lekcje-kursu" className={styles.sekcja}>Lekcje kursu</h2>
      <ul className={styles.lekcje}>
        {(all ? lessons : lessons.slice(0, VISIBLE)).map((l) => (
          <li key={l.id}>
            <div>
              <Link to={`/lekcje/${l.id}`}>{l.lessonNo != null && <span className={styles.nr}>{l.lessonNo}</span>}{l.title ?? 'Lekcja bez tytułu'}</Link>
              <div className={styles.kiedy}><time dateTime={l.createdAt} title={fullDate(l.createdAt)}>{relativeDate(l.createdAt)}</time></div>
            </div>
            <span className={`${styles.status} ${styles[l.status]}`}>{statusLabel[l.status]}</span>
          </li>
        ))}
      </ul>
      {hidden.length > 0 && (
        <button type="button" className={`${ui.link} ${styles.wiecej}`} onClick={() => setAll(true)}>
          {numbers.length > 1 ? `Pokaż lekcje ${Math.min(...numbers)}–${Math.max(...numbers)}` : 'Pokaż starsze lekcje'}
        </button>
      )}
    </section>
  )
}

/** /kursy/:id — poziom, ostatnie zajęcia, lekcje po kolei i ocena po zajęciach. Bez obecności, ocen i nazwisk. */
export function CoursePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [dialog, setDialog] = useState<'settings' | 'delete' | null>(null)
  const query = useQuery({ queryKey: courseKey(id), queryFn: () => apiFetch<CourseResponse>(`/api/courses/${id}`) })
  const summary = useCourses().data?.find((c) => c.id === id)
  const remove = useMutation({
    mutationFn: () => apiFetch(`/api/courses/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      navigate('/kursy')
      queryClient.removeQueries({ queryKey: courseKey(id) })
      void queryClient.invalidateQueries({ queryKey: coursesKey })
      void queryClient.invalidateQueries({ queryKey: ['lessons'] })
    },
  })

  const course = query.data
  if (!course) {
    if (query.error instanceof ApiError && query.error.status === 404) return <main className={styles.tresc}><h1>Nie znaleziono kursu</h1><Link to="/kursy">Wróć do kursów</Link></main>
    return <main className={styles.tresc} aria-busy="true">{query.error && <p className={ui.komunikat}>Nie udało się wczytać kursu. Odśwież stronę.</p>}</main>
  }

  const lessons = course.lessons.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
  const ready = course.lessons.filter((l) => l.status === 'READY' && l.lessonNo != null)
  const last = ready.length ? ready.reduce((a, b) => (b.lessonNo! > a.lessonNo! ? b : a)) : undefined
  const next = summary?.nextLessonNo ?? Math.max(0, ...course.lessons.map((l) => l.lessonNo ?? 0)) + 1

  return (
    <main className={styles.tresc}>
      <div className={styles.glowa}>
        <div>
          <h1>{course.name}</h1>
          <div className={styles.meta}>
            <span className={styles.poziom}>{course.cefrLevel}</span>
            <span>{languageName[course.language]} · {audienceText(course.audience)} · {course.defaultDurationMin} min · cel: {goalName[course.learnerGoal.kind]}</span>
          </div>
        </div>
        <div className={styles.przyciski}>
          <button type="button" className={ui.cichy} onClick={() => setDialog('settings')}>Ustawienia kursu</button>
          <Link className={ui.przycisk} to={`/lekcje/nowa?kurs=${course.id}`}>Przygotuj lekcję {next}</Link>
        </div>
      </div>

      {lessons.length === 0 ? (
        <div className={styles.pusto}>
          <p>Po pierwszej lekcji zobaczysz tu, co było ostatnio, i słowa do powtórki na następne zajęcia.</p>
          <ReviewBank courseId={course.id} />
        </div>
      ) : (
        <div className={styles.uklad}>
          <div>
            {last && <LastLessonBox lesson={last} />}
            <Lessons lessons={lessons} />
          </div>
          <div>
            {last && <FeedbackBox key={last.id} courseId={course.id} lessonNo={last.lessonNo!} dueNextCount={summary?.dueNextCount ?? 0} />}
            <ReviewBank courseId={course.id} />
          </div>
        </div>
      )}

      <Modal open={dialog === 'settings'} onClose={() => setDialog(null)} title="Ustawienia kursu">
        <CourseForm course={course} onSaved={() => setDialog(null)} onCancel={() => setDialog(null)} />
        <div className={styles.usun}>
          <span>Lekcje zostaną w Twojej historii.</span>
          <button type="button" className={ui.link} style={{ color: 'var(--blad)' }} onClick={() => setDialog('delete')}>Usuń kurs</button>
        </div>
      </Modal>
      <Modal alert open={dialog === 'delete'} onClose={() => setDialog(null)} title={`Usunąć kurs „${course.name}”?`}
        description="Lekcje zostaną w Twojej historii, ale bank powtórek tej grupy zniknie. Tego nie da się cofnąć."
        actions={
          <>
            <button type="button" className={ui.link} onClick={() => setDialog(null)}>Anuluj</button>
            <button type="button" className={`${ui.przycisk} ${styles.grozny}`} disabled={remove.isPending} onClick={() => remove.mutate()}>Usuń kurs</button>
          </>
        }>
        {remove.isError && <p role="alert" className={ui.komunikat}>Nie udało się usunąć kursu. Spróbuj ponownie.</p>}
      </Modal>
    </main>
  )
}
