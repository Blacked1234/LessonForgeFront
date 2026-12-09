import { useQuery } from '@tanstack/react-query'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { apiFetch } from '../api/client'
import type { LessonPage } from '../api/types'
import { statusLabel } from '../common/labels'
import { fold } from '../common/normalize'
import { relativeDate } from '../common/relativeDate'
import { useCourses } from '../courses/useCourses'
import { highlight } from './highlight'
import styles from './SearchBox.module.css'

function Marked({ text, query }: { text: string; query: string }) {
  // niepodświetlone fragmenty jako zwykły tekst: w <span> czytniki ekranu gubią spacje na końcach
  return <>{highlight(text, query).map((s, i) => (s.match ? <mark key={i}>{s.text}</mark> : s.text))}</>
}

type Option = { id: string; href: string; title: string; meta: string; status?: string }

/** Wyszukiwarka w górnym pasku: „/” albo Ctrl/Cmd+K, wyniki po 250 ms, strzałki i Enter, Esc zamyka. */
export function SearchBox() {
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const listId = useId()

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250)
    return () => clearTimeout(timer)
  }, [text])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      const typing = target.closest('input, textarea, select, [contenteditable="true"]')
      if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const lessons = useQuery({
    queryKey: ['lesson-search', query],
    queryFn: () => apiFetch<LessonPage>(`/api/lessons?q=${encodeURIComponent(query)}&size=5`),
    enabled: query.length > 0,
  })
  const courses = useCourses().data ?? []

  const lessonOptions: Option[] = (lessons.data?.items ?? []).map((l) => ({
    id: l.id, href: `/lekcje/${l.id}`, title: l.title ?? 'Lekcja bez tytułu',
    meta: `${l.language} ${l.cefrLevel} · ${relativeDate(l.createdAt)}`, status: statusLabel[l.status],
  }))
  const courseOptions: Option[] = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean)
    if (!words.length) return []
    return courses.filter((c) => words.every((w) => fold(c.name).includes(w))).slice(0, 3).map((c) => ({
      id: c.id, href: `/kursy/${c.id}`, title: c.name, meta: `${c.language} ${c.cefrLevel} · ${c.lessonCount} lekcji`,
    }))
  }, [courses, query])
  const options = [...lessonOptions, ...courseOptions]
  const showList = open && query.length > 0

  function go(href: string) {
    setOpen(false)
    setText('')
    navigate(href)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, options.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Escape') { setOpen(false); setActive(-1) }
    else if (e.key === 'Enter' && text.trim()) {
      e.preventDefault()
      go(active >= 0 && options[active] ? options[active].href : `/lekcje?q=${encodeURIComponent(text.trim())}`)
    }
  }

  const optionId = (i: number) => `${listId}-o${i}`
  const renderOption = (o: Option, i: number) => (
    <div key={o.href} id={optionId(i)} role="option" aria-selected={i === active} className={styles.opcja}
      onMouseDown={(e) => { e.preventDefault(); go(o.href) }} onMouseEnter={() => setActive(i)}>
      <span className={styles.t}><Marked text={o.title} query={query} /></span>
      {o.status && <span className={styles.m}>{o.status}</span>}
      <span className={styles.m}>{o.meta}</span>
    </div>
  )

  return (
    <div className={styles.szukaj}>
      <div className={styles.pole}>
        <span className={styles.lupa} aria-hidden="true" />
        <input ref={input} role="combobox" aria-label="Szukaj lekcji" placeholder="Szukaj lekcji…" value={text}
          aria-expanded={showList} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? optionId(active) : undefined}
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(-1) }}
          onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={onKeyDown} />
        <kbd className={styles.skrot} aria-hidden="true">/</kbd>
      </div>
      {showList && (
        <div className={styles.wyniki}>
          <div id={listId} role="listbox" aria-label="Wyniki wyszukiwania">
            {lessonOptions.length > 0 && <div className={styles.grupa} role="presentation">Lekcje</div>}
            {lessonOptions.map((o, i) => renderOption(o, i))}
            {courseOptions.length > 0 && <div className={styles.grupa} role="presentation">Kursy</div>}
            {courseOptions.map((o, i) => renderOption(o, lessonOptions.length + i))}
            {!lessons.isFetching && options.length === 0 && <div className={styles.pusto}>Nic nie znaleziono.</div>}
          </div>
          <Link className={styles.wszystkie} to={`/lekcje?q=${encodeURIComponent(text.trim())}`}
            onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(false)}>Pokaż wszystkie wyniki w Lekcjach</Link>
        </div>
      )}
    </div>
  )
}
