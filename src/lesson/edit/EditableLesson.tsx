import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { apiFetch, pushUnauthenticatedHandler } from '../../api/client'
import { ApiError } from '../../api/errors'
import type { CourseSummary, JobSummary, LessonResponse, Stage } from '../../api/types'
import { usageKey, useUsage } from '../../quota/useUsage'
import ui from '../../ui/ui.module.css'
import { AnswerKey, Handout, LessonView, Notes, ReserveCard, StageCard } from '../LessonView'
import { stageName } from '../stageColors'
import { lessonKey } from '../useLessonPolling'
import styles from './Edit.module.css'
import { HandoutEditor, NotesEditor } from './PanelEditors'
import { RegeneratePopover } from './RegeneratePopover'
import { ReloginDialog } from './ReloginDialog'
import { ReserveEditor, StageEditor } from './StageEditor'
import { TimeBar } from './TimeBar'
import { timeSum } from './timeSum'
import { UnsavedGuard } from './UnsavedGuard'
import { useLessonDraft, type SectionKey } from './useLessonDraft'

const finished = (s?: JobSummary['status']) => s === 'SUCCEEDED' || s === 'FAILED'
const messages = (e: ApiError) => (Array.isArray(e.errors) ? (e.errors as string[]) : Object.values(e.errors)).filter(Boolean)

