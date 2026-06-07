import { useState } from 'react'
import { useMediaBiasSources, useMediaBiasSource } from '@/hooks/queries'
import { Skeleton, ErrorMessage } from '@/components/UI'
import styles from './MediaBiasPanel.module.css'

const BIAS_COLOUR: Record<string, string> = {
  hostile:    '#E24B4A',
  negative:   '#EF9F27',
  neutral:    '#888780',
  positive:   '#639922',
  supportive: '#1D9E75',
}

const BIAS_LABEL: Record<string, string> = {
  hostile:    'Hostile',
  negative:   'Negative',
  neutral:    'Neutral',
  positive:   'Positive',
  supportive: 'Supportive',
}

function Biasbadge({ label }: { label: string | null }) {
  if (!label) return <span className={styles.badgeEmpty}>—</span>
  return (
    <span className={styles.badge} style={{ background: BIAS_COLOUR[label] + '22', color: BIAS_COLOUR[label], borderColor: BIAS_COLOUR[label] + '55' }}>
      {BIAS_LABEL[label] ?? label}
    </span>
  )
}

function ScoreMeter({ score }: { score: number | null }) {
  if (score === null) return <span className={styles.noData}>no data</span>
  const col = score <= 20 ? '#E24B4A' : score <= 40 ? '#EF9F27' : score <= 60 ? '#888780' : score <= 80 ? '#639922' : '#1D9E75'
  return (
    <div className={styles.meter}>
      <div className={styles.meterTrack}>
        <div className={styles.meterFill} style={{ width: `${score}%`, background: col }} />
      </div>
      <span className={styles.meterVal} style={{ color: col }}>{score}</span>
    </div>
  )
}

