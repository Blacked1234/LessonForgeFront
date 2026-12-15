import type { Block, Card } from '../api/types'
import styles from './Handout.module.css'
import { RichText } from './RichText'

const BOARD_WIDTH = 4
const tabColor: Record<string, string> = { TALK: 'a', GUESS: 'z', LOOK: 'z', PLAY: 'r', WRITE: 'g', YOU: 'g' }
export const tabName = { TALK: 'Rozmowa', LOOK: 'Obejrzyj', GUESS: 'Zgaduj', PLAY: 'Gra', WRITE: 'Pisz', YOU: 'O Tobie' } as const

export function TabMark({ tab }: { tab: keyof typeof tabName }) {
  return <span className={`${styles.zakladka} ${styles[tabColor[tab]]}`}>{tabName[tab]}</span>
}

/** Plansza po 4 pola, co drugi rząd w drugą stronę, tak jak na wydruku. */
function boardRows(rows: string[][]) {
  const cells = rows.map(([text = '', kind = ''], i) => ({
    text, label: i === 0 ? 'START' : i === rows.length - 1 ? 'FINISH' : String(i + 1),
    color: i === 0 || i === rows.length - 1 ? 'a' : kind === 'ACTION' ? 'z' : kind === 'CHANCE' ? 'r' : '',
  }))
  const out: Array<Array<(typeof cells)[number] | null>> = []
  for (let i = 0; i < cells.length; i += BOARD_WIDTH) {
    const row: Array<(typeof cells)[number] | null> = cells.slice(i, i + BOARD_WIDTH)
    while (row.length < BOARD_WIDTH) row.push(null)
    out.push(out.length % 2 === 1 ? row.reverse() : row)
  }
  return out
}

/** Klocek karty ucznia; wygląd odpowiada wydrukowi (templates/pdf/student.html w backendzie). */
export function BlockView({ block }: { block: Block }) {
  const { headers, rows } = block
  switch (block.type) {
    case 'DIALOGUE':
      return (
        <div className={styles.dialog}>
          {rows.map(([who = '', line = ''], i) => (
            <p key={i} className={i % 2 ? styles.prawy : styles.lewy}><span className={styles.kto}>{who}</span><span className={styles.dymek}><RichText text={line} dialogue /></span></p>
          ))}
        </div>
      )
    case 'GRAMMAR_BOX':
    case 'TABLE':
      return (
        <div className={styles.przewijana}>
          <table className={block.type === 'TABLE' ? styles.tabela : styles.ramka}>
            <thead><tr>{headers.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={i}>{r.map((c, j) => <td key={j} colSpan={r.length === 1 ? headers.length : undefined}>{c.trim() ? <RichText text={c} /> : ' '}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      )
    case 'WORD_BANK':
      return <ul className={styles.slowa}>{rows.flat().map((w, i) => <li key={i}>{w}</li>)}</ul>
    case 'MATCHING':
      return (
        <div className={styles.pary}>{rows.map(([left = '', right = ''], i) => (
          <p key={i}><span><b>{i + 1}</b> <RichText text={left} /></span><i aria-hidden="true">•</i><i aria-hidden="true">•</i><span><RichText text={right} /></span></p>
        ))}</div>
      )
    case 'BOARD_GAME':
      return (
        <div className={styles.plansza}>{boardRows(rows).flat().map((c, i) => (
          c ? <div key={i} className={c.color ? styles[c.color] : undefined}><b>{c.label}</b><RichText text={c.text} /></div> : <span key={i} />
        ))}</div>
      )
    case 'PROFILES':
      return (
        <div className={styles.profile}>{rows.map((r, i) => (
          <div key={i}><div className={styles.foto} aria-hidden="true" />{headers.map((h, j) => <p key={j}><span>{h}</span> <RichText text={r[j] ?? ''} /></p>)}</div>
        ))}</div>
      )
  }
}

/** Karty do wycięcia dla lektora. */
export function CutOutCards({ cards }: { cards: Card[] }) {
  return (
    <div className={styles.karty}>
      {cards.map((c, i) => (
        <div key={i}>
          {c.icon !== 'NONE' && <img src={`/ikony/${c.icon}.png`} alt="" width={64} height={64} />}
          <b>{c.title}</b>
          {c.lines.map((l, j) => <span key={j}><RichText text={l} /></span>)}
        </div>
      ))}
    </div>
  )
}
