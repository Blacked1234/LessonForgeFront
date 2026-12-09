import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../api/client'
import type { CourseResponse, CourseSummary, MaterialResponse, ReviewItemsResponse } from '../api/types'
import { goalName, languageName } from '../common/labels'
import { audienceText } from './audience'
import styles from './Wizard.module.css'
import type { WizardState } from './wizardState'

/** Kartka planu po prawej: wypełnia się z każdym krokiem kreatora. */
export function PlanSheet({ state, course, courseDetail, files }: {
  state: WizardState; course?: CourseSummary; courseDetail?: CourseResponse; files: MaterialResponse[]
}) {
  const due = useQuery({
    queryKey: ['review-items', course?.id, 'next'],
    queryFn: () => apiFetch<ReviewItemsResponse>(`/api/courses/${course!.id}/review-items?due=next`),
    enabled: !!course,
  })
  const d = state.details
  const language = course?.language ?? d.language
  const level = course?.cefrLevel ?? d.cefrLevel
  const goal = d.learnerGoal ?? course?.learnerGoal
  const audience = state.mode === 'single' ? d.audience : courseDetail?.audience
  const materials = state.materials.map((m) => {
    const f = files.find((x) => x.id === m.materialId)
    const name = f?.originalName ?? 'plik'
    return m.pageFrom ? `${name}, s. ${m.pageFrom}–${m.pageTo}` : name
  })
  const empty = (text: string) => <dd className={styles.puste}>{text}</dd>

  return (
    <aside className={styles.kartka} aria-label="Plan lekcji">
      <p className={styles.et}>Plan lekcji</p>
      <h2>{d.topic || (course ? `${course.name}, lekcja ${course.nextLessonNo}` : state.mode === 'single' ? 'Pojedyncza lekcja' : 'Nowa lekcja')}</h2>
      <dl>
        {course && d.topic && (<><dt>Kurs</dt><dd>{course.name}, lekcja {course.nextLessonNo}</dd></>)}
        <dt>Język</dt>{language ? <dd>{languageName[language]} {level}</dd> : empty('do wyboru')}
        <dt>Grupa</dt>{audience ? <dd>{audienceText(audience)}</dd> : empty(state.mode === 'single' ? 'do opisania' : 'z kursu')}
        <dt>Cel</dt>{goal ? <dd>{goalName[goal.kind]}{goal.exam ? `: ${goal.exam}` : ''}</dd> : empty('ogólny')}
        <dt>Czas</dt><dd>{d.durationMin ?? course?.defaultDurationMin ?? 60} min</dd>
        <dt>Materiały</dt>{materials.length ? <dd>{materials.join('; ')}</dd> : empty(state.step < 2 ? 'jeszcze nie wybrane' : 'bez materiałów')}
        {!(course && d.topic) && (<><dt>Temat</dt>{d.topic ? <dd>{d.topic}</dd> : empty('po materiałach')}</>)}
      </dl>
      {course && (
        <div className={styles.powtorka}>
          <p className={styles.et}>W powtórce (bank kursu)</p>
          {due.data && due.data.items.length > 0 ? <ul>{due.data.items.map((i) => <li key={i.id}>{i.text}</li>)}</ul>
            : <p className={styles.puste}>{due.isPending ? 'sprawdzam…' : 'nic nie przypada na tę lekcję'}</p>}
          {course.lastLessonNo > 0 && <p className={styles.puste}>+ praca domowa z lekcji {course.lastLessonNo}</p>}
        </div>
      )}
    </aside>
  )
}
