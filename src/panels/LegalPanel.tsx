import { useState, useEffect, useRef } from 'react'
import styles from './LegalPanel.module.css'
import { SectionLabel, Tag } from '@/components/UI'

// ── Types ──────────────────────────────────────────────────────────────────

interface Contribution {
  id: string
  debate_title: string
  house: string
  date: string
  speaker_name: string
  text: string
  url: string
  type: string
  matched_term: string
}

type DbStatus = 'idle' | 'loading' | 'ready' | 'error'

// ── sql.js loader ──────────────────────────────────────────────────────────

declare global {
  interface Window {
    initSqlJs: (config: { locateFile: (f: string) => string }) => Promise<SqlJsStatic>
  }
}

interface SqlJsStatic {
  Database: new (data: ArrayBuffer) => SqlDatabase
}

interface SqlDatabase {
  exec(sql: string, params?: unknown[]): Array<{ columns: string[]; values: unknown[][] }>
  close(): void
}

let dbInstance: SqlDatabase | null = null
let sqlJsReady: Promise<SqlJsStatic> | null = null

function loadSqlJs(): Promise<SqlJsStatic> {
  if (sqlJsReady) return sqlJsReady
  sqlJsReady = new Promise((resolve, reject) => {
    if (window.initSqlJs) { resolve(window.initSqlJs({ locateFile: f => `/sqljs/${f}` })); return }
    const script = document.createElement('script')
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/sql-wasm.js'
    script.onload = () => {
      window.initSqlJs({ locateFile: f => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/${f}` })
        .then(resolve).catch(reject)
    }
    script.onerror = reject
    document.head.appendChild(script)
  })
  return sqlJsReady
}

async function getDb(): Promise<SqlDatabase> {
  if (dbInstance) return dbInstance
  const SQL = await loadSqlJs()
  const bust = new Date().toISOString().slice(0,10).replace(/-/g,'')
  const resp = await fetch('/hansard_trans.db?v=' + bust)
  if (!resp.ok) throw new Error(`DB fetch failed: ${resp.status}`)
  const buf = await resp.arrayBuffer()
  const arr = new Uint8Array(buf)
  dbInstance = new SQL.Database(arr as unknown as ArrayBuffer)
  return dbInstance
}

function queryDb(db: SqlDatabase, sql: string, params: unknown[] = []): Contribution[] {
  const results = db.exec(sql, params)
  if (!results.length) return []
  const { columns, values } = results[0]
  return values.map(row =>
    Object.fromEntries(columns.map((col, i) => [col, row[i]])) as unknown as Contribution
  )
}

// ── Components ─────────────────────────────────────────────────────────────

const HOUSE_COLOUR: Record<string, 'blue' | 'pink' | 'green' | 'warn'> = {
  Commons: 'blue', Lords: 'pink', 'Scottish Parliament': 'green', 'NI Assembly': 'warn',
}

const TYPE_LABELS: Record<string, string> = {
  debate: 'Debate', question: 'Question', written: 'Written',
  statement: 'Statement', committee: 'Committee', westminster_hall: 'WH Debate',
  answer: 'Answer', speech: 'Speech',
}

function ContributionCard({ item, query }: { item: Contribution; query: string }) {
  const text = item.text || ''
  const idx = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1
  const snippet = idx >= 0
    ? text.slice(Math.max(0, idx - 80), idx + 180)
    : text.slice(0, 240)

  const highlighted = query && snippet
    ? snippet.replace(new RegExp(`(${query})`, 'gi'), '<mark>$1</mark>')
    : snippet

  return (
    <a
      href={(() => {
        if (item.url && !item.url.includes('publications.parliament.uk')) return item.url
        if (item.house === 'Scottish Parliament') return `https://www.theyworkforyou.com/sp/?s=transgender&date=${item.date}`
        if (item.house === 'NI Assembly') return `https://www.theyworkforyou.com/ni/?s=transgender&date=${item.date}`
        // Use TheyWorkForYou URL — only for debate type (wrans not reliably indexed)
        const twfyMatch = item.id.match(/publicwhip\/([^/]+)\/([^.]+)\.([\d]+)/)
        if (twfyMatch && twfyMatch[1] === 'debate') {
          const datePart = twfyMatch[2]
          const refPart  = twfyMatch[3]
          return `https://www.theyworkforyou.com/debate/?id=${datePart}.${refPart}.0`
        }
        // Fallback by type
        const term = encodeURIComponent(item.debate_title || item.speaker_name || 'transgender')
        const twfyType = twfyMatch ? twfyMatch[1] : ''
        if (twfyType === 'wrans' || item.type === 'answer') {
          const speaker = encodeURIComponent(item.speaker_name || item.debate_title || 'transgender')
          const h = item.house === 'Lords' ? 'Lords' : 'Commons'
          return `https://hansard.parliament.uk/search/Contributions?searchTerm=${speaker}&house=${h}&startDate=${item.date}&endDate=${item.date}&contributionType=WrittenAnswers`
        }
        if (twfyType === 'wms' || item.type === 'written') {
          return `https://www.theyworkforyou.com/wms/?s=${term}&from=${item.date}&to=${item.date}`
        }
        const h = item.house === 'Lords' ? 'Lords' : 'Commons'
        return `https://hansard.parliament.uk/search/Contributions?searchTerm=${term}&house=${h}&startDate=${item.date}&endDate=${item.date}`
      })()}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.card}
    >
      <div className={styles.cardTop}>
        <div className={styles.cardMeta}>
          <span className={styles.cardDate}>{item.date}</span>
          <Tag variant={HOUSE_COLOUR[item.house] ?? 'blue'}>{item.house}</Tag>
          <Tag variant="gray">{TYPE_LABELS[item.type] ?? item.type}</Tag>
        </div>
      </div>
      <div className={styles.cardTitle}>{item.debate_title || '(untitled debate)'}</div>
      {item.speaker_name && (
        <div className={styles.cardSpeaker}>{item.speaker_name}</div>
      )}
      <div
        className={styles.cardExcerpt}
        dangerouslySetInnerHTML={{ __html: `…${highlighted}…` }}
      />
    </a>
  )
}

