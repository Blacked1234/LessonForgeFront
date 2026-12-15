import type { ReactNode } from 'react'
import type { ReserveTask, Stage } from '../../api/types'
import ui from '../../ui/ui.module.css'
import lesson from '../Lesson.module.css'
import { stageAnchor, stageName } from '../stageColors'
import styles from './Edit.module.css'

function Steps({ steps, onChange }: { steps: string[]; onChange: (s: string[]) => void }) {
  const move = (i: number, by: number) => {
    const next = [...steps]
    const [item] = next.splice(i, 1)
    next.splice(i + by, 0, item)
    onChange(next)
  }
  return (
    <div role="group" aria-label="Kroki">
      <div className={styles.podpis} aria-hidden="true">Kroki</div>
      {steps.map((s, i) => (
        <div key={i} className={styles.krok}>
          <textarea aria-label={`Krok ${i + 1}`} rows={2} value={s} onChange={(e) => onChange(steps.map((x, j) => (j === i ? e.target.value : x)))} />
          <span>
            <button type="button" className={styles.ikona} aria-label={`Przesuń krok ${i + 1} wyżej`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
            <button type="button" className={styles.ikona} aria-label={`Przesuń krok ${i + 1} niżej`} disabled={i === steps.length - 1} onClick={() => move(i, 1)}>↓</button>
            <button type="button" className={styles.ikona} aria-label={`Usuń krok ${i + 1}`} onClick={() => onChange(steps.filter((_, j) => j !== i))}>×</button>
          </span>
        </div>
      ))}
      <button type="button" className={ui.link} onClick={() => onChange([...steps, ''])}>+ dodaj krok</button>
      <span className={styles.podpowiedz}>**słowo** w gwiazdkach będzie pogrubione</span>
    </div>
  )
}

type Common = { onSave: () => void; onCancel: () => void; saving: boolean; blocked?: string; errors: string[] }

function Actions({ onSave, onCancel, saving, blocked, errors, label }: Common & { label: string }) {
  return (
    <>
      {blocked && <p className={ui.bladPola} role="status">{blocked}</p>}
      {errors.length > 0 && <ul className={styles.bledy} role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      <div className={styles.akcje}>
        <button type="button" className={ui.link} onClick={onCancel}>Anuluj</button>
        <button type="button" className={ui.przycisk} disabled={saving || !!blocked} onClick={onSave}>{label}</button>
      </div>
    </>
  )
}

function Frame({ anchor, minutes, onMinutes, caption, reserve, children }: {
  anchor: string; minutes: number; onMinutes: (n: number) => void; caption: ReactNode; reserve?: boolean; children: ReactNode
}) {
  return (
    <section id={anchor} className={`${lesson.etap} ${styles.edycja} ${reserve ? lesson.rezerwa : ''}`}>
      <div className={lesson.czas}>
        <input className={styles.minuty} type="number" min={1} max={120} aria-label="Minuty" value={minutes} onChange={(e) => onMinutes(Number(e.target.value))} /> min
        <small>{caption}</small>
      </div>
      <div className={lesson.tresc}>{children}</div>
    </section>
  )
}

/** Edycja etapu na miejscu. */
export function StageEditor({ value, onChange, ...actions }: Common & { value: Stage; onChange: (s: Stage) => void }) {
  const set = <K extends keyof Stage>(k: K, v: Stage[K]) => onChange({ ...value, [k]: v })
  const text = (k: 'teacherScript' | 'studentTask' | 'answerKey' | 'differentiation', label: string) => (
    <label>{label}<textarea rows={2} value={value[k] ?? ''} onChange={(e) => set(k, e.target.value || null)} /></label>
  )
  return (
    <Frame anchor={stageAnchor(value.key)} minutes={value.durationMin} onMinutes={(n) => set('durationMin', n)} caption={stageName[value.key]}>
      <label>Tytuł etapu<input value={value.title} onChange={(e) => set('title', e.target.value)} /></label>
      {value.aim && <label>Cel<input value={value.aim} onChange={(e) => set('aim', e.target.value)} /></label>}
      <label>Forma pracy<input value={value.interaction} onChange={(e) => set('interaction', e.target.value)} /></label>
      <Steps steps={value.teacherSteps} onChange={(s) => set('teacherSteps', s)} />
      {text('teacherScript', 'Powiedz')}
      {text('studentTask', 'Karta ucznia')}
      {value.answerKey && text('answerKey', 'Klucz')}
      {text('differentiation', 'Różnicowanie')}
      <Actions {...actions} label="Zapisz etap" />
    </Frame>
  )
}

/** Edycja zadania rezerwowego. */
export function ReserveEditor({ value, onChange, ...actions }: Common & { value: ReserveTask; onChange: (r: ReserveTask) => void }) {
  const set = <K extends keyof ReserveTask>(k: K, v: ReserveTask[K]) => onChange({ ...value, [k]: v })
  return (
    <Frame anchor={stageAnchor('RESERVE')} minutes={value.durationMin} onMinutes={(n) => set('durationMin', n)} caption="Rezerwa" reserve>
      <label>Tytuł zadania<input value={value.title} onChange={(e) => set('title', e.target.value)} /></label>
      {value.aim && <label>Cel<input value={value.aim} onChange={(e) => set('aim', e.target.value)} /></label>}
      <Steps steps={value.teacherSteps} onChange={(s) => set('teacherSteps', s)} />
      <Actions {...actions} label="Zapisz zadanie" />
    </Frame>
  )
}
