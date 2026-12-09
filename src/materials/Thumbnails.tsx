import { useState } from 'react'
import type { PageRange } from '../wizard/pageRange'
import ui from '../ui/ui.module.css'
import styles from './Thumbnails.module.css'

const BATCH = 10

/** Miniatury stron PDF ładowane partiami po 10; kliknięcie wybiera zakres (logika w onPick). */
export function Thumbnails({ materialId, pageCount, range, onPick }: {
  materialId: string; pageCount: number; range: PageRange; onPick: (page: number) => void
}) {
  const [shown, setShown] = useState(Math.min(BATCH, pageCount))
  const inRange = (p: number) => range.from !== undefined && range.to !== undefined && p >= range.from && p <= range.to
  return (
    <div className={styles.strony}>
      {Array.from({ length: shown }, (_, i) => i + 1).map((page) => (
        <button key={page} type="button" className={styles.strona} aria-pressed={inRange(page)} aria-label={`Strona ${page}`} onClick={() => onPick(page)}>
          <img src={`/api/materials/${materialId}/pages/${page}/thumbnail`} alt={`Miniatura strony ${page}`} loading="lazy" />
          {page}
        </button>
      ))}
      {shown < pageCount && (
        <button type="button" className={`${ui.link} ${styles.wiecej}`} onClick={() => setShown((s) => Math.min(s + BATCH, pageCount))}>
          Pokaż kolejne strony
        </button>
      )}
    </div>
  )
}
