import { useNavigate } from 'react-router'
import type { LessonResponse } from '../api/types'
import ui from '../ui/ui.module.css'
import { emptyWizard, materialsKey, saveWizard, type MaterialPick } from '../wizard/wizardState'
import styles from './Preparing.module.css'

/** Nieudana generacja: powód, informacja o zwrocie limitu i ponowienie przez kreator z tymi samymi danymi. */
export function Failed({ lesson }: { lesson: LessonResponse }) {
  const navigate = useNavigate()
  function retry() {
    const materials: MaterialPick[] = lesson.materials.filter((m) => m.available)
      .map((m) => ({ materialId: m.materialId, ...(m.pageFrom ? { pageFrom: m.pageFrom, pageTo: m.pageTo ?? m.pageFrom } : {}) }))
    const empty = emptyWizard()
    saveWizard({
      step: 3, mode: lesson.courseId ? 'course' : 'single', courseId: lesson.courseId ?? null, materials,
      details: {
        ...empty.details, language: lesson.language, cefrLevel: lesson.cefrLevel, lessonType: lesson.lessonType,
        durationMin: lesson.durationMin, scriptLanguage: lesson.scriptLanguage, audience: lesson.audience,
        learnerGoal: lesson.learnerGoal ?? null, topic: lesson.topic ?? '', analyzedFor: materialsKey(materials),
      },
    })
    navigate('/lekcje/nowa')
  }
  const missing = lesson.materials.filter((m) => !m.available).length
  return (
    <main className={styles.czekanie}>
      <div>
        <h1>Nie udało się przygotować lekcji</h1>
        <p className={ui.komunikat}>{lesson.latestJob?.error ?? 'Wystąpił błąd po naszej stronie.'}</p>
        <p>Limit nie został zużyty: ta próba się nie liczy.</p>
        {missing > 0 && <p className={ui.male}>Niektóre pliki tej lekcji zostały już usunięte (przechowujemy je 30 dni). Wgraj je ponownie w kreatorze.</p>}
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginTop: 16 }}>
          <button type="button" className={ui.przycisk} onClick={retry}>Spróbuj ponownie</button>
          <button type="button" className={ui.link} onClick={() => navigate('/pulpit')}>Wróć</button>
        </div>
      </div>
    </main>
  )
}
