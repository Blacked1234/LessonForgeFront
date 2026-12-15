import type { Block } from '../../api/types'
import ui from '../../ui/ui.module.css'
import styles from './Edit.module.css'

const names: Record<Block['type'], string> = {
  DIALOGUE: 'Dialog', GRAMMAR_BOX: 'Ramka gramatyczna', TABLE: 'Tabela', WORD_BANK: 'Bank słów',
  MATCHING: 'Dopasowywanie', BOARD_GAME: 'Gra planszowa', PROFILES: 'Karty do wypełnienia',
}
const columns: Partial<Record<Block['type'], string[]>> = { DIALOGUE: ['Kto', 'Kwestia'], MATCHING: ['Lewa strona', 'Prawa strona'], BOARD_GAME: ['Pole', 'Rodzaj'] }

/** Jeden edytor dla wszystkich klocków karty: nagłówki i wiersze; bank słów to lista po przecinku. */
export function BlockEditor({ name, value, onChange }: { name: string; value: Block; onChange: (b: Block) => void }) {
  const title = `${names[value.type]}, ${name}`
  if (value.type === 'WORD_BANK') {
    return (
      <div className={styles.klocek}><label>{title} (oddziel przecinkami)
        <textarea rows={2} defaultValue={value.rows.flat().join(', ')} onChange={(e) => onChange({ ...value, rows: [e.target.value.split(',').map((w) => w.trim()).filter(Boolean)] })} /></label></div>
    )
  }
  const fixed = columns[value.type]
  const width = fixed?.length ?? value.headers.length
  const grid = { gridTemplateColumns: value.type === 'DIALOGUE' ? '70px 1fr auto' : value.type === 'BOARD_GAME' ? '1fr 130px auto' : `repeat(${width}, 1fr) auto` }
  const setCell = (i: number, j: number, text: string) => onChange({ ...value, rows: value.rows.map((r, k) => (k === i ? Array.from({ length: Math.max(r.length, j + 1) }, (_, c) => (c === j ? text : (r[c] ?? ''))) : r)) })

  return (
    <div className={styles.klocek} role="group" aria-label={title}>
      <p>{title}</p>
      {!fixed && (
        <div className={styles.siatka} style={grid}>
          {value.headers.map((h, j) => <input key={j} aria-label={`Nagłówek ${j + 1}`} value={h} onChange={(e) => onChange({ ...value, headers: value.headers.map((x, k) => (k === j ? e.target.value : x)) })} />)}
          <span />
        </div>
      )}
      {value.rows.map((r, i) => (
        <div key={i} className={styles.siatka} style={grid}>
          {Array.from({ length: r.length === 1 && value.type === 'GRAMMAR_BOX' ? 1 : width }, (_, j) => (
            value.type === 'BOARD_GAME' && j === 1 ? (
              <select key={j} aria-label={`Rodzaj pola ${i + 1}`} value={r[1] ?? ''} onChange={(e) => setCell(i, 1, e.target.value)}>
                <option value="">zwykłe</option><option value="ACTION">działanie</option><option value="CHANCE">los</option>
              </select>
            ) : (
              <input key={j} aria-label={`Wiersz ${i + 1}, ${fixed?.[j] ?? `kolumna ${j + 1}`}`} value={r[j] ?? ''} onChange={(e) => setCell(i, j, e.target.value)}
                style={r.length === 1 && value.type === 'GRAMMAR_BOX' ? { gridColumn: `1 / span ${width}` } : undefined} />
            )
          ))}
          <button type="button" className={styles.ikona} aria-label={`Usuń wiersz ${i + 1}`} disabled={value.rows.length === 1} onClick={() => onChange({ ...value, rows: value.rows.filter((_, k) => k !== i) })}>×</button>
        </div>
      ))}
      <button type="button" className={ui.link} onClick={() => onChange({ ...value, rows: [...value.rows, Array<string>(width).fill('')] })}>+ dodaj wiersz</button>
    </div>
  )
}
