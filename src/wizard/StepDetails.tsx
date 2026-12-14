import { useEffect, useRef, useState } from 'react'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import type { BriefSuggestion, CourseSummary, CreateLessonRequest, UsageResponse } from '../api/types'
import { goalName, languageName } from '../common/labels'
import { fullDate } from '../common/relativeDate'
import ui from '../ui/ui.module.css'
import styles from './Wizard.module.css'
import { materialsKey, type MaterialPick, type WizardDetails } from './wizardState'

const types: Array<[CreateLessonRequest['lessonType'], string]> = [
  ['GRAMMAR', 'Gramatyka'], ['VOCABULARY', 'Słownictwo'], ['SPEAKING', 'Mówienie'], ['READING', 'Czytanie'],
  ['LISTENING', 'Słuchanie'], ['WRITING', 'Pisanie'], ['EXAM_PREP', 'Egzamin'], ['MIXED', 'Mieszana'],
]
const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
// Gramatyka: opisy struktur same zawierają przecinki („have/has + past participle, pytania…”), więc średnik.
// Słownictwo: pojedyncze słowa, więc wystarczy przecinek albo średnik.
const list = (text: string, separator: RegExp) => text.split(separator).map((s) => s.trim()).filter(Boolean)
const GRAMMAR = /;/
const VOCABULARY = /[;,]/

/** Komunikaty dla pól odrzuconych przez serwer (limity jak w CreateLessonRequest). */
const fieldMessages: Record<string, string> = {
  grammarFocus: 'Najwyżej 10 struktur gramatycznych.',
  vocabFocus: 'Najwyżej 30 słów.',
  topic: 'Temat może mieć najwyżej 200 znaków.',
}

