import styles from './Edit.module.css'
import { timeSum } from './timeSum'

/** Pasek czasu nad etapami: segmenty w kolorach PPP i suma wobec czasu lekcji. */
export function TimeBar({ sum, durationMin }: { sum: ReturnType<typeof timeSum>; durationMin: number }) {
  return (
    <div className={styles.pasek}>
      <span>Czas etapów</span>
      <span className={styles.os} aria-hidden="true">
        {sum.segments.map((s) => <i key={s.key} className={s.color ? styles[s.color] : undefined} style={{ width: `${(s.minutes / Math.max(sum.total, durationMin)) * 100}%` }} />)}
      </span>
      <span className={sum.ok ? styles.ok : styles.zle} role="status">{sum.total} z {durationMin} min</span>
    </div>
  )
}
