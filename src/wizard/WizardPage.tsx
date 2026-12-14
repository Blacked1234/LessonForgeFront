import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import type { CourseResponse, CreateLessonRequest, MaterialResponse } from '../api/types'
import { useCourses } from '../courses/useCourses'
import { materialsListKey } from '../materials/useUpload'
import { useUsage, usageKey } from '../quota/useUsage'
import { PlanSheet } from './PlanSheet'
import { StepCourse } from './StepCourse'
import { StepDetails } from './StepDetails'
import { StepMaterials } from './StepMaterials'
import styles from './Wizard.module.css'
import { clearWizard, emptyWizard, loadWizard, saveWizard, type WizardDetails, type WizardState } from './wizardState'

function initialState(courseParam: string | null): WizardState {
  const stored = loadWizard()
  if (courseParam && stored.courseId !== courseParam) return { ...emptyWizard(), step: 2, mode: 'course', courseId: courseParam }
  return stored
}

/** Kreator nowej lekcji: grupa → materiały → zajęcia; kartka planu po prawej. */
export function WizardPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [state, setState] = useState<WizardState>(() => initialState(params.get('kurs')))
  const courses = useCourses()
  const usage = useUsage().data
  const files = useQuery({ queryKey: materialsListKey, queryFn: () => apiFetch<MaterialResponse[]>('/api/materials') })
  const course = courses.data?.find((c) => c.id === state.courseId)
  const courseDetail = useQuery({
    queryKey: ['course', state.courseId],
    queryFn: () => apiFetch<CourseResponse>(`/api/courses/${state.courseId}`),
    enabled: !!state.courseId,
  }).data

  useEffect(() => saveWizard(state), [state])
  const patch = useCallback((change: Partial<WizardState>) => setState((s) => ({ ...s, ...change })), [])
  const patchDetails = useCallback((change: Partial<WizardDetails>) => setState((s) => ({ ...s, details: { ...s.details, ...change } })), [])

  const sending = useRef(false)
  const create = useMutation({
    mutationFn: (body: CreateLessonRequest) => apiFetch<{ id: string }>('/api/lessons', { method: 'POST', json: body }),
    onSuccess: ({ id }) => {
      clearWizard()
      void queryClient.invalidateQueries({ queryKey: usageKey })
      void queryClient.invalidateQueries({ queryKey: ['lessons'] })
      void queryClient.invalidateQueries({ queryKey: ['courses'] })
      void queryClient.invalidateQueries({ queryKey: ['course'] })
      navigate(`/lekcje/${id}`)
    },
    onSettled: () => { sending.current = false },
  })

  function submit() {
    if (sending.current) return // podwójne kliknięcie: jedno żądanie, jedno zużycie limitu
    const d = state.details
    const language = course?.language ?? d.language
    const cefrLevel = course?.cefrLevel ?? d.cefrLevel
    if (!language || !cefrLevel) return
    sending.current = true
    create.mutate({
      courseId: state.mode === 'course' ? state.courseId : null,
      language, cefrLevel, lessonType: d.lessonType,
      durationMin: d.durationMin ?? course?.defaultDurationMin ?? 60,
      scriptLanguage: d.scriptLanguage,
      audience: state.mode === 'single' ? (d.audience ?? { oneToOne: false }) : (courseDetail?.audience ?? { oneToOne: false }),
      learnerGoal: d.learnerGoal,
      topic: d.topic || null,
      grammarFocus: d.grammarFocus, vocabFocus: d.vocabFocus,
      materials: state.materials,
    })
  }

  const steps = ['Dla kogo', 'Materiały', 'Zajęcia']
  return (
    <main className={styles.kreator}>
      <div>
        <ol className={styles.kroki}>
          {steps.map((s, i) => (
            <li key={s} aria-current={state.step === i + 1 ? 'step' : undefined} className={state.step > i + 1 ? styles.zrobione : undefined}>
              <b>{i + 1}</b>{s}
            </li>
          ))}
        </ol>
        {state.step === 1 && (
          <StepCourse courses={courses.data ?? []} state={state} onChange={patch}
            onNext={() => patch({ step: 2 })} onCancel={() => { clearWizard(); navigate('/pulpit') }} />
        )}
        {state.step === 2 && (
          <StepMaterials picks={state.materials} onChange={(materials) => patch({ materials })}
            onBack={() => patch({ step: 1 })} onNext={() => patch({ step: 3 })} onSkip={() => patch({ materials: [], step: 3 })} />
        )}
        {state.step === 3 && (
          <StepDetails course={course} single={state.mode === 'single'} picks={state.materials} details={state.details} usage={usage}
            onChange={patchDetails} onBack={() => patch({ step: 2 })} onSubmit={submit} submitting={create.isPending}
            submitError={create.error instanceof ApiError ? create.error.detail : undefined}
            fieldErrors={create.error instanceof ApiError ? (create.error.errors as Record<string, string>) : undefined} />
        )}
      </div>
      <PlanSheet state={state} course={course} courseDetail={courseDetail} files={files.data ?? []} />
    </main>
  )
}
