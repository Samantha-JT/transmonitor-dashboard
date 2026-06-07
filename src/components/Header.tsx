import { useState, useEffect } from 'react'
import { LiveDot } from './UI'
import type { Panel } from '@/types'
import styles from './Header.module.css'

const NAV_ITEMS: { id: Panel; label: string }[] = [
  { id: 'news',      label: 'News Feed' },
  { id: 'tmm',       label: 'Murder Monitor' },
  { id: 'rights',    label: 'Trans Rights' },
  { id: 'legal',     label: 'Legal & Parliament' },
  // { id: 'sentiment', label: 'Sentiment' }, // hidden
  { id: 'media-bias', label: 'Media Bias' },
]

interface HeaderProps {
  activePanel: Panel
  onPanelChange: (panel: Panel) => void
}

export function Header({ activePanel, onPanelChange }: HeaderProps) {
  const [time, setTime] = useState('')

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const timeStr = now.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
      const tzName = Intl.DateTimeFormat('en-GB', { timeZoneName: 'short' })
        .formatToParts(now)
        .find(p => p.type === 'timeZoneName')?.value ?? 'LOCAL'
      setTime(`${timeStr} ${tzName}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <header className={styles.header}>
      <div className={styles.flagBar} aria-hidden="true" />

      <div className={styles.left}>
        <span className={styles.wordmark}>
          Trans<span className={styles.wordmarkAccent}>Monitor</span>
        </span>
      </div>

      <nav className={styles.nav} aria-label="Dashboard panels">
        {NAV_ITEMS.map(({ id, label }) => (
          <button
            key={id}
            className={`${styles.navTab} ${activePanel === id ? styles.navTabActive : ''}`}
            onClick={() => onPanelChange(id)}
            aria-current={activePanel === id ? 'page' : undefined}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className={styles.right}>
        <LiveDot />
        <span className={styles.liveLabel}>Live</span>
        <time className={styles.clock} dateTime={new Date().toISOString()}>
          {time}
        </time>
      </div>
    </header>
  )
}
