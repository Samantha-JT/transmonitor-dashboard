import { useState } from 'react'
import { useRightsAll } from '@/hooks/queries'
import { Skeleton, ErrorMessage, ScoreBar, Tag } from '@/components/UI'
import { scoreLevel } from '@/types'
import type { CountryRights } from '@/types'
import styles from './RightsPanel.module.css'

const SCORE_COLOURS: Record<string, string> = {
  high:     'var(--up)',
  medium:   'var(--trans-blue)',
  low:      'var(--trans-pink)',
  critical: 'var(--down)',
}

const SCORE_LABELS: Record<string, string> = {
  high:     'Progressive',
  medium:   'Partial',
  low:      'Restrictive',
  critical: 'Hostile',
}

function RightsCard({ country, onSelect }: { country: CountryRights; onSelect: () => void }) {
  const level = scoreLevel(country.score)
  return (
    <button className={styles.card} onClick={onSelect}>
      <div className={styles.cardHeader}>
        <span className={styles.countryName}>{country.country}</span>
        <span className={styles.score} style={{ color: SCORE_COLOURS[level] }}>
          {country.score}
        </span>
      </div>
      <ScoreBar value={country.score} />
      <div className={styles.cardMeta}>
        <Tag variant={
          level === 'high' ? 'green' :
          level === 'medium' ? 'blue' :
          level === 'low' ? 'pink' :
          'gray'
        }>
          {SCORE_LABELS[level]}
        </Tag>
        {country.selfId && <Tag variant="green">Self-ID</Tag>}
        {country.xMarker && <Tag variant="blue">X Marker</Tag>}
      </div>
    </button>
  )
}

function CountryDetail({ country, onClose }: { country: CountryRights; onClose: () => void }) {
  const level = scoreLevel(country.score)
  const checks: [string, boolean][] = [
    ['Legal recognition', country.legalRecognition],
    ['Self-ID', country.selfId],
    ['X gender marker', country.xMarker],
    ['Name change', country.nameChange],
    ['Healthcare access', country.healthcareAccess],
    ['Anti-discrimination', country.antidiscrimination],
    ['Same-sex marriage', country.sameSecMarriage],
    ['Adoption rights', country.adoptionRights],
  ]

  return (
    <div className={styles.detail}>
      <div className={styles.detailHeader}>
        <button className={styles.backBtn} onClick={onClose}>← Back</button>
      </div>
      <div className={styles.detailHero}>
        <h2 className={styles.detailCountry}>{country.country}</h2>
        <div className={styles.detailScore} style={{ color: SCORE_COLOURS[level] }}>
          {country.score}
          <span className={styles.detailScoreLabel}>{SCORE_LABELS[level]}</span>
        </div>
        <ScoreBar value={country.score} />
      </div>
      <div className={styles.detailChecks}>
        {checks.map(([label, val]) => (
          <div key={label} className={styles.checkRow}>
            <span className={styles.checkIcon} style={{ color: val ? 'var(--up)' : 'var(--down)' }}>
              {val ? '✓' : '✗'}
            </span>
            <span className={styles.checkLabel} style={{ color: val ? 'var(--text-primary)' : 'var(--text-muted)' }}>
              {label}
            </span>
          </div>
        ))}
      </div>
      {country.notes && (
        <p className={styles.detailNotes}>{country.notes}</p>
      )}
      <p className={styles.detailUpdated}>
        Last updated: {country.lastUpdated}
      </p>
    </div>
  )
}

type Filter = 'all' | 'high' | 'medium' | 'low' | 'critical'

export function RightsPanel() {
  const { data, isLoading, error } = useRightsAll()
  const [selected, setSelected] = useState<CountryRights | null>(null)
  const [filter, setFilter] = useState<Filter>('all')

  if (isLoading) return <Skeleton lines={10} />
  if (error) return <ErrorMessage message="Failed to load trans rights data" />

  const countries = (data?.countries ?? [])
    .filter(c => filter === 'all' || scoreLevel(c.score) === filter)
    .sort((a, b) => b.score - a.score)

  if (selected) {
    return <CountryDetail country={selected} onClose={() => setSelected(null)} />
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>Trans Rights Index</div>
        <div className={styles.headerSub}>
          TGEU Trans Rights Map · {data?.countries.length ?? 54} countries · {data?.source ?? 'TGEU 2024'}
        </div>
        <div className={styles.legend}>
          <span style={{ color: 'var(--up)' }}>▪ Progressive (&gt;70)</span>
          <span style={{ color: 'var(--trans-blue)' }}>▪ Partial (40–70)</span>
          <span style={{ color: 'var(--trans-pink)' }}>▪ Restrictive (20–40)</span>
          <span style={{ color: 'var(--down)' }}>▪ Hostile (&lt;20)</span>
        </div>
      </div>

      <div className={styles.filters}>
        {(['all', 'high', 'medium', 'low', 'critical'] as Filter[]).map(f => (
          <button
            key={f}
            className={`${styles.filterBtn} ${filter === f ? styles.filterBtnActive : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'all' ? 'All' : SCORE_LABELS[f]}
          </button>
        ))}
      </div>

      <div className={styles.grid}>
        {countries.map(c => (
          <RightsCard key={c.countryCode} country={c} onSelect={() => setSelected(c)} />
        ))}
      </div>
    </div>
  )
}
