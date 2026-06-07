import { useSentimentStats, useNewsFeed } from '@/hooks/queries'
import { Skeleton, ErrorMessage } from '@/components/UI'
import type { SentimentStats } from '@/types'
import { useState } from 'react'
import styles from './SentimentPanel.module.css'

function SentimentBar({ pos, neu, neg }: { pos: number; neu: number; neg: number }) {
  return (
    <div style={{ display: 'flex', height: '8px', borderRadius: '4px', overflow: 'hidden', background: 'var(--surface3)' }}>
      <div style={{ width: `${pos}%`, background: 'var(--up)', transition: 'width 0.6s ease' }} />
      <div style={{ width: `${neu}%`, background: 'var(--surface3)' }} />
      <div style={{ width: `${neg}%`, background: 'var(--down)', transition: 'width 0.6s ease' }} />
    </div>
  )
}

function SentimentBadge({ label, pct, type }: { label: string; pct: number; type: 'pos' | 'neg' | 'neu' }) {
  const color = type === 'pos' ? 'var(--up)' : type === 'neg' ? 'var(--down)' : 'var(--text-muted)'
  const bg = type === 'pos' ? 'rgba(74,222,128,0.1)' : type === 'neg' ? 'rgba(248,113,113,0.1)' : 'var(--surface2)'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0.75rem 1.25rem', background: bg, borderRadius: '8px', border: `1px solid ${color}33` }}>
      <span style={{ fontSize: '1.6rem', fontWeight: 700, color, fontFamily: 'var(--mono)' }}>{pct}%</span>
      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: '0.2rem' }}>{label}</span>
    </div>
  )
}

