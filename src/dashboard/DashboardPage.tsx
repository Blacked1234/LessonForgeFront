import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { apiFetch } from '../api/client'
import type { LessonPage } from '../api/types'
import { statusLabel } from '../common/labels'
import { plural } from '../common/plural'
import { fullDate, relativeDate } from '../common/relativeDate'
import { useCourses } from '../courses/useCourses'
import ui from '../ui/ui.module.css'
import styles from './DashboardPage.module.css'

export const recentLessonsKey = ['lessons', 'recent'] as const

/** Pulpit: start nowej lekcji, kursy z następną lekcją i powtórką, ostatnie lekcje. */
export function DashboardPage() {
  const courses = useCourses()
  const recent = useQuery({ queryKey: recentLessonsKey, queryFn: () => apiFetch<LessonPage>('/api/lessons?size=5') })
  if (courses.isPending || recent.isPending) return <main className={styles.tresc} aria-busy="true" />

  const courseList = courses.data ?? []
  const lessons = recent.data?.items ?? []

  return (
    <main className={styles.tresc}>
      <Link to="/lekcje/nowa" className={styles.start}>
        <div>
          <h1>Przygotuj lekcję</h1>
          <p>Wgraj kserówki albo zdjęcia, opisz zajęcia. Gotowy plan PPP po około minucie.</p>
        </div>
        <span className={ui.przycisk} aria-hidden="true">Zacznij</span>
      </Link>

      {courseList.length === 0 && lessons.length === 0 ? (
        <section className={styles.pusto}>
          <h2 className={styles.sekcja}>Zacznij od grupy</h2>
          <p>Załóż pierwszy kurs, a kolejne lekcje będą pamiętać, co grupa już przerobiła, i same dobiorą powtórkę.</p>
          <Link className={ui.cichy} to="/kursy/nowy">Załóż kurs</Link>{' '}
          <Link className={ui.link} to="/lekcje/nowa">albo przygotuj pojedynczą lekcję</Link>
        </section>
      ) : (
        <div className={styles.kolumny}>
          <section>
            <h2 className={styles.sekcja}>Twoje kursy</h2>
            {courseList.length === 0 && <p className={ui.male}>Nie masz jeszcze kursów. <Link to="/kursy/nowy">Załóż kurs</Link></p>}
            {courseList.map((c) => (
              <div key={c.id} className={styles.kurs}>
                <div>
                  <Link to={`/kursy/${c.id}`} className={styles.nazwa}>{c.name}</Link>
                  <div className={styles.nast}>
                    Następna: lekcja {c.nextLessonNo}
                    {c.dueNextCount > 0 && <> · <mark>{plural(c.dueNextCount, 'słowo', 'słowa', 'słów')} w powtórce</mark></>}
                  </div>
                </div>
                <Link className={ui.cichy} to={`/lekcje/nowa?kurs=${c.id}`}>Lekcja {c.nextLessonNo}</Link>
                {c.pendingFeedback && c.lastLessonNo > 0 && (
                  <Link className={styles.poLekcji} to={`/kursy/${c.id}`}>Po lekcji {c.lastLessonNo}: zaznacz, co sprawiało kłopot</Link>
                )}
              </div>
            ))}
          </section>
          <section>
            <h2 className={styles.sekcja}>Ostatnie lekcje</h2>
            {lessons.length === 0 && <p className={ui.male}>Tu pojawią się przygotowane lekcje.</p>}
            {lessons.map((l) => (
              <div key={l.id} className={styles.lekcja}>
                <div>
                  <Link to={`/lekcje/${l.id}`}>{l.title ?? 'Lekcja bez tytułu'}</Link>
                  <div className={styles.meta}>
                    {l.language} {l.cefrLevel} · <time dateTime={l.createdAt} title={fullDate(l.createdAt)}>{relativeDate(l.createdAt)}</time>
                  </div>
                </div>
                <span className={`${styles.status} ${styles[l.status]}`}>{statusLabel[l.status]}</span>
              </div>
            ))}
            {(recent.data?.totalItems ?? 0) > lessons.length && (
              <Link className={styles.wszystkie} to="/lekcje">Wszystkie lekcje ({recent.data?.totalItems})</Link>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
