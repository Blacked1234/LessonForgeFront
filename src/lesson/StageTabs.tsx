import { useEffect, useState } from 'react'
import type { LessonContent } from '../api/types'
import styles from './Lesson.module.css'
import { stageAnchor, stageColor, stageName } from './stageColors'

/** Zakładki na prawej krawędzi kartki: przewijają do etapu i podążają za przewijaniem. */
export function StageTabs({ content }: { content: LessonContent }) {
  const [active, setActive] = useState<string>()
  const anchors = ['CELE', ...content.stages.map((s) => s.key), 'RESERVE'].map((k) => stageAnchor(k as never))

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.find((e) => e.isIntersecting)
      if (visible) setActive(visible.target.id)
    }, { rootMargin: '-20% 0px -60% 0px' })
    anchors.forEach((id) => { const el = document.getElementById(id); if (el) observer.observe(el) })
    return () => observer.disconnect()
  }, [anchors.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActive(id)
  }
  const tab = (id: string, label: string, minutes?: number, color?: string | null) => (
    <a key={id} href={`#${id}`} className={color ? styles[color] : undefined} aria-current={active === id ? 'location' : undefined} onClick={go(id)}>
      {label}{minutes !== undefined && <small>{minutes}'</small>}
    </a>
  )
  return (
    <nav className={styles.zakladki} aria-label="Etapy lekcji">
      {tab(stageAnchor('CELE'), 'Cele')}
      {content.stages.map((s) => tab(stageAnchor(s.key), stageName[s.key], s.durationMin, stageColor(s.key)))}
      <span className={styles.przerwa} aria-hidden="true" />
      {tab(stageAnchor('RESERVE'), 'Rezerwa', content.reserveTask.durationMin)}
    </nav>
  )
}
