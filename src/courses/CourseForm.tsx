import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import type { CourseResponse, CreateCourseRequest } from '../api/types'
import { goalName, languageName } from '../common/labels'
import ui from '../ui/ui.module.css'
import styles from './CourseForm.module.css'
import { courseKey, coursesKey } from './useCourses'

const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const

/** Formularz kursu: nowy (kreator, ekran kursów) albo, z `course`, ustawienia istniejącego (język się nie zmienia). */
export function CourseForm({ course, onSaved, onCancel }: { course?: CourseResponse; onSaved: (c: CourseResponse) => void; onCancel?: () => void }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<CreateCourseRequest>(course ? {
    name: course.name, language: course.language, cefrLevel: course.cefrLevel, defaultDurationMin: course.defaultDurationMin,
    audience: course.audience, learnerGoal: course.learnerGoal,
  } : {
    name: '', language: 'EN', cefrLevel: 'B1', defaultDurationMin: 60,
    audience: { ageGroup: 'ADULTS', groupSize: 8, mode: 'IN_PERSON', oneToOne: false },
    learnerGoal: { kind: 'GENERAL' },
  })
  const [error, setError] = useState<ApiError>()
  const create = useMutation({
    mutationFn: () => {
      if (!course) return apiFetch<CourseResponse>('/api/courses', { method: 'POST', json: form })
      const { language: _stale, ...changes } = form
      return apiFetch<CourseResponse>(`/api/courses/${course.id}`, { method: 'PATCH', json: changes })
    },
    onSuccess: (c) => {
      void queryClient.invalidateQueries({ queryKey: coursesKey })
      if (course) queryClient.setQueryData(courseKey(course.id), c)
      onSaved(c)
    },
    onError: (e) => setError(e instanceof ApiError ? e : undefined),
  })
  const set = <K extends keyof CreateCourseRequest>(k: K, v: CreateCourseRequest[K]) => setForm((f) => ({ ...f, [k]: v }))
  const needsDetail = ['EXAM', 'WORK', 'CUSTOM'].includes(form.learnerGoal.kind)

  return (
    <form className={styles.formularz} onSubmit={(e) => { e.preventDefault(); create.mutate() }} aria-label={course ? 'Ustawienia kursu' : 'Nowy kurs'}>
      <div className={`${ui.pole} ${styles.szer}`}><label htmlFor="kurs-nazwa">Nazwa kursu</label>
        <input id="kurs-nazwa" required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="np. B1 wtorki, dorośli"
          aria-invalid={error?.errors.name ? 'true' : undefined} />
        {error?.errors.name && <span className={ui.bladPola}>{error.errors.name}</span>}</div>
      <div className={ui.pole}><label htmlFor="kurs-jezyk">Język</label>
        <select id="kurs-jezyk" value={form.language} disabled={!!course} onChange={(e) => set('language', e.target.value as CreateCourseRequest['language'])}>
          {Object.entries(languageName).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select></div>
      <div className={ui.pole}><label htmlFor="kurs-poziom">Poziom</label>
        <select id="kurs-poziom" value={form.cefrLevel} onChange={(e) => set('cefrLevel', e.target.value as CreateCourseRequest['cefrLevel'])}>
          {levels.map((l) => <option key={l}>{l}</option>)}
        </select></div>
      <div className={ui.pole}><label htmlFor="kurs-wiek">Grupa</label>
        <select id="kurs-wiek" value={form.audience.ageGroup ?? ''} onChange={(e) => set('audience', { ...form.audience, ageGroup: (e.target.value || null) as never })}>
          <option value="ADULTS">dorośli</option><option value="TEENS">młodzież</option><option value="CHILDREN">dzieci</option>
        </select></div>
      <div className={ui.pole}><label htmlFor="kurs-osoby">Liczba osób</label>
        <input id="kurs-osoby" type="number" min={1} max={40} value={form.audience.groupSize ?? ''}
          onChange={(e) => set('audience', { ...form.audience, groupSize: e.target.value ? Number(e.target.value) : null, oneToOne: e.target.value === '1' })} /></div>
      <div className={ui.pole}><label htmlFor="kurs-forma">Forma</label>
        <select id="kurs-forma" value={form.audience.mode ?? ''} onChange={(e) => set('audience', { ...form.audience, mode: (e.target.value || null) as never })}>
          <option value="IN_PERSON">stacjonarnie</option><option value="ONLINE">online</option>
        </select></div>
      <div className={ui.pole}><label htmlFor="kurs-czas">Typowy czas zajęć (min)</label>
        <input id="kurs-czas" type="number" min={20} max={180} value={form.defaultDurationMin} onChange={(e) => set('defaultDurationMin', Number(e.target.value))} /></div>
      <div className={ui.pole}><label htmlFor="kurs-cel">Potrzeby i cele kursantów</label>
        <select id="kurs-cel" value={form.learnerGoal.kind} onChange={(e) => set('learnerGoal', { kind: e.target.value as CreateCourseRequest['learnerGoal']['kind'] })}>
          {Object.entries(goalName).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select></div>
      {needsDetail && (
        <div className={ui.pole}><label htmlFor="kurs-cel-opis">{form.learnerGoal.kind === 'EXAM' ? 'Egzamin' : form.learnerGoal.kind === 'WORK' ? 'Branża' : 'Opis celu'}</label>
          <input id="kurs-cel-opis" defaultValue={form.learnerGoal.exam ?? form.learnerGoal.industry ?? form.learnerGoal.note ?? ''} key={form.learnerGoal.kind} placeholder={form.learnerGoal.kind === 'EXAM' ? 'np. B2 First, Goethe-Zertifikat B1' : ''}
            onChange={(e) => set('learnerGoal', form.learnerGoal.kind === 'EXAM' ? { kind: 'EXAM', exam: e.target.value }
              : form.learnerGoal.kind === 'WORK' ? { kind: 'WORK', industry: e.target.value } : { kind: 'CUSTOM', note: e.target.value })} /></div>
      )}
      {error && Object.keys(error.errors).length === 0 && <p role="alert" className={`${ui.komunikat} ${styles.szer}`}>{error.detail}</p>}
      <div className={`${styles.szer} ${styles.akcje}`}>
        <button type="submit" className={ui.przycisk} disabled={create.isPending}>Zapisz kurs</button>
        {onCancel && <button type="button" className={ui.link} onClick={onCancel}>Anuluj</button>}
      </div>
    </form>
  )
}
