import * as ToggleGroup from '@radix-ui/react-toggle-group'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { CourseSummary, LessonContent, LessonResponse, Stage } from '../api/types'
import { languageName } from '../common/labels'
import handout from './Handout.module.css'
import { BlockView, CutOutCards, TabMark } from './HandoutBlocks'
import styles from './Lesson.module.css'
import { PrintMenu } from './PrintMenu'
import { RichText } from './RichText'
import { stageAnchor, stageColor, stageName } from './stageColors'
import { StageTabs } from './StageTabs'

export type Panel = 'script' | 'handout' | 'key' | 'notes'

/** Podgląd etapu tylko do czytania (edytowalny podstawia renderStage). */
export function StageCard({ stage, tools }: { stage: Stage; tools?: ReactNode }) {
  const color = stageColor(stage.key)
  const form = [stage.interaction, stage.studentTask].filter(Boolean).join(' · ')
  return (
    <section id={stageAnchor(stage.key)} className={styles.etap} data-tools={tools ? '' : undefined} aria-labelledby={`${stageAnchor(stage.key)}-t`}>
      <div className={styles.czas}><b>{stage.durationMin}</b> min<span className={`${styles.znak} ${color ? styles[color] : ''}`}>{stageName[stage.key]}</span></div>
      <div className={styles.tresc}>
        <h3 id={`${stageAnchor(stage.key)}-t`}>{stage.title}</h3>
        {form && <p className={styles.cel}>{form}</p>}
        {stage.aim && <p className={styles.cel}>Cel: {stage.aim}</p>}
        <ol>{stage.teacherSteps.map((s, i) => <li key={i}><RichText text={s} /></li>)}</ol>
        {stage.teacherScript && <p className={styles.say}><RichText text={stage.teacherScript} /></p>}
        {stage.answerKey && <p className={styles.dodatek}><b>Klucz:</b> {stage.answerKey}</p>}
        {stage.differentiation && <p className={styles.dodatek}><b>Różnicowanie:</b> <RichText text={stage.differentiation} /></p>}
        {tools}
      </div>
    </section>
  )
}

/** Zadanie rezerwowe tylko do czytania. */
export function ReserveCard({ task, tools }: { task: LessonContent['reserveTask']; tools?: ReactNode }) {
  return (
    <section id={stageAnchor('RESERVE')} className={`${styles.etap} ${styles.rezerwa}`} data-tools={tools ? '' : undefined}>
      <div className={styles.czas}><b>{task.durationMin}</b> min<span className={styles.znak}>Rezerwa</span></div>
      <div className={styles.tresc}>
        <h3>Zadanie rezerwowe: {task.title}</h3>
        <p className={styles.cel}>gdy zostanie czas{task.aim && ` · cel: ${task.aim}`}</p>
        <ol>{task.teacherSteps.map((s, i) => <li key={i}><RichText text={s} /></li>)}</ol>
        {tools}
      </div>
    </section>
  )
}

function Script({ content, oneToOne, renderStage, renderReserve }: {
  content: LessonContent; oneToOne: boolean; renderStage: (s: Stage) => ReactNode; renderReserve?: () => ReactNode
}) {
  const modern = content.format >= 2
  return (
    <>
      {content.warnings.map((w) => <p key={w} className={styles.ostrzezenie}>{w}</p>)}
      <section id={stageAnchor('CELE')} className={styles.cele}>
        <h2>Cele lekcji</h2>
        {modern ? (
          <><p>W czasie lekcji {oneToOne ? 'uczeń' : 'uczniowie'}:</p><ul>{content.meta.objectives.map((o, i) => <li key={i}><RichText text={o.canDo} /></li>)}</ul></>
        ) : (
          <ol>{content.meta.objectives.map((o, i) => (
            <li key={i}>{o.canDo}, <b>{o.criterion}</b> <span>· sprawdzisz: {stageName[o.checkedInStage].toLowerCase()}</span></li>
          ))}</ol>
        )}
      </section>
      {content.stages.map((s) => <div key={s.key}>{renderStage(s)}</div>)}
      {renderReserve ? renderReserve() : <ReserveCard task={content.reserveTask} />}
      {modern && (
        <section className={styles.dol}>
          <h2>Sprawdź, czy {oneToOne ? 'uczeń' : 'uczniowie'}</h2>
          <ul className={styles.sprawdz}>{content.meta.objectives.map((o, i) => <li key={i}><RichText text={o.criterion} /></li>)}</ul>
        </section>
      )}
      {content.timeSavers.length > 0 && (
        <div className={styles.gdyBrak}><b>Gdy zabraknie czasu:</b>
          {content.timeSavers.map((t) => <div key={t.stageKey + t.tip}>{stageName[t.stageKey]}: <RichText text={t.tip} /></div>)}
        </div>
      )}
      <p className={styles.domowa}><b>Praca domowa:</b> <RichText text={content.homework.task} /></p>
      {content.cards.length > 0 && (
        <section className={styles.dol}><h2>Karty do wycięcia</h2><p className={styles.cel}>Dla Ciebie: drukują się na końcu planu.</p><CutOutCards cards={content.cards} /></section>
      )}
    </>
  )
}

