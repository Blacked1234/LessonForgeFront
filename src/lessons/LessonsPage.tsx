import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import type { LessonPage } from '../api/types'
import { languageName, statusLabel } from '../common/labels'
import { fullDate, relativeDate } from '../common/relativeDate'
import { useCourses } from '../courses/useCourses'
import ui from '../ui/ui.module.css'
import { filtersToQuery, languages, levels, queryToFilters, type LessonFilters } from './filters'
import styles from './LessonsPage.module.css'

const SIZE = 20
const statusOptions: Array<[string, string]> = [['READY', 'Gotowe'], ['GENERATING', 'Przygotowują się'], ['FAILED', 'Nieudane']]

/** /lekcje — wszystkie lekcje z wyszukiwaniem i filtrami; stan filtrów jest w adresie. */
export function LessonsPage() {
  const [params, setParams] = useSearchParams()
  const filters = queryToFilters(params.toString())
  const courses = useCourses().data ?? []
  const [text, setText] = useState(filters.q ?? '')

  const apply = (change: LessonFilters, replace = false) =>
    setParams(filtersToQuery({ ...queryToFilters(params.toString()), page: undefined, ...change }), { replace })

  // Adres zmieniony z zewnątrz (wyszukiwarka w pasku, wstecz) uzupełnia pole…
  useEffect(() => setText((t) => (t.trim() === (filters.q ?? '') ? t : filters.q ?? '')), [filters.q])
  // …a pisanie po krótkiej przerwie trafia do adresu.
  useEffect(() => {
    if (text.trim() === (filters.q ?? '')) return
    const timer = setTimeout(() => apply({ q: text }, true), 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tylko pisanie uruchamia odliczanie
  }, [text])

  const { page = 1, ...rest } = filters
  const query = `${filtersToQuery(rest)}&page=${page - 1}&size=${SIZE}`.replace(/^&/, '')
  const lessons = useQuery({
    queryKey: ['lessons', 'list', query],
    queryFn: () => apiFetch<LessonPage>(`/api/lessons?${query}`),
    placeholderData: keepPreviousData,
  })
  const filtered = Object.keys(rest).length > 0
  const data = lessons.data

  const select = (key: 'language' | 'level' | 'courseId' | 'status', label: string, any: string, options: Array<[string, string]>) => (
    <div className={ui.pole}>
      <label htmlFor={`filtr-${key}`}>{label}</label>
      <select id={`filtr-${key}`} value={filters[key] ?? ''} onChange={(e) => apply({ [key]: e.target.value || undefined })}>
        <option value="">{any}</option>
        {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </div>
  )

  return (
    <main className={styles.tresc}>
      <div className={styles.glowa}>
        <h1>Lekcje</h1>
        {(data?.totalItems ?? 0) > 0 && <Link className={ui.przycisk} to="/lekcje/nowa">Nowa lekcja</Link>}
      </div>
      <div className={styles.filtry}>
        <div className={ui.pole}>
          <label htmlFor="filtr-q">Szukaj w lekcjach</label>
          <input id="filtr-q" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="temat, gramatyka, słowo…" />
        </div>
        {select('language', 'Język', 'wszystkie', languages.map((l) => [l, languageName[l]]))}
        {select('level', 'Poziom', 'wszystkie', levels.map((l) => [l, l]))}
        {select('courseId', 'Kurs', 'wszystkie', courses.map((c) => [c.id, c.name]))}
        {select('status', 'Status', 'wszystkie', statusOptions)}
      </div>

      {lessons.isError && <p role="alert" className={ui.komunikat}>{lessons.error instanceof ApiError ? lessons.error.detail : 'Nie udało się wczytać lekcji.'}</p>}
      {data && data.items.length === 0 && (
        <div className={styles.pusto}>
          <p>{filtered ? 'Nie znaleźliśmy lekcji dla tych filtrów.' : 'Nie masz jeszcze lekcji. Pierwszą przygotujesz w kilka minut.'}</p>
          <div>
            <Link className={ui.przycisk} to="/lekcje/nowa">Przygotuj lekcję</Link>
            {filtered && <button type="button" className={ui.link} onClick={() => { setText(''); setParams('') }}>Wyczyść filtry</button>}
          </div>
        </div>
      )}
      {data && data.items.length > 0 && (
        <ul className={`${styles.lista} ${lessons.isPlaceholderData ? styles.odswieza : ''}`} aria-label="Lekcje">
          {data.items.map((l) => {
            const course = courses.find((c) => c.id === l.courseId)
            return (
              <li key={l.id}>
                <div>
                  <Link to={`/lekcje/${l.id}`}>{l.title ?? 'Lekcja bez tytułu'}</Link>
                  <div className={styles.meta}>
                    {[`${l.language} ${l.cefrLevel}`, course && (l.lessonNo ? `${course.name}, lekcja ${l.lessonNo}` : course.name)].filter(Boolean).join(' · ')}
                    {' · '}<time dateTime={l.createdAt} title={fullDate(l.createdAt)}>{relativeDate(l.createdAt)}</time>
                  </div>
                </div>
                <span className={`${styles.status} ${styles[l.status]}`}>{statusLabel[l.status]}</span>
              </li>
            )
          })}
        </ul>
      )}
      {data && data.totalPages > 1 && (
        <nav className={styles.strony} aria-label="Strony">
          <button type="button" className={ui.cichy} disabled={page <= 1} onClick={() => apply({ page: page - 1 })}>Poprzednia</button>
          <span>Strona {page} z {data.totalPages}</span>
          <button type="button" className={ui.cichy} disabled={page >= data.totalPages} onClick={() => apply({ page: page + 1 })}>Następna</button>
        </nav>
      )}
    </main>
  )
}
