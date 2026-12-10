import { Link, useNavigate } from 'react-router'
import { languageName } from '../common/labels'
import { plural } from '../common/plural'
import ui from '../ui/ui.module.css'
import { CourseForm } from './CourseForm'
import styles from './Courses.module.css'
import { useCourses } from './useCourses'

/** /kursy — grupy lektora. */
export function CoursesPage() {
  const courses = useCourses()
  if (courses.isPending) return <main className={styles.tresc} aria-busy="true" />
  const list = courses.data ?? []
  return (
    <main className={styles.tresc}>
      <div className={styles.glowa}>
        <h1>Kursy</h1>
        <Link className={ui.przycisk} to="/kursy/nowy">Nowy kurs</Link>
      </div>
      {courses.isError && <p role="alert" className={ui.komunikat}>Nie udało się wczytać kursów. Odśwież stronę.</p>}
      {!courses.isError && list.length === 0 && (
        <div className={styles.pusto}>
          <p>Kurs to Twoja grupa. Pamięta poziom, cel i to, co już było, więc każda kolejna lekcja zaczyna się od właściwej powtórki.</p>
        </div>
      )}
      {list.length > 0 && (
        <ul className={styles.kursy}>
          {list.map((c) => (
            <li key={c.id}>
              <div>
                <Link className={styles.nazwa} to={`/kursy/${c.id}`}>{c.name}</Link>
                <div className={styles.meta}>
                  <span className={styles.poziom}>{c.cefrLevel}</span>
                  {languageName[c.language]} · {plural(c.lessonCount, 'lekcja', 'lekcje', 'lekcji')} · następna: lekcja {c.nextLessonNo}
                </div>
              </div>
              <Link className={ui.cichy} to={`/lekcje/nowa?kurs=${c.id}`}>Lekcja {c.nextLessonNo}</Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

/** /kursy/nowy */
export function NewCoursePage() {
  const navigate = useNavigate()
  return (
    <main className={`${styles.tresc} ${styles.waska}`}>
      <h1>Nowy kurs</h1>
      <CourseForm onSaved={(c) => navigate(`/kursy/${c.id}`)} onCancel={() => navigate('/kursy')} />
    </main>
  )
}