export function Handout({ content }: { content: LessonContent }) {
  return (
    <div className={styles.panel}>
      <h2>{content.studentHandout.title}</h2>
      {content.studentHandout.exercises.map((ex, i) => (
        <section key={i} className={handout.zadanie}>
          <h3>{i + 1}. {ex.title ?? <RichText text={ex.instruction} />}{ex.tab && <TabMark tab={ex.tab} />}</h3>
          {ex.title && <p><RichText text={ex.instruction} /></p>}
          {ex.blocks.map((b, j) => <BlockView key={j} block={b} />)}
          {ex.items.length > 0 && <ol>{ex.items.map((it, j) => <li key={j}><RichText text={it} /></li>)}</ol>}
        </section>
      ))}
      <div className={handout.dom}><b>Homework:</b> <RichText text={content.homework.task} /></div>
    </div>
  )
}

export function AnswerKey({ content }: { content: LessonContent }) {
  return (
    <div className={styles.panel}>
      <h2>Klucz odpowiedzi</h2>
      {content.studentHandout.exercises.map((ex, i) => (
        <div key={i} className={styles.cwiczenie}>
          <h3>{ex.title ? `${i + 1}. ${ex.title}` : `Ćwiczenie ${i + 1}: ${ex.instruction}`}</h3>
          {ex.answerKey.length ? (ex.items.length ? <ol>{ex.answerKey.map((a, j) => <li key={j}>{a}</li>)}</ol> : <ul>{ex.answerKey.map((a, j) => <li key={j}>{a}</li>)}</ul>) : <p className={styles.cel}>zadanie otwarte</p>}
        </div>
      ))}
    </div>
  )
}

export function Notes({ content }: { content: LessonContent }) {
  return (
    <div className={styles.panel}>
      <h2>Notatki dla lektora</h2>
      <table className={styles.notatki}>
        <thead><tr><th scope="col">Typowa trudność</th><th scope="col">Jak reagować</th></tr></thead>
        <tbody>{content.teacherNotes.anticipatedProblems.map((p, i) => <tr key={i}><td><RichText text={p.problem} /></td><td><RichText text={p.response} /></td></tr>)}</tbody>
      </table>
    </div>
  )
}

/** Gotowa lekcja: nagłówek, druk, przełącznik widoków, kartka z zakładkami. */
export function LessonView({ lesson, content, course, renderStage, renderReserve, panels, headerExtra, beforeScript }: {
  lesson: LessonResponse; content: LessonContent; course?: CourseSummary
  renderStage?: (s: Stage) => ReactNode; renderReserve?: () => ReactNode
  panels?: Partial<Record<Exclude<Panel, 'script'>, ReactNode>>; headerExtra?: ReactNode; beforeScript?: ReactNode
}) {
  const [panel, setPanel] = useState<Panel>('script')
  return (
    <div className={styles.tlo}>
      <main className={styles.strona}>
        <div className={styles.glowa}>
          <div>
            <div className={styles.sciezka}>
              {course ? <><Link to="/kursy">Kursy</Link> › <Link to={`/kursy/${course.id}`}>{course.name}</Link> › lekcja {lesson.lessonNo}</> : <Link to="/lekcje">Lekcje</Link>}
            </div>
            <h1>{content.meta.title}</h1>
            <div className={styles.meta}>
              {languageName[lesson.language]} {lesson.cefrLevel} · {lesson.durationMin} min · skrypt {lesson.scriptLanguage === 'PL' ? 'po polsku' : 'w języku nauczanym'}
              {content.meta.sourceRefs.length > 0 && ` · ${content.meta.sourceRefs.join('; ')}`}
            </div>
          </div>
          <div className={styles.akcje}>{headerExtra}<PrintMenu lessonId={lesson.id} /></div>
        </div>
        <ToggleGroup.Root type="single" value={panel} onValueChange={(v) => v && setPanel(v as Panel)} className={styles.przelacznik} aria-label="Widok lekcji">
          <ToggleGroup.Item value="script">Skrypt lektora</ToggleGroup.Item>
          <ToggleGroup.Item value="handout">Karta ucznia</ToggleGroup.Item>
          <ToggleGroup.Item value="key">Klucz</ToggleGroup.Item>
          <ToggleGroup.Item value="notes">Notatki</ToggleGroup.Item>
        </ToggleGroup.Root>
        <div className={styles.arkusz}>
          {panel === 'script' && (
            <>
              <StageTabs content={content} />
              {beforeScript}
              <Script content={content} oneToOne={lesson.audience.oneToOne} renderStage={renderStage ?? ((s) => <StageCard stage={s} />)} renderReserve={renderReserve} />
            </>
          )}
          {panel === 'handout' && (panels?.handout ?? <Handout content={content} />)}
          {panel === 'key' && (panels?.key ?? <AnswerKey content={content} />)}
          {panel === 'notes' && (panels?.notes ?? <Notes content={content} />)}
        </div>
      </main>
    </div>
  )
}
