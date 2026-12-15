import type { ReactNode } from 'react'
import styles from './Handout.module.css'

/**
 * Prosty zapis z treści lekcji: `**słowo**` i luka `____`. Wszystko inne to zwykły tekst (React sam go escapuje).
 * W dialogu wyróżnione słowa są żółte: to te, które uczeń podmienia.
 */
export function RichText({ text, dialogue = false }: { text: string; dialogue?: boolean }) {
  const nodes: ReactNode[] = text.split(/(\*\*.+?\*\*|_{2,})/).map((part, i) => {
    if (/^\*\*.+\*\*$/.test(part)) return dialogue ? <mark key={i}>{part.slice(2, -2)}</mark> : <b key={i}>{part.slice(2, -2)}</b>
    if (/^_{2,}$/.test(part)) return <span key={i} className={styles.luka} style={{ width: `${Math.min(Math.max(part.length, 4), 20) * 0.7}em` }} role="img" aria-label="luka" />
    return part
  })
  return <>{nodes}</>
}