/** Krok 3: szczegóły zajęć z podpowiedziami z materiałów; przycisk pokazuje zużycie limitu. */
export function StepDetails({ course, single, picks, details, usage, onChange, onBack, onSubmit, submitting, submitError, fieldErrors = {} }: {
  course?: CourseSummary; single: boolean; picks: MaterialPick[]; details: WizardDetails; usage?: UsageResponse
  onChange: (d: Partial<WizardDetails>) => void; onBack: () => void; onSubmit: () => void; submitting: boolean; submitError?: string; fieldErrors?: Record<string, string>
}) {
  const [suggesting, setSuggesting] = useState(false)
  const [suggestError, setSuggestError] = useState<string>()
  const [grammarText, setGrammarText] = useState(details.grammarFocus.join('; '))
  const [vocabText, setVocabText] = useState(details.vocabFocus.join(', '))
  const requested = useRef<string>(undefined)
  const typed = useRef({ topic: '', grammar: '', vocab: '' })
  useEffect(() => { typed.current = { topic: details.topic, grammar: grammarText, vocab: vocabText } })

  useEffect(() => {
    const key = materialsKey(picks)
    if (!picks.length || details.analyzedFor === key || requested.current === key) return
    requested.current = key
    setSuggesting(true)
    const before = typed.current
    apiFetch<BriefSuggestion>('/api/materials/analyze', { method: 'POST', json: { items: picks } })
      .then((s) => {
        // pola zmienione w czasie czekania zostają takie, jak wpisał je lektor
        const now = typed.current
        const grammar = now.grammar === before.grammar
        const vocab = now.vocab === before.vocab
        if (grammar) setGrammarText(s.grammar.join('; '))
        if (vocab) setVocabText(s.vocabulary.join(', '))
        onChange({
          analyzedFor: key,
          ...(now.topic === before.topic ? { topic: s.topic } : {}),
          ...(grammar ? { grammarFocus: s.grammar } : {}),
          ...(vocab ? { vocabFocus: s.vocabulary } : {}),
          ...(single && !details.language && s.language ? { language: s.language } : {}),
          ...(single && !details.cefrLevel && s.cefrLevel ? { cefrLevel: s.cefrLevel } : {}),
          ...(s.lessonType ? { lessonType: s.lessonType } : {}),
        })
      })
      .catch((e) => { setSuggestError(e instanceof ApiError ? e.detail : 'Podpowiedzi są chwilowo niedostępne.'); onChange({ analyzedFor: key }) })
      .finally(() => setSuggesting(false))
  }, [picks, details.analyzedFor, details.language, details.cefrLevel, single, onChange])

  const audience = details.audience ?? { oneToOne: false }
  const language = course?.language ?? details.language
  const duration = details.durationMin ?? course?.defaultDurationMin ?? 60
  const remaining = usage ? usage.lessons.limit - usage.lessons.used : undefined
  const noQuota = remaining !== undefined && remaining <= 0
  const goalKind = details.learnerGoal?.kind ?? ''

  return (
    <>
      <h1>Jaka to będzie lekcja?</h1>
      {suggesting && <p className={styles.podpowiedz} role="status">Czytam materiały i przygotowuję podpowiedzi…</p>}
      {!suggesting && details.analyzedFor && !suggestError && picks.length > 0 && (
        <p className={styles.podpowiedz}>Na podstawie materiałów proponujemy temat, gramatykę i słownictwo. Popraw, jeśli trzeba.</p>
      )}
      {suggestError && <p className={styles.podpowiedz} role="status">{suggestError} Wypełnij pola ręcznie.</p>}

      <div className={styles.formularz}>
        {single && (
          <>
            <div className={ui.pole}><label htmlFor="l-jezyk">Język nauczany</label>
              <select id="l-jezyk" value={details.language ?? ''} onChange={(e) => onChange({ language: e.target.value as WizardDetails['language'] })}>
                <option value="" disabled>wybierz</option>
                {Object.entries(languageName).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></div>
            <div className={ui.pole}><label htmlFor="l-poziom">Poziom</label>
              <select id="l-poziom" value={details.cefrLevel ?? ''} onChange={(e) => onChange({ cefrLevel: e.target.value as WizardDetails['cefrLevel'] })}>
                <option value="" disabled>wybierz</option>
                {levels.map((l) => <option key={l}>{l}</option>)}
              </select></div>
            <div className={ui.pole}><label htmlFor="l-grupa">Grupa</label>
              <select id="l-grupa" value={details.audience?.ageGroup ?? ''} onChange={(e) => onChange({ audience: { ...audience, ageGroup: (e.target.value || null) as never } })}>
                <option value="">bez szczegółów</option><option value="ADULTS">dorośli</option><option value="TEENS">młodzież</option><option value="CHILDREN">dzieci</option>
              </select></div>
            <div className={ui.pole}><label htmlFor="l-osoby">Liczba osób</label>
              <input id="l-osoby" type="number" min={1} max={40} value={details.audience?.groupSize ?? ''}
                onChange={(e) => onChange({ audience: { ...audience, groupSize: e.target.value ? Number(e.target.value) : null, oneToOne: e.target.value === '1' } })} /></div>
            <div className={ui.pole}><label htmlFor="l-forma">Forma</label>
              <select id="l-forma" value={details.audience?.mode ?? ''} onChange={(e) => onChange({ audience: { ...audience, mode: (e.target.value || null) as never } })}>
                <option value="">bez szczegółów</option><option value="IN_PERSON">stacjonarnie</option><option value="ONLINE">online</option>
              </select></div>
          </>
        )}
        <div className={`${ui.pole} ${styles.szer}`}><label htmlFor="l-temat">Temat</label>
          <input id="l-temat" aria-invalid={fieldErrors.topic ? 'true' : undefined} value={details.topic} onChange={(e) => onChange({ topic: e.target.value })} placeholder="np. Have you ever…? Podróże" />
          {fieldErrors.topic && <span className={ui.bladPola}>{fieldMessages.topic}</span>}</div>
        <div className={ui.pole}><label htmlFor="l-gram">Gramatyka</label>
          <input id="l-gram" value={grammarText} aria-invalid={fieldErrors.grammarFocus ? 'true' : undefined} aria-describedby={fieldErrors.grammarFocus ? 'l-gram-blad' : undefined}
            onChange={(e) => { setGrammarText(e.target.value); onChange({ grammarFocus: list(e.target.value, GRAMMAR) }) }} placeholder="oddziel średnikami" />
          {fieldErrors.grammarFocus && <span id="l-gram-blad" className={ui.bladPola}>{fieldMessages.grammarFocus}</span>}</div>
        <div className={ui.pole}><label htmlFor="l-slow">Słownictwo</label>
          <input id="l-slow" value={vocabText} aria-invalid={fieldErrors.vocabFocus ? 'true' : undefined} aria-describedby={fieldErrors.vocabFocus ? 'l-slow-blad' : undefined}
            onChange={(e) => { setVocabText(e.target.value); onChange({ vocabFocus: list(e.target.value, VOCABULARY) }) }} placeholder="oddziel przecinkami" />
          {fieldErrors.vocabFocus && <span id="l-slow-blad" className={ui.bladPola}>{fieldMessages.vocabFocus}</span>}</div>
        <fieldset className={`${styles.chips} ${styles.szer}`}><legend>Typ lekcji</legend>
          {types.map(([value, label]) => (
            <label key={value}><input type="radio" name="typ" checked={details.lessonType === value} onChange={() => onChange({ lessonType: value })} />{label}</label>
          ))}
        </fieldset>
        <fieldset className={styles.chips}><legend>Czas (min)</legend>
          {[45, 60, 90].map((m) => (
            <label key={m}><input type="radio" name="czas" checked={duration === m} onChange={() => onChange({ durationMin: m })} />{m}</label>
          ))}
          <label><input type="radio" name="czas" checked={![45, 60, 90].includes(duration)} onChange={() => onChange({ durationMin: 75 })} />inny</label>
          {![45, 60, 90].includes(duration) && (
            <input aria-label="Czas w minutach" type="number" min={20} max={180} value={duration} style={{ width: 70 }}
              onChange={(e) => onChange({ durationMin: Number(e.target.value) })} />
          )}
        </fieldset>
        <fieldset className={styles.chips}><legend>Język skryptu</legend>
          <label><input type="radio" name="skrypt" checked={details.scriptLanguage === 'PL'} onChange={() => onChange({ scriptLanguage: 'PL' })} />Polski</label>
          <label><input type="radio" name="skrypt" checked={details.scriptLanguage === 'TARGET'} onChange={() => onChange({ scriptLanguage: 'TARGET' })} />{language ? languageName[language] : 'Nauczany'}</label>
          <span className={ui.male}>Karta ucznia zawsze w języku nauczanym.</span>
        </fieldset>
        <div className={`${ui.pole} ${styles.szer}`}><label htmlFor="l-cel">Cel kursantów na tę lekcję</label>
          <select id="l-cel" value={goalKind} onChange={(e) => onChange({ learnerGoal: e.target.value ? { kind: e.target.value as never } : null })}>
            <option value="">{course ? `Jak w kursie (${goalName[course.learnerGoal.kind]})` : 'Ogólna komunikacja'}</option>
            {Object.entries(goalName).filter(([k]) => course || k !== 'GENERAL').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></div>
      </div>

      {submitError && <p role="alert" className={ui.komunikat}>{submitError}</p>}
      <div className={styles.dalej}>
        <button type="button" className={ui.link} onClick={onBack}>Wstecz</button>
        <span>
          {noQuota ? (
            <span className={ui.male}>Wykorzystano limit lekcji.{usage?.lessons.nextSlotAt ? ` Kolejną lekcję przygotujesz od ${fullDate(usage.lessons.nextSlotAt)}.` : ''}</span>
          ) : single && (!details.language || !details.cefrLevel) ? (
            <span className={ui.male}>Wybierz język i poziom.</span>
          ) : remaining !== undefined && (
            <span className={ui.male}>Zużyje 1 z {remaining} {remaining === 1 ? 'pozostałej lekcji' : 'pozostałych lekcji'}</span>
          )}
          <button type="button" className={ui.przycisk} onClick={onSubmit}
            disabled={submitting || noQuota || (single && (!details.language || !details.cefrLevel))}>Przygotuj lekcję</button>
        </span>
      </div>
    </>
  )
}
