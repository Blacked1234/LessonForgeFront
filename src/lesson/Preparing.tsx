import { useEffect, useState } from 'react'
import type { CourseSummary, LessonResponse } from '../api/types'
import ui from '../ui/ui.module.css'
import styles from './Preparing.module.css'

/**
 * Ekran czekania (~1 min). Kroki przechodzą w rytmie typowego czasu, bo model nie raportuje postępu;
 * ostatni krok czeka na koniec generacji.
 */
export function Preparing({ lesson, course, reconnecting }: { lesson: LessonResponse; course?: CourseSummary; reconnecting: boolean }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, 4)), 12_000)
    return () => clearInterval(timer)
  }, [])
  const files = lesson.materials.map((m) => (m.pageFrom ? `${m.originalName ?? 'plik'}, s. ${m.pageFrom}–${m.pageTo}` : m.originalName ?? 'plik'))
  const steps = [
    files.length ? `Czytam materiały: ${files.join('; ')}` : 'Czytam opis zajęć',
    course ? 'Dobieram powtórkę z banku kursu i pracę domową' : 'Dobieram powtórkę',
    'Układam etapy PPP i cele',
    'Piszę kartę ucznia i klucz',
    'Sprawdzam czas i cele SMART',
  ]
  return (
    <main className={styles.czekanie}>
      <div>
        <h1>{course && lesson.lessonNo ? `Przygotowuję lekcję ${lesson.lessonNo} dla grupy ${course.name}` : 'Przygotowuję lekcję'}</h1>
        <p className={ui.male}>Zwykle trwa to około minuty. Możesz zamknąć tę stronę: lekcja pojawi się na pulpicie.</p>
        {reconnecting && <p className={ui.komunikat} role="status">Łączę ponownie z serwerem… Lekcja przygotowuje się dalej.</p>}
        <ol className={styles.postep} aria-live="polite">
          {steps.map((s, i) => (
            <li key={s} className={i < step ? styles.zrobione : i === step ? styles.teraz : undefined} aria-current={i === step ? 'step' : undefined}>{s}</li>
          ))}
        </ol>
      </div>
      <div className={styles.miniPlan} aria-hidden="true">
        <p>Plan lekcji</p><i /><i style={{ width: '70%' }} /><i /><i style={{ width: '85%' }} /><i style={{ width: '60%' }} /><i />
        <span className={`${styles.z} ${styles.z1}`} /><span className={`${styles.z} ${styles.z2}`} /><span className={`${styles.z} ${styles.z3}`} />
      </div>
    </main>
  )
}
