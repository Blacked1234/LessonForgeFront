import { useState } from 'react'
import type { CourseSummary } from '../api/types'
import { goalName, languageName } from '../common/labels'
import { plural } from '../common/plural'
import { CourseForm } from '../courses/CourseForm'
import ui from '../ui/ui.module.css'
import styles from './Wizard.module.css'
import type { WizardState } from './wizardState'

/** Krok 1: dla której grupy (kurs podpowiada resztę), nowy kurs albo pojedyncza lekcja. */
export function StepCourse({ courses, state, onChange, onNext, onCancel }: {
  courses: CourseSummary[]; state: WizardState; onChange: (s: Partial<WizardState>) => void; onNext: () => void; onCancel: () => void
}) {
  const [creating, setCreating] = useState(false)
  const chosen = state.mode === 'single' || (state.mode === 'course' && state.courseId)
  return (
    <>
      <h1>Dla której grupy przygotowujesz lekcję?</h1>
      <p className={styles.wstep}>Kurs uzupełni resztę za Ciebie: język, poziom, grupę, cel kursantów i słowa do powtórki.</p>
      <fieldset className={styles.opcje}>
        <legend className="sr-only">Grupa</legend>
        {courses.map((c) => (
          <label key={c.id} className={styles.opcja}>
            <input type="radio" name="kurs" checked={!creating && state.mode === 'course' && state.courseId === c.id}
              onChange={() => { setCreating(false); onChange({ mode: 'course', courseId: c.id }) }} />
            <span className={styles.n}>{c.name}</span>
            <span className={styles.p}>lekcja {c.nextLessonNo}</span>
            <span className={styles.d}>
              {languageName[c.language]} {c.cefrLevel} · cel: {goalName[c.learnerGoal.kind]}
              {c.dueNextCount > 0 && ` · ${plural(c.dueNextCount, 'słowo', 'słowa', 'słów')} w powtórce`}
            </span>
          </label>
        ))}
        <label className={`${styles.opcja} ${styles.inna}`}>
          <input type="radio" name="kurs" checked={creating} onChange={() => setCreating(true)} />
          <span className={styles.n}>Nowy kurs</span><span />
          <span className={styles.d}>Załóż grupę teraz; zapiszemy ją na następne lekcje</span>
        </label>
        {creating && (
          <div className={styles.plik}>
            <CourseForm onSaved={(c) => { setCreating(false); onChange({ mode: 'course', courseId: c.id }) }} onCancel={() => setCreating(false)} />
          </div>
        )}
        <label className={`${styles.opcja} ${styles.inna}`}>
          <input type="radio" name="kurs" checked={state.mode === 'single' && !creating}
            onChange={() => { setCreating(false); onChange({ mode: 'single', courseId: null }) }} />
          <span className={styles.n}>Pojedyncza lekcja, bez kursu</span><span />
          <span className={styles.d}>Na zastępstwo albo próbne zajęcia; powtórka będzie ogólna</span>
        </label>
      </fieldset>
      <div className={styles.dalej}>
        <button type="button" className={ui.link} onClick={onCancel}>Anuluj</button>
        <button type="button" className={ui.przycisk} disabled={!chosen || creating} onClick={onNext}>Dalej: materiały</button>
      </div>
    </>
  )
}