// ── Panel ──────────────────────────────────────────────────────────────────

const QUICK_SEARCHES = [
  'transgender', 'Gender Recognition Act', 'puberty blocker',
  'Cass Review', 'gender clinic', 'non-binary', 'trans women',
]

export function LegalPanel() {
  const [dbStatus, setDbStatus] = useState<DbStatus>('idle')
  const [dbProgress, setDbProgress] = useState('')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Contribution[]>([])
  const [total, setTotal] = useState(0)
  const [stats, setStats] = useState<{ total: number; years: string; speakers: string; yearCounts: [string,number][]; topSpeakers: [string,number][]; maxDate: string } | null>(null)
  const [activeTab, setActiveTab] = useState<'search' | 'browse'>('search')
  const [house, setHouse] = useState<'all' | 'Commons' | 'Lords' | 'Scottish Parliament' | 'NI Assembly'>('all')
  const [yearFrom, setYearFrom] = useState('2001')
  const [yearTo, setYearTo] = useState('2026')
  const inputRef = useRef<HTMLInputElement>(null)

  // Load DB on mount
  useEffect(() => {
    setDbStatus('loading')
    setDbProgress('Fetching Hansard database…')
    getDb()
      .then(db => {
        setDbStatus('ready')
        // Load summary stats
        const totalRow = db.exec('SELECT COUNT(*) FROM contributions')[0]
        const total = totalRow?.values[0][0] as number ?? 0
        const yearRows = db.exec(`
          SELECT substr(date,1,4) y, COUNT(*) n 
          FROM contributions 
          GROUP BY y ORDER BY y DESC LIMIT 5
        `)
        const years = yearRows[0]?.values.map(r => `${r[0]}: ${r[1]}`).join(', ') ?? ''
        const yearCounts = (yearRows[0]?.values ?? []).map(r => [String(r[0]), Number(r[1])] as [string,number]).reverse()
        const speakerRows = db.exec(`
          SELECT speaker_name, COUNT(*) n
          FROM contributions
          WHERE speaker_name != ''
          GROUP BY speaker_name ORDER BY n DESC LIMIT 20
        `)
        const speakers = speakerRows[0]?.values.map(r => r[0]).join(', ') ?? ''
        const topSpeakers: [string,number][] = (speakerRows[0]?.values ?? []).map(r => [String(r[0]), Number(r[1])])
        const maxDateRow = db.exec('SELECT MAX(date) FROM contributions')[0]
        const maxDate = String(maxDateRow?.values[0]?.[0] ?? '')
        setStats({ total, years, speakers, yearCounts, topSpeakers, maxDate })
        // Load all contributions most recent first by default
        const recentRows = queryDb(db, `
          SELECT id, debate_title, house, date, speaker_name,
                 text, url, type, matched_term
          FROM contributions
          ORDER BY date DESC
          LIMIT 500
        `)
        setResults(recentRows)
        setTotal(total)
      })
      .catch(e => {
        setDbStatus('error')
        setDbProgress(e.message)
      })
  }, [])

  function doSearch(q: string) {
    if (!q.trim() || dbStatus !== 'ready') return
    const db = dbInstance!

    const houseClause = house !== 'all' ? `AND house = '${house}'` : ''
    const dateClause = `AND date >= '${yearFrom}-01-01' AND date <= '${yearTo}-12-31'`

    try {
      // FTS5 search
      const rows = queryDb(db, `
        SELECT c.id, c.debate_title, c.house, c.date, c.speaker_name,
               c.text, c.url, c.type, c.matched_term
        FROM contributions_fts f
        JOIN contributions c ON c.rowid = f.rowid
        WHERE contributions_fts MATCH ?
        ${houseClause} ${dateClause}
        ORDER BY c.date DESC
        LIMIT 200
      `, [q])

      const countRows = db.exec(`
        SELECT COUNT(*) FROM contributions_fts f
        JOIN contributions c ON c.rowid = f.rowid
        WHERE contributions_fts MATCH ?
        ${houseClause} ${dateClause}
      `, [q])
      const count = countRows[0]?.values[0][0] as number ?? 0

      setResults(rows)
      setTotal(count)
    } catch {
      // FTS parse error — fall back to LIKE
      const rows = queryDb(db, `
        SELECT id, debate_title, house, date, speaker_name,
               text, url, type, matched_term
        FROM contributions
        WHERE (text LIKE ? OR debate_title LIKE ? OR speaker_name LIKE ?)
        ${houseClause} ${dateClause}
        ORDER BY date DESC
        LIMIT 200
      `, [`%${q}%`, `%${q}%`, `%${q}%`])
      setResults(rows)
      setTotal(rows.length)
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter') doSearch(query)
  }

  function quickSearch(term: string) {
    setQuery(term)
    doSearch(term)
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>Legal &amp; Parliament</div>
        <div className={styles.headerSub}>
          Hansard full-text search · {stats ? `${stats.total.toLocaleString()} contributions` : 'loading…'} · 2001–2026{stats?.maxDate ? ` · last updated ${stats.maxDate}` : ''}
        </div>
      </div>

      <div className={styles.tabs}>
        <button className={`${styles.tab} ${activeTab === 'search' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('search')}>🔍 Search Hansard</button>
        <button className={`${styles.tab} ${activeTab === 'browse' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('browse')}>📊 Browse</button>
      </div>

      {dbStatus === 'loading' && (
        <div className={styles.loadingWrap}>
          <div className={styles.loadingBar}>
            <div className={styles.loadingBarFill} />
          </div>
          <div className={styles.loadingMsg}>{dbProgress}</div>
        </div>
      )}

      {dbStatus === 'error' && (
        <div className={styles.errorMsg}>
          ⚠ Failed to load database: {dbProgress}
          <br />
          <small>Ensure hansard_trans.db is deployed to S3.</small>
        </div>
      )}

      {dbStatus === 'ready' && activeTab === 'search' && (
        <div className={styles.searchPane}>
          <div className={styles.searchBar}>
            <input
              ref={inputRef}
              className={styles.searchInput}
              type="text"
              placeholder="Search debates, speakers, topics…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKey}
            />
            <button className={styles.searchBtn} onClick={() => doSearch(query)}>
              Search
            </button>
          </div>

          <div className={styles.filters}>
            <select className={styles.filterSelect}
              value={house} onChange={e => setHouse(e.target.value as typeof house)}>
              <option value="all">All houses</option>
              <option value="Commons">Commons</option>
              <option value="Lords">Lords</option>
              <option value="Scottish Parliament">Scottish Parliament</option>
              <option value="NI Assembly">NI Assembly</option>
            </select>
            <input className={styles.filterYear} type="number" min="2001" max="2026"
              value={yearFrom} onChange={e => setYearFrom(e.target.value)} />
            <span className={styles.filterSep}>–</span>
            <input className={styles.filterYear} type="number" min="2001" max="2026"
              value={yearTo} onChange={e => setYearTo(e.target.value)} />
          </div>

          <div className={styles.quickSearches}>
            {QUICK_SEARCHES.map(term => (
              <button key={term} className={styles.quickBtn} onClick={() => quickSearch(term)}>
                {term}
              </button>
            ))}
          </div>

          {results.length > 0 && (
            <div className={styles.feed}>
              <SectionLabel>
                {query ? `${total.toLocaleString()} results for "${query}" · showing ${results.length}` : `${results.length} most recent contributions`}
              </SectionLabel>
              {results.map(item => (
                <ContributionCard key={item.id} item={item} query={query} />
              ))}
              {total > 50 && (
                <div className={styles.moreHint}>
                  Showing 50 of {total.toLocaleString()} — refine your search for more specific results
                </div>
              )}
            </div>
          )}

          {results.length === 0 && query && (
            <div className={styles.empty}>No results for "{query}"</div>
          )}
        </div>
      )}

      {dbStatus === 'ready' && activeTab === 'browse' && stats && (
        <div className={styles.browsePane}>
          <SectionLabel>Database overview</SectionLabel>
          <div className={styles.statGrid}>
            <div className={styles.statCard}>
              <div className={styles.statValue}>{stats.total.toLocaleString()}</div>
              <div className={styles.statLabel}>Total contributions</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statValue}>2001–2026</div>
              <div className={styles.statLabel}>Date range</div>
            </div>
          </div>
          <SectionLabel>Browse by year — click to search</SectionLabel>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
            {stats.yearCounts.map(([yr, cnt]) => (
              <button key={yr} onClick={() => {
                setActiveTab('search')
                setYearFrom(yr); setYearTo(yr)
                setQuery('transgender'); doSearch('transgender')
              }} style={{
                background: 'var(--surface2)', border: '1px solid var(--border)',
                borderRadius: '4px', padding: '0.3rem 0.6rem', cursor: 'pointer',
                fontFamily: 'var(--mono)', fontSize: '0.72rem', color: 'var(--text2)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1px',
                transition: 'background 0.15s'
              }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface3)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'var(--surface2)')}
              >
                <span style={{ color: 'var(--trans-pink)', fontWeight: 600 }}>{yr}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>{cnt}</span>
              </button>
            ))}
          </div>
          <SectionLabel>Most active speakers — click to search</SectionLabel>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
            {stats.topSpeakers.map(([name, cnt]) => (
              <button key={name} onClick={() => {
                setActiveTab('search')
                setYearFrom('2001'); setYearTo('2026')
                setQuery(name); doSearch(name)
              }} style={{
                background: 'var(--surface2)', border: '1px solid var(--border)',
                borderRadius: '4px', padding: '0.3rem 0.75rem', cursor: 'pointer',
                fontFamily: 'var(--mono)', fontSize: '0.72rem', color: 'var(--text2)',
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                transition: 'background 0.15s'
              }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface3)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'var(--surface2)')}
              >
                <span>{name}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>({cnt})</span>
              </button>
            ))}
          </div>
          <SectionLabel>Browse by topic</SectionLabel>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {['Gender Recognition Act', 'Cass Review', 'puberty blocker', 'Equality Act', 'trans women', 'gender clinic', 'non-binary', 'conversion therapy', 'sport', 'prison', 'bathroom'].map(topic => (
              <button key={topic} onClick={() => {
                setActiveTab('search')
                setYearFrom('2001'); setYearTo('2026')
                setQuery(topic); doSearch(topic)
              }} className={styles.quickBtn}>
                {topic}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