/** Gotowa lekcja z edycją etapów, karty, notatek i poprawkami AI. */
export function EditableLesson({ lesson, course, fetchedAt }: { lesson: LessonResponse; course?: CourseSummary; fetchedAt: number }) {
  const queryClient = useQueryClient()
  const usage = useUsage().data
  const draft = useLessonDraft(lesson)
  const [saving, setSaving] = useState<SectionKey>()
  const [errors, setErrors] = useState<Partial<Record<SectionKey, string[]>>>({})
  const [relogin, setRelogin] = useState(false)
  const [retry, setRetry] = useState<SectionKey>()
  const [pending, setPending] = useState<{ key: string; jobId: string; at: number }>()

  // Sesja wygasła w edytorze: okno logowania zamiast przejścia na inną stronę (zmiany zostają).
  useEffect(() => pushUnauthenticatedHandler(() => setRelogin(true)), [])

  const job = lesson.latestJob
  const jobDone = !!job && finished(job.status)
  useEffect(() => {
    if (pending && jobDone && (job?.id === pending.jobId || fetchedAt > pending.at + 1000)) setPending(undefined)
  }, [pending, jobDone, job?.id, fetchedAt])

  const runningKey = job && job.scope === 'SECTION' && !finished(job.status) ? job.sectionKey : undefined
  const busy = (key: string) => pending?.key === key || runningKey === key
  const anyBusy = !!pending || !!runningKey
  const jobError = (key: string) => (job?.scope === 'SECTION' && job.status === 'FAILED' && job.sectionKey === key ? job.error : undefined)

  const { content, editing } = draft
  const stagesWithEdits: Stage[] = content.stages.map((s) => (editing[s.key] as Stage | undefined) ?? s)
  const sum = timeSum(stagesWithEdits, lesson.durationMin)
  const limit = usage?.limits.sectionRegensPerLesson
  const remaining = limit === undefined ? 0 : Math.max(limit - lesson.sectionRegensUsed, 0)

  async function save(key: SectionKey) {
    setSaving(key)
    setErrors((e) => ({ ...e, [key]: undefined }))
    try {
      await draft.saveSection(key, { refreshBase: anyBusy })
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setRetry(key)
      else {
        const list = e instanceof ApiError ? messages(e) : []
        setErrors((x) => ({ ...x, [key]: list.length ? list : [e instanceof ApiError ? e.detail : 'Nie udało się zapisać.'] }))
      }
    } finally {
      setSaving(undefined)
    }
  }

  async function regenerate(key: string, note: string): Promise<string | undefined> {
    try {
      const created = await apiFetch<JobSummary>(`/api/lessons/${lesson.id}/stages/${key}/regenerate`, { method: 'POST', json: { note: note || null } })
      setPending({ key, jobId: created.id, at: Date.now() })
      void queryClient.invalidateQueries({ queryKey: lessonKey(lesson.id) })
      void queryClient.invalidateQueries({ queryKey: usageKey })
      return undefined
    } catch (e) {
      return e instanceof ApiError ? e.detail : 'Nie udało się uruchomić poprawki. Spróbuj ponownie.'
    }
  }

  const common = (key: SectionKey) => ({
    onSave: () => void save(key), onCancel: () => { draft.cancelEdit(key); setErrors((e) => ({ ...e, [key]: undefined })) },
    saving: saving === key, errors: errors[key] ?? [],
  })
  const minutesBlocked = sum.ok ? undefined : `Etapy trwają ${sum.total} min, a lekcja ${lesson.durationMin} min. Popraw minuty, żeby zapisać.`

  const renderStage = (s: Stage) => {
    const edit = editing[s.key] as Stage | undefined
    if (edit) return <StageEditor value={edit} onChange={(v) => draft.updateEdit(s.key, v)} blocked={minutesBlocked} {...common(s.key)} />
    const error = jobError(s.key)
    return (
      <StageCard stage={s} tools={
        <>
          <div className={styles.narzedzia}>
            <button type="button" disabled={busy(s.key)} onClick={() => draft.startEdit(s.key)}>Edytuj</button>
            <RegeneratePopover label="Wygeneruj od nowa" title={`Nowa wersja etapu ${stageName[s.key]}`} note={`Czas etapu (${s.durationMin} min) zostanie ten sam.`}
              remaining={remaining} disabled={anyBusy} onSubmit={(note) => regenerate(s.key, note)} />
          </div>
          {busy(s.key) && <span className={styles.trwa} role="status">Przygotowuję nową wersję…</span>}
          {error && !busy(s.key) && <p className={ui.bladPola}>{error}</p>}
        </>
      } />
    )
  }

  const renderReserve = () => {
    const edit = editing.RESERVE_TASK
    if (edit) return <ReserveEditor value={edit} onChange={(v) => draft.updateEdit('RESERVE_TASK', v)} {...common('RESERVE_TASK')} />
    return (
      <ReserveCard task={content.reserveTask} tools={
        <>
          <div className={styles.narzedzia}>
            <button type="button" disabled={busy('RESERVE_TASK')} onClick={() => draft.startEdit('RESERVE_TASK')}>Edytuj</button>
            <RegeneratePopover label="Wymień zadanie" title="Nowe zadanie rezerwowe" note="Dostaniesz inne zadanie na 5–10 minut z tym samym celem."
              remaining={remaining} disabled={anyBusy} onSubmit={(note) => regenerate('RESERVE_TASK', note)} />
          </div>
          {busy('RESERVE_TASK') && <span className={styles.trwa} role="status">Przygotowuję nową wersję…</span>}
          {jobError('RESERVE_TASK') && !busy('RESERVE_TASK') && <p className={ui.bladPola}>{jobError('RESERVE_TASK')}</p>}
        </>
      } />
    )
  }

  const editButton = (key: SectionKey, label: string) => (
    <div className={styles.gora}><button type="button" className={ui.cichy} onClick={() => draft.startEdit(key)}>{label}</button></div>
  )

  return (
    <>
      <LessonView
        lesson={lesson} content={content} course={course}
        beforeScript={<TimeBar sum={sum} durationMin={lesson.durationMin} />}
        renderStage={renderStage} renderReserve={renderReserve}
        panels={{
          handout: editing.HANDOUT
            ? <HandoutEditor value={editing.HANDOUT} onChange={(v) => draft.updateEdit('HANDOUT', v)} {...common('HANDOUT')} />
            : <>{editButton('HANDOUT', 'Edytuj kartę')}<Handout content={content} /></>,
          key: <><AnswerKey content={content} /><p className={ui.male} style={{ padding: '0 28px' }}>Odpowiedzi poprawisz razem z zadaniami w widoku Karta ucznia.</p></>,
          notes: editing.NOTES
            ? <NotesEditor value={editing.NOTES} onChange={(v) => draft.updateEdit('NOTES', v)} {...common('NOTES')} />
            : <>{editButton('NOTES', 'Edytuj notatki')}<Notes content={content} /></>,
        }}
        headerExtra={
          <>
            <span className={`${styles.stan} ${draft.dirty ? styles.niezapisane : ''}`} role="status">{draft.dirty ? 'Niezapisane zmiany' : 'Zapisano'}</span>
            {limit !== undefined && <span className={styles.licznik}>Poprawki: {lesson.sectionRegensUsed} z {limit}</span>}
          </>
        }
      />
      <UnsavedGuard dirty={draft.dirty} />
      <ReloginDialog open={relogin} onClose={() => setRelogin(false)}
        onLoggedIn={() => {
          setRelogin(false)
          void queryClient.invalidateQueries({ queryKey: ['me'] })
          if (retry) { const key = retry; setRetry(undefined); void save(key) }
        }} />
    </>
  )
}
