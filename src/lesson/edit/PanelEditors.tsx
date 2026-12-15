import type { LessonContent } from '../../api/types'
import ui from '../../ui/ui.module.css'
import { BlockEditor } from './BlockEditor'
import styles from './Edit.module.css'
import type { HandoutDraft } from './useLessonDraft'

const lines = (text: string) => text.split('\n').map((s) => s.trim()).filter(Boolean)

function PanelActions({ label, onSave, onCancel, saving, errors }: { label: string; onSave: () => void; onCancel: () => void; saving: boolean; errors: string[] }) {
  return (
    <>
      {errors.length > 0 && <ul className={styles.bledy} role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      <div className={styles.akcje}>
        <button type="button" className={ui.link} onClick={onCancel}>Anuluj</button>
        <button type="button" className={ui.przycisk} disabled={saving} onClick={onSave}>{label}</button>
      </div>
    </>
  )
}

/** Karta ucznia i klucz: polecenia, zadania (po jednym w wierszu), odpowiedzi i praca domowa. */
export function HandoutEditor({ value, onChange, ...actions }: {
  value: HandoutDraft; onChange: (v: HandoutDraft) => void; onSave: () => void; onCancel: () => void; saving: boolean; errors: string[]
}) {
  const h = value.studentHandout
  const setExercise = (i: number, change: Partial<(typeof h.exercises)[number]>) =>
    onChange({ ...value, studentHandout: { ...h, exercises: h.exercises.map((e, j) => (j === i ? { ...e, ...change } : e)) } })
  return (
    <div className={styles.pola}>
      <h2>Karta ucznia i klucz</h2>
      <p className={ui.male}>Zadania i odpowiedzi: po jednym w wierszu. Odpowiedzi trafiają tylko do klucza.</p>
      <label>Tytuł karty<input value={h.title} onChange={(e) => onChange({ ...value, studentHandout: { ...h, title: e.target.value } })} /></label>
      {h.exercises.map((ex, i) => (
        <div key={i} className={styles.zadanieEdycja}>
          {ex.title != null && <label>{`Tytuł ćwiczenia ${i + 1}`}<input value={ex.title} onChange={(e) => setExercise(i, { title: e.target.value })} /></label>}
          <label>{`Polecenie ćwiczenia ${i + 1}`}<input value={ex.instruction} onChange={(e) => setExercise(i, { instruction: e.target.value })} /></label>
          {ex.blocks.map((b, j) => (
            <BlockEditor key={j} name={`ćwiczenie ${i + 1}`} value={b} onChange={(nb) => setExercise(i, { blocks: ex.blocks.map((x, k) => (k === j ? nb : x)) })} />
          ))}
          {(ex.items.length > 0 || ex.blocks.length === 0) && <label>{`Zadania ćwiczenia ${i + 1}`}<textarea rows={4} defaultValue={ex.items.join('\n')} onChange={(e) => setExercise(i, { items: lines(e.target.value) })} /></label>}
          <label>{`Odpowiedzi ćwiczenia ${i + 1}`}<textarea rows={3} defaultValue={ex.answerKey.join('\n')} onChange={(e) => setExercise(i, { answerKey: lines(e.target.value) })} /></label>
        </div>
      ))}
      {value.cards.length > 0 && (
        <div className={styles.zadanieEdycja}>
          <p className={ui.male}>Karty do wycięcia (dla Ciebie, na końcu planu). Pierwszy wiersz to nagłówek karty.</p>
          {value.cards.map((c, i) => (
            <label key={i}>{`Karta ${i + 1}`}<textarea rows={3} defaultValue={[c.title, ...c.lines].join('\n')}
              onChange={(e) => { const [title = '', ...rest] = lines(e.target.value); onChange({ ...value, cards: value.cards.map((x, j) => (j === i ? { ...x, title, lines: rest } : x)) }) }} /></label>
          ))}
        </div>
      )}
      <label>Praca domowa<textarea rows={3} value={value.homework.task} onChange={(e) => onChange({ ...value, homework: { ...value.homework, task: e.target.value } })} /></label>
      <PanelActions label="Zapisz kartę" {...actions} />
    </div>
  )
}

/** Notatki dla lektora: typowe trudności i reakcje. */
export function NotesEditor({ value, onChange, ...actions }: {
  value: LessonContent['teacherNotes']; onChange: (v: LessonContent['teacherNotes']) => void; onSave: () => void; onCancel: () => void; saving: boolean; errors: string[]
}) {
  const rows = value.anticipatedProblems
  const set = (i: number, change: Partial<(typeof rows)[number]>) => onChange({ anticipatedProblems: rows.map((r, j) => (j === i ? { ...r, ...change } : r)) })
  return (
    <div className={styles.pola}>
      <h2>Notatki dla lektora</h2>
      {rows.map((r, i) => (
        <div key={i}>
          <label>{`Trudność ${i + 1}`}<textarea rows={2} value={r.problem} onChange={(e) => set(i, { problem: e.target.value })} /></label>
          <label>{`Reakcja ${i + 1}`}<textarea rows={2} value={r.response} onChange={(e) => set(i, { response: e.target.value })} /></label>
          <button type="button" className={ui.link} onClick={() => onChange({ anticipatedProblems: rows.filter((_, j) => j !== i) })}>usuń trudność {i + 1}</button>
        </div>
      ))}
      <button type="button" className={ui.link} onClick={() => onChange({ anticipatedProblems: [...rows, { problem: '', response: '' }] })}>+ dodaj trudność</button>
      <PanelActions label="Zapisz notatki" {...actions} />
    </div>
  )
}