function relTime(iso: string | null): string {
  if (!iso) return '—'
  const diff = Date.now() - new Date(iso).getTime()
  const h = Math.floor(diff / 3_600_000)
  if (h < 1) return 'just now'
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}d ago`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function ArticleList({ domain }: { domain: string }) {
  const { data, isLoading, error } = useMediaBiasSource(domain)

  if (isLoading) return <div className={styles.artLoading}>Loading articles…</div>
  if (error || !data) return <div className={styles.artLoading}>Failed to load articles.</div>
  if (!data.articles.length) return <div className={styles.artLoading}>No articles ingested yet.</div>

  return (
    <div className={styles.artWrap}>
      <div className={styles.artMeta}>
        {data.articles.length} articles · avg score {data.avgScore ?? '—'} ({data.avgLabel ?? '—'})
      </div>
      <table className={styles.artTable}>
        <thead>
          <tr>
            <th>Article</th>
            <th className={styles.r}>Score</th>
            <th className={styles.r}>Published</th>
          </tr>
        </thead>
        <tbody>
          {data.articles.map(article => {
            const col = BIAS_COLOUR[article.label] ?? '#888'
            return (
              <tr key={article.id} className={styles.artRow}>
                <td>
                  <a href={article.url} target="_blank" rel="noopener noreferrer" className={styles.artTitle}>
                    {article.title}
                  </a>
                  <div className={styles.artReason}>{article.reason}</div>
                </td>
                <td className={styles.r}>
                  <span className={styles.scorePill} style={{ background: col + '22', color: col, borderColor: col + '55' }}>
                    {article.score}
                  </span>
                </td>
                <td className={`${styles.r} ${styles.artDate}`}>
                  <div>{relTime(article.publishedAt)}</div>
                  {article.archiveUrl && (
                    <a
                      href={article.archiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="View archived snapshot on Wayback Machine"
                      className={styles.artArchive}
                    >
                      archived
                    </a>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

type SortKey = 'count' | 'score' | 'name'
type FilterKey = 'all' | 'hostile' | 'negative' | 'neutral' | 'positive' | 'supportive'

const FILTERS: FilterKey[] = ['all', 'hostile', 'negative', 'neutral', 'positive', 'supportive']

export function MediaBiasPanel() {
  const { data, isLoading, error } = useMediaBiasSources()
  const [expanded, setExpanded] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterKey>('all')
  const [sort, setSort] = useState<SortKey>('count')

  if (isLoading) return <Skeleton lines={12} />
  if (error) return <ErrorMessage message="Failed to load media bias data" />

  const sources = data?.sources ?? []
  const total = sources.reduce((s, x) => s + x.articleCount, 0)
  const totalSources = sources.length;
  const tracked = sources.filter(s => s.articleCount > 0).length

  const counts: Record<string, number> = { hostile: 0, negative: 0, neutral: 0, positive: 0, supportive: 0 }
  sources.forEach(s => {
    const l = s.avgLabel ?? s.editorialBias
    if (l in counts) counts[l]++
  })

  let filtered = filter === 'all' ? sources : sources.filter(s => (s.avgLabel ?? s.editorialBias) === filter)
  filtered = [...filtered].sort((a, b) => {
    if (sort === 'count') return b.articleCount - a.articleCount
    if (sort === 'score') return (b.avgScore ?? -1) - (a.avgScore ?? -1)
    return a.name.localeCompare(b.name)
  })

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <div className={styles.headerLabel}>Media Bias Monitor</div>
          <div className={styles.headerSource}>
            {totalSources} sources · {tracked} scored · {total.toLocaleString()} articles scored
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className={styles.statsRow}>
        {(['hostile','negative','neutral','positive','supportive'] as const).map(k => (
          <div key={k} className={styles.stat} style={{ borderBottom: `2px solid ${BIAS_COLOUR[k]}` }}>
            <div className={styles.statVal} style={{ color: BIAS_COLOUR[k] }}>{counts[k]}</div>
            <div className={styles.statLbl}>{BIAS_LABEL[k]}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        {FILTERS.map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`${styles.filterBtn} ${filter === f ? styles.filterBtnActive : ''}`}
            style={filter === f && f !== 'all' ? { background: BIAS_COLOUR[f] + '22', color: BIAS_COLOUR[f], borderColor: BIAS_COLOUR[f] + '66' } : {}}>
            {f === 'all' ? 'All sources' : BIAS_LABEL[f]}
          </button>
        ))}
        <div className={styles.sortWrap}>
          <span className={styles.sortLabel}>Sort:</span>
          <select value={sort} onChange={e => setSort(e.target.value as SortKey)} className={styles.sortSelect}>
            <option value="count">Most articles</option>
            <option value="score">Avg score</option>
            <option value="name">Name</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th style={{ width: '1.2rem' }}></th>
              <th>Source</th>
              <th>Editorial bias</th>
              <th>Avg article score</th>
              <th className={styles.r}>Articles</th>
              <th className={styles.r}>Last seen</th>
              <th className={styles.r}>Avg label</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={7} className={styles.empty}>No sources match this filter.</td></tr>
            )}
            {filtered.map(source => {
              const isOpen = expanded === source.domain
              return (
                <>
                  <tr key={source.domain} className={`${styles.sourceRow} ${isOpen ? styles.sourceRowOpen : ''}`}
                    onClick={() => setExpanded(isOpen ? null : source.domain)}>
                    <td><span className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ''}`}>▶</span></td>
                    <td>
                      <div className={styles.sourceName}>{source.name}</div>
                      <div className={styles.sourceDomain}>{source.domain}</div>
                    </td>
                    <td><Biasbadge label={source.editorialBias} /></td>
                    <td><ScoreMeter score={source.avgScore} /></td>
                    <td className={styles.r}><span className={styles.count}>{source.articleCount > 0 ? source.articleCount : '—'}</span></td>
                    <td className={`${styles.r} ${styles.muted}`}>{relTime(source.lastSeenAt)}</td>
                    <td className={styles.r}><Biasbadge label={source.avgLabel} /></td>
                  </tr>
                  {isOpen && (
                    <tr key={`${source.domain}-expand`} className={styles.expandRow}>
                      <td colSpan={7}>
                        <ArticleList domain={source.domain} />
                      </td>
                    </tr>
                  )}
                </>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
