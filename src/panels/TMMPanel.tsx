import { useTMMData } from '@/hooks/queries'
import { Skeleton, ErrorMessage } from '@/components/UI'
import { useState } from 'react'
import styles from './TMMPanel.module.css'

const REGION_COLOURS: Record<string, string> = {
  'Latin America & Caribbean': 'var(--trans-pink)',
  'North America':             'var(--trans-blue)',
  'Asia':                      '#f59e0b',
  'Europe':                    'var(--up)',
  'Africa':                    '#a78bfa',
  'Oceania':                   '#67e8f9',
  'Other':                     'var(--text-muted)',
}

function Donut({ total, byRegion, year }: { total: number; byRegion: Record<string, number>; year: number }) {
  const size = 180
  const cx = size / 2; const cy = size / 2; const r = 70; const innerR = 44
  const circumference = 2 * Math.PI * r
  const entries = Object.entries(byRegion).filter(([, v]) => v > 0).sort(([, a], [, b]) => b - a)
  let offset = 0
  const segments = entries.map(([region, count]) => {
    const pct = count / total
    const dash = pct * circumference
    const seg = { region, count, pct, dash, offset, colour: REGION_COLOURS[region] ?? 'var(--surface3)' }
    offset += dash
    return seg
  })
  return (
    <div className={styles.donutWrap}>
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--surface3)" strokeWidth={r - innerR} />
          {segments.map(seg => (
            <circle key={seg.region} cx={cx} cy={cy} r={r} fill="none"
              stroke={seg.colour} strokeWidth={r - innerR}
              strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
              strokeDashoffset={-seg.offset + circumference * 0.25} />
          ))}
          <text x={cx} y={cy - 8} textAnchor="middle" fill="var(--text1)" fontSize="1.6rem" fontWeight="300" fontFamily="var(--fraunces)">{total}</text>
          <text x={cx} y={cy + 10} textAnchor="middle" fill="var(--text-muted)" fontSize="0.5rem" letterSpacing="0.12em" fontFamily="var(--mono)">REPORTED</text>
          <text x={cx} y={cy + 22} textAnchor="middle" fill="var(--text-muted)" fontSize="0.5rem" letterSpacing="0.12em" fontFamily="var(--mono)">{year}</text>
        </svg>
      </div>
      <div className={styles.donutLegend}>
        {segments.map(seg => (
          <div key={seg.region} className={styles.legendRow}>
            <div className={styles.legendDot} style={{ background: seg.colour }} />
            <span className={styles.legendLabel}>{seg.region}</span>
            <span className={styles.legendCount}>{seg.count}</span>
            <span className={styles.legendPct}>{Math.round(seg.pct * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function TMMPanel() {
  const { data, isLoading, error } = useTMMData()
  const [selectedYear, setSelectedYear] = useState<number | null>(null)
  const [showAllCountries, setShowAllCountries] = useState(false)

  if (isLoading) return <Skeleton lines={12} />
  if (error) return <ErrorMessage message="Failed to load TMM data" />

  // Build year list from yearlyData + latest
  // Build year list from byYear historical data
  const byYearEntries = Object.entries(data?.byYear ?? {}).sort(([a],[b]) => Number(b)-Number(a))
  const allYears = byYearEntries.map(([yr, tot]) => ({ year: Number(yr), total: tot as number, byRegion: undefined as Record<string,number>|undefined, byCountry: undefined as Record<string,number>|undefined }))
  // Add latest year with full detail
  const latestYear = data?.year ?? 2024
  const latestIdx = allYears.findIndex(y => y.year === latestYear)
  if (latestIdx >= 0) { allYears[latestIdx].byRegion = data?.byRegion; allYears[latestIdx].byCountry = data?.byCountry }
  else allYears.unshift({ year: latestYear, total: data?.totalCount ?? 350, byRegion: data?.byRegion, byCountry: data?.byCountry })
  // Merge yearlyData breakdowns into allYears
  for (const yd of (data as unknown as {yearlyData?: Array<{year:number;total:number;byRegion:Record<string,number>;byCountry:Record<string,number>}>})?.yearlyData ?? []) {
    const idx = allYears.findIndex(y => y.year === yd.year)
    if (idx >= 0) { allYears[idx].byRegion = yd.byRegion; allYears[idx].byCountry = yd.byCountry }
  }

  const activeYear = selectedYear ?? (data?.year ?? 2024)
  const activeData = allYears.find(y => y.year === activeYear) ?? allYears[0]
  const total = activeData?.total ?? 0
  const byRegion = activeData?.byRegion ?? data?.byRegion ?? {}
  const byCountry = activeData?.byCountry ?? data?.byCountry ?? {}

  const allCountries = Object.entries(byCountry).sort(([, a], [, b]) => b - a)
  const shownCountries = showAllCountries ? allCountries : allCountries.slice(0, 15)
  const maxCount = allCountries[0]?.[1] ?? 1

  // Historical data for mini sparkline
  const historical = (data as unknown as Record<string,unknown>)?.historicalTotals as Array<{year:number;total:number}> ?? []
  const histMax = Math.max(...historical.map((h: {year:number;total:number}) => h.total), 1)

  return (
    <div className={styles.panel}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerText}>
          <div className={styles.headerLabel}>Trans Murder Monitor</div>
          <div className={styles.headerSource}>
            TGEU data · {activeYear} report · {`Oct ${activeYear-1} – Sep ${activeYear}`} ·{' '}
            <a href="https://transrespect.org/en/trans-murder-monitoring/" target="_blank" rel="noopener noreferrer"
              style={{ color: 'var(--trans-pink)', textDecoration: 'none' }}>transrespect.org</a>
            {' '}·{' '}
            <a href="https://transmurdermonitoring.tgeu.org/en/page/ob3t637cj67/trans-murder-monitoring" target="_blank" rel="noopener noreferrer"
              style={{ color: 'var(--trans-pink)', textDecoration: 'none' }}>full database ↗</a>
          </div>
        </div>
      </div>

      {/* Year selector */}
      <div style={{ padding: '0.75rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)', letterSpacing: '0.08em', marginRight: '0.25rem' }}>YEAR:</span>
        {allYears.map(y => (
          <button key={y.year} onClick={() => setSelectedYear(y.year === activeYear && selectedYear ? null : y.year)}
            style={{
              padding: '0.2rem 0.6rem', borderRadius: '4px', border: '1px solid',
              borderColor: y.year === activeYear ? 'var(--trans-pink)' : 'var(--border)',
              background: y.year === activeYear ? 'rgba(244,114,182,0.15)' : 'var(--surface2)',
              color: y.year === activeYear ? 'var(--trans-pink)' : 'var(--text-muted)',
              fontFamily: 'var(--mono)', fontSize: '0.72rem', cursor: 'pointer',
              transition: 'all 0.15s'
            }}>
            {y.year}
          </button>
        ))}
      </div>

      {/* Hero number */}
      <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '2rem', background: 'linear-gradient(180deg, rgba(244,114,182,0.06) 0%, transparent 100%)' }}>
        <div style={{ textAlign: 'center', minWidth: '100px' }}>
          <div style={{ fontSize: '4rem', fontFamily: 'var(--fraunces)', fontWeight: 300, color: 'var(--trans-pink)', lineHeight: 1 }}>{total}</div>
          <div style={{ fontSize: '0.6rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginTop: '0.3rem', fontFamily: 'var(--mono)' }}>Reported {activeYear}</div>
        </div>
        {/* Mini historical sparkline */}
        {historical.length > 1 && (
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)', marginBottom: '0.4rem' }}>
              {((data as unknown as Record<string,unknown>)?.allTimeTotalSince2008 as number | undefined)?.toLocaleString()} REPORTED SINCE 2008
            </div>
            <div style={{ display: 'flex', gap: '2px', height: '40px', alignItems: 'flex-end' }}>
              {historical.map((h: {year:number;total:number}) => (
                <div key={h.year} title={`${h.year}: ${h.total}`}
                  onClick={() => setSelectedYear(h.year)}
                  style={{
                    flex: 1, height: `${(h.total / histMax) * 40}px`,
                    background: h.year === activeYear ? 'var(--trans-pink)' : 'rgba(244,114,182,0.35)',
                    borderRadius: '2px 2px 0 0', cursor: 'pointer', transition: 'background 0.15s'
                  }} />
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.25rem', fontSize: '0.55rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>
              <span>2008</span><span>2024</span>
            </div>
          </div>
        )}
      </div>

      {/* Context cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1px', background: 'var(--border)', borderBottom: '1px solid var(--border)' }}>
        {[
          { value: `${data?.percentSexWorkers ?? 94}%`, label: 'Sex workers', sub: 'of victims where occupation known', color: 'var(--trans-pink)' },
          { value: `${data?.percentMigrants ?? 36}%`, label: 'Migrants', sub: 'faced displacement', color: 'var(--trans-blue)' },
          { value: `${data?.percentUnder30 ?? 70}%`, label: 'Under 30', sub: 'of victims', color: 'var(--up)' },
        ].map(({ value, label, sub, color }) => (
          <div key={label} style={{ padding: '0.85rem', background: 'var(--surface1)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.6rem', fontFamily: 'var(--fraunces)', fontWeight: 300, color, lineHeight: 1 }}>{value}</div>
            <div style={{ fontSize: '0.6rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text2)', margin: '0.25rem 0 0.15rem', fontFamily: 'var(--mono)' }}>{label}</div>
            <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Region donut */}
      {Object.keys(byRegion).length > 0 && (
        <div className={styles.section}>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)', letterSpacing: '0.1em', marginBottom: '1rem' }}>BY REGION · {activeYear}</div>
          <Donut total={total} byRegion={byRegion} year={activeYear} />
          <p style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontStyle: 'italic', marginTop: '0.75rem' }}>
            * Systematic underreporting in many jurisdictions — real numbers are significantly higher
          </p>
        </div>
      )}

      {/* Country bars — all countries */}
      {allCountries.length > 0 && (
        <div className={styles.section}>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)', letterSpacing: '0.1em', marginBottom: '1rem' }}>
            BY COUNTRY · {activeYear} · {allCountries.length} countries reported
          </div>
          <div className={styles.countryBars}>
            {shownCountries.map(([country, count]) => (
              <div key={country} className={styles.countryRow}>
                <span className={styles.countryName}>{country}</span>
                <div className={styles.countryTrack}>
                  <div className={styles.countryFill} style={{ width: `${(count / maxCount) * 100}%` }} />
                </div>
                <span className={styles.countryCount}>{count}</span>
                <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontFamily: 'var(--mono)', minWidth: '3rem', textAlign: 'right' }}>
                  {Math.round((count / total) * 100)}%
                </span>
              </div>
            ))}
          </div>
          {allCountries.length > 15 && (
            <button onClick={() => setShowAllCountries(!showAllCountries)}
              style={{ marginTop: '0.75rem', background: 'none', border: '1px solid var(--border)', borderRadius: '4px', padding: '0.3rem 0.75rem', color: 'var(--text-muted)', fontSize: '0.72rem', fontFamily: 'var(--mono)', cursor: 'pointer' }}>
              {showAllCountries ? `▲ Show fewer` : `▼ Show all ${allCountries.length} countries`}
            </button>
          )}
          <p className={styles.note}>Data covers {`Oct ${activeYear-1} – Sep ${activeYear}`}. Underreporting is severe in regions without trans-specific monitoring.</p>
        </div>
      )}
    </div>
  )
}