export function SentimentPanel() {
  const { data, isLoading, error } = useSentimentStats()
  const { data: feedData } = useNewsFeed()
  const [selectedSource, setSelectedSource] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)

  if (isLoading) return <Skeleton lines={8} />
  if (error) return <ErrorMessage message="Failed to load sentiment data" />

  const total = data?.total ?? 0
  const hasData = total > 0
  const positivePct = hasData ? Math.round(((data?.positive ?? 0) / total) * 100) : 0
  const negativePct = hasData ? Math.round(((data?.negative ?? 0) / total) * 100) : 0
  const neutralPct  = hasData ? Math.round(((data?.neutral  ?? 0) / total) * 100) : 0
  const trend: SentimentStats['trend'] = data?.trend ?? []

  const allSources = Object.entries(data?.bySource ?? {})
    .map(([name, counts]) => {
      const t = counts.positive + counts.negative + counts.neutral
      return { name, ...counts, total: t, negPct: Math.round((counts.negative / Math.max(t,1)) * 100), posPct: Math.round((counts.positive / Math.max(t,1)) * 100) }
    })
    .sort((a, b) => b.negPct - a.negPct)

  const adequateSources = allSources.filter(s => s.total >= 3)
  const lowSources = allSources.filter(s => s.total < 3)
  const trendTotal = trend.reduce((s, d) => s + d.positive + d.negative + d.neutral, 0)

  return (
    <div className={styles.panel}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerTitle}>Media Sentiment Analysis</div>
        <div className={styles.headerSub}>How trans-related media coverage skews — scored daily across {allSources.length} sources</div>
      </div>

      {!hasData ? (
        <div className={styles.noData}>
          <div className={styles.noDataTitle}>Building sentiment history</div>
          <div className={styles.noDataSub}>Articles are scored every 4 hours. Data will appear automatically.</div>
        </div>
      ) : (
        <>
          {/* Today's snapshot */}
          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
              TODAY'S SNAPSHOT · {total} ARTICLES · {trend.length > 1 ? `${trendTotal.toLocaleString()} TOTAL OVER ${trend.length} DAYS` : 'DAY 1 OF TRACKING'}
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
              <SentimentBadge label="Positive" pct={positivePct} type="pos" />
              <SentimentBadge label="Neutral" pct={neutralPct} type="neu" />
              <SentimentBadge label="Negative" pct={negativePct} type="neg" />
            </div>
            <SentimentBar pos={positivePct} neu={neutralPct} neg={negativePct} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.35rem', fontSize: '0.63rem', color: 'var(--text-muted)' }}>
              <span>← More positive</span>
              <span>More negative →</span>
            </div>
          </div>

          {/* 30-day trend */}
          {trend.length > 1 && (
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)', letterSpacing: '0.1em', marginBottom: '0.6rem' }}>
                30-DAY TREND · Each bar = one day's coverage
              </div>
              <div style={{ display: 'flex', gap: '2px', height: '48px', alignItems: 'flex-end' }}>
                {trend.map((point, i) => {
                  const pt = Math.max(point.positive + point.negative + point.neutral, 1)
                  const negH = Math.round((point.negative / pt) * 48)
                  const posH = Math.round((point.positive / pt) * 48)
                  return (
                    <div key={i} title={`${point.date}: +${point.positive} ~${point.neutral} -${point.negative}`}
                      style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1px', cursor: 'help' }}>
                      <div style={{ height: `${posH}px`, background: 'var(--up)', opacity: 0.7, borderRadius: '1px 1px 0 0' }} />
                      <div style={{ height: `${negH}px`, background: 'var(--down)', opacity: 0.7, borderRadius: '0 0 1px 1px' }} />
                    </div>
                  )
                })}
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.4rem', fontSize: '0.62rem', color: 'var(--text-muted)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: 8, height: 8, background: 'var(--up)', borderRadius: 2, display: 'inline-block' }} />Positive</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: 8, height: 8, background: 'var(--down)', borderRadius: 2, display: 'inline-block' }} />Negative</span>
              </div>
            </div>
          )}

          {/* Source breakdown */}
          {adequateSources.length > 0 && (
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
                BY SOURCE · Click any source to see its current articles
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {adequateSources.map(s => {
                  const neutPct = 100 - s.posPct - s.negPct
                  const isSelected = selectedSource === s.name
                  const articles = (feedData?.items ?? []).filter(a => a.source === s.name).slice(0, 15)
                  return (
                    <div key={s.name} style={{ borderRadius: '6px', border: `1px solid ${isSelected ? 'var(--trans-pink)' : 'var(--border)'}`, overflow: 'hidden', transition: 'border-color 0.15s' }}>
                      <div onClick={() => setSelectedSource(isSelected ? null : s.name)}
                        style={{ padding: '0.6rem 0.75rem', cursor: 'pointer', background: isSelected ? 'rgba(244,114,182,0.06)' : 'var(--surface2)', display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: '0.5rem', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: '0.82rem', color: isSelected ? 'var(--trans-pink)' : 'var(--text1)', fontWeight: 500 }}>{s.name}</div>
                          <div style={{ marginTop: '0.3rem' }}>
                            <SentimentBar pos={s.posPct} neu={neutPct} neg={s.negPct} />
                          </div>
                        </div>
                        <span style={{ fontSize: '0.72rem', color: 'var(--up)', fontFamily: 'var(--mono)', fontWeight: 600 }}>+{s.posPct}%</span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--down)', fontFamily: 'var(--mono)', fontWeight: 600 }}>−{s.negPct}%</span>
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>{s.total}art</span>
                      </div>
                      {isSelected && (
                        <div style={{ padding: '0.5rem 0.75rem', background: 'var(--surface1)', borderTop: '1px solid var(--border)' }}>
                          <div style={{ fontSize: '0.63rem', color: 'var(--trans-pink)', fontFamily: 'var(--mono)', letterSpacing: '0.08em', marginBottom: '0.4rem' }}>
                            {articles.length} ARTICLES IN CURRENT FEED
                          </div>
                          {articles.length === 0 ? (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No articles in current feed window</div>
                          ) : articles.map((a, i) => (
                            <a key={i} href={a.url} target="_blank" rel="noopener noreferrer"
                              style={{ display: 'block', padding: '0.3rem 0', borderBottom: '1px solid var(--surface2)', color: 'var(--text2)', fontSize: '0.77rem', textDecoration: 'none', lineHeight: 1.4, transition: 'color 0.15s' }}
                              onMouseEnter={e => (e.currentTarget.style.color = 'var(--trans-pink)')}
                              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text2)')}>
                              {a.title}
                              {a.publishedAt && <span style={{ color: 'var(--text-muted)', fontSize: '0.63rem', marginLeft: '0.5rem' }}>{a.publishedAt.slice(0,10)}</span>}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Low sample sources — collapsed */}
          {lowSources.length > 0 && (
            <div style={{ padding: '0.75rem 1.5rem' }}>
              <button onClick={() => setShowAll(!showAll)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.72rem', fontFamily: 'var(--mono)', letterSpacing: '0.08em', padding: 0 }}>
                {showAll ? '▲' : '▼'} {lowSources.length} SOURCES WITH INSUFFICIENT DATA (FEWER THAN 3 ARTICLES)
              </button>
              {showAll && (
                <div style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {lowSources.map(s => (
                    <div key={s.name} style={{ padding: '0.25rem 0.6rem', background: 'var(--surface2)', borderRadius: '4px', fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                      <span>{s.name}</span>
                      <span style={{ color: 'var(--surface4)' }}>{s.total}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
