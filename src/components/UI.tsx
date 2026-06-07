import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import styles from './UI.module.css'

// ── Tag ───────────────────────────────────────────────────────────────────────

type TagVariant = 'blue' | 'pink' | 'green' | 'warn' | 'gray'

interface TagProps {
  children: ReactNode
  variant?: TagVariant
}

export function Tag({ children, variant = 'gray' }: TagProps) {
  return (
    <span className={clsx(styles.tag, styles[`tag_${variant}`])}>
      {children}
    </span>
  )
}

// ── StatusDot ─────────────────────────────────────────────────────────────────

type DotStatus = 'ok' | 'degraded' | 'error' | 'blue' | 'pink'

export function StatusDot({ status }: { status: DotStatus }) {
  return <span className={clsx(styles.dot, styles[`dot_${status}`])} />
}

// ── LiveDot ───────────────────────────────────────────────────────────────────

export function LiveDot() {
  return (
    <span className={styles.liveDotWrap}>
      <span className={styles.liveDot} />
      <span className={styles.liveDotRing} />
    </span>
  )
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className={styles.skeleton}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className={styles.skeletonLine}
          style={{ width: `${70 + (i % 3) * 10}%` }}
        />
      ))}
    </div>
  )
}

// ── ErrorMessage ──────────────────────────────────────────────────────────────

export function ErrorMessage({ message }: { message: string }) {
  return (
    <div className={styles.error}>
      <span className={styles.errorIcon}>!</span>
      <span>{message}</span>
    </div>
  )
}

// ── SectionLabel ──────────────────────────────────────────────────────────────

export function SectionLabel({ children }: { children: ReactNode }) {
  return <div className={styles.sectionLabel}>{children}</div>
}

// ── ScoreBar ──────────────────────────────────────────────────────────────────

export function ScoreBar({ value, max = 100 }: { value: number; max?: number }) {
  const pct = Math.min(100, (value / max) * 100)
  const color =
    pct >= 70 ? 'var(--up)' :
    pct >= 40 ? 'var(--trans-blue)' :
    pct >= 20 ? 'var(--trans-pink)' :
    'var(--down)'

  return (
    <div className={styles.scoreTrack}>
      <div
        className={styles.scoreFill}
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  )
}

// ── Confidence ────────────────────────────────────────────────────────────────

export function Confidence({ value }: { value: number }) {
  const pct = Math.round(value * 100)
  return (
    <span className={styles.confidence} style={{
      color: pct > 80 ? 'var(--up)' : pct > 60 ? 'var(--trans-blue)' : 'var(--text-muted)'
    }}>
      {pct}%
    </span>
  )
}
