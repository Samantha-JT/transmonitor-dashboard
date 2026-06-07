import type {
  DigestResponse,
  FeedItem,
  ArticleSummary,
  RightsResponse,
  CountryRights,
  TMMData,
  InsightsResponse,
  HealthResponse,
} from '@/types'

export const API_BASE = import.meta.env.VITE_API_BASE ?? '/api'

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

async function get<T>(path: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(`${API_BASE}${path}`, window.location.origin)
  if (params) Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))
  const res = await fetch(url.toString(), {
    credentials: 'omit',
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new ApiError(res.status, `${path} failed: ${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new ApiError(res.status, `${path} failed: ${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}

// ── News feed normalisation ───────────────────────────────────────────────────

interface RawFeedItem {
  title: string
  link: string
  source: string
  publishedAt: number
  importanceScore: number
  isAlert: boolean
  threat?: { level: string; category: string; confidence: number }
}

interface NewsFeedRaw {
  categories: Record<string, { items: RawFeedItem[] }>
  generatedAt: string
}

// Sources that frequently publish off-topic content — require keyword match
const NOISY_SOURCES = new Set([
  'Reuters Trans Coverage', 'Reuters LGBT', 'Washington Post Trans',
  'NYT Trans Coverage', 'Asia-Pacific Trans News', 'LatAm Trans Rights',
])

// Title must contain at least one trans-related keyword for noisy sources
const TRANS_KEYWORDS = [
  'trans', 'transgender', 'nonbinary', 'non-binary', 'gender', 'lgbtq', 'lgbt',
  'queer', 'transition', 'pronouns', 'dysphoria', 'detrans', 'enby',
]

function titleIsTransRelevant(title: string): boolean {
  const lower = title.toLowerCase()
  return TRANS_KEYWORDS.some(kw => lower.includes(kw))
}

function isTransRelevant(item: RawFeedItem, category: string): boolean {
  // Always include items from core trans-specific categories
  const transCategories = new Set(['legal', 'healthcare', 'safety', 'wins'])
  if (transCategories.has(category)) return true

  // For community/international/uk-press — require keyword match for noisy sources
  if (NOISY_SOURCES.has(item.source)) {
    return titleIsTransRelevant(item.title)
  }

  // For other sources in broader categories — require decent importance score
  if (category === 'mainstream' || category === 'uk-press') {
    return item.importanceScore >= 25 && titleIsTransRelevant(item.title)
  }

  return item.importanceScore >= 18
}

function normaliseFeedItems(raw: NewsFeedRaw): DigestResponse {
  const seen = new Set<string>()
  const items: FeedItem[] = []
  const categoryOrder = ['legal', 'safety', 'healthcare', 'wins', 'international', 'uk-press', 'community', 'mainstream']
  const sorted = Object.entries(raw.categories).sort(([a], [b]) => {
    return (categoryOrder.indexOf(a) === -1 ? 99 : categoryOrder.indexOf(a)) -
           (categoryOrder.indexOf(b) === -1 ? 99 : categoryOrder.indexOf(b))
  })
  for (const [category, { items: catItems }] of sorted) {
    for (const item of catItems) {
      if (!item.link || seen.has(item.link)) continue
      if (!isTransRelevant(item, category)) continue
      seen.add(item.link)
      items.push({
        id:            item.link,
        title:         item.title,
        summary:       '',
        url:           item.link,
        source:        item.source,
        publishedAt:   new Date(item.publishedAt).toISOString(),
        tags:          [category],
        sentiment:     item.threat?.level === 'THREAT_LEVEL_HIGH' || item.threat?.level === 'THREAT_LEVEL_MEDIUM'
                         ? 'negative' : item.isAlert ? 'negative' : undefined,
        sentimentScore: item.threat?.confidence,
      })
    }
  }
  items.sort((a, b) => {
    const aScore = raw.categories[a.tags[0]]?.items.find(i => i.link === a.url)?.importanceScore ?? 0
    const bScore = raw.categories[b.tags[0]]?.items.find(i => i.link === b.url)?.importanceScore ?? 0
    return bScore !== aScore ? bScore - aScore : new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  })
  return { variant: 'trans', items, generatedAt: raw.generatedAt, totalCount: items.length }
}

// ── TMM normalisation ─────────────────────────────────────────────────────────
// Actual shape: { latest: { year, period, total, byRegion, byCountry }, yearlyData: [{year, total}] }
// Embedded TGEU historical data (source: transrespect.org/en/trans-murder-monitoring/)
const TMM_HISTORICAL: Record<string, number> = {
  '2008': 138, '2009': 162, '2010': 179, '2011': 228,
  '2012': 265, '2013': 238, '2014': 226, '2015': 271,
  '2016': 295, '2017': 325, '2018': 369, '2019': 331,
  '2020': 350, '2021': 375, '2022': 327, '2023': 321,
  '2024': 350,
}

interface TMMRaw {
  latest: {
    year: number
    period: string
    total: number
    byRegion: Record<string, number>
    byCountry: Record<string, number>
  }
  yearlyData: Array<{ year: number; total: number; byRegion: Record<string, number>; byCountry: Record<string, number> }>
  byYear?: Record<string, number>
  historicalTotals?: Array<{ year: number; total: number }>
  percentSexWorkers?: number
  percentMigrants?: number
  percentUnder30?: number
  allTimeTotalSince2008?: number
}

async function fetchTMM(): Promise<TMMData> {
  const raw = await get<TMMRaw>("/tmm/v1/get-data")
  const l = raw.latest

  // Use live byYear from Lambda; fall back to embedded historical only if absent
  const byYear: Record<string, number> = raw.byYear ?? { ...TMM_HISTORICAL }
  for (const p of raw.yearlyData ?? []) {
    byYear[String(p.year)] = p.total
  }
  // Ensure the latest year from Lambda is always current
  if (l.year && l.total) {
    byYear[String(l.year)] = l.total
  }

  return {
    totalCount:        l.total,
    year:              l.year,
    byRegion:          l.byRegion ?? {},
    byCountry:         l.byCountry ?? {},
    byYear,
    yearlyData:         raw.yearlyData ?? [],
    percentSexWorkers: raw.percentSexWorkers ?? 94,
    percentMigrants:   raw.percentMigrants   ?? 36,
    percentUnder30:    raw.percentUnder30    ?? 70,
    recentVictims:     [],
    lastUpdated:       new Date().toISOString(),
    source:            `TGEU TMM · ${l.period}`,
  }
}

// ── Rights normalisation ──────────────────────────────────────────────────────
// Lambda accepts ISO2 codes (gb, de, fr...) and returns:
// { name, iso2, totalScore, criteria: { legalGenderRecognition, selfDetermination, ... } }

interface RightsRaw {
  name: string
  iso2: string
  totalScore: number
  criteria?: {
    legalGenderRecognition?:  boolean | number
    selfDetermination?:       boolean | number
    xMarker?:                 boolean | number
    nameChange?:              boolean | number
    healthcareAccess?:        boolean | number
    antidiscrimination?:      boolean | number
    samesexMarriage?:         boolean | number
    adoptionRights?:          boolean | number
    [key: string]: boolean | number | undefined
  }
  error?: string
}

function bool(v: boolean | number | undefined): boolean {
  return v === true || v === 1
}

function normaliseRights(raw: RightsRaw, fallbackName: string): CountryRights {
  const c = raw.criteria ?? {}
  return {
    country:           raw.name || fallbackName,
    countryCode:       raw.iso2 || '',
    score:             raw.totalScore ?? 0,
    legalRecognition:  bool(c.legalGenderRecognition),
    selfId:            bool(c.selfDetermination),
    xMarker:           bool(c.xMarker),
    nameChange:        bool(c.nameChange),
    healthcareAccess:  bool(c.healthcareAccess),
    antidiscrimination: bool(c.antidiscrimination),
    sameSecMarriage:   bool(c.samesexMarriage),
    adoptionRights:    bool(c.adoptionRights),
    notes:             '',
    lastUpdated:       '2024',
  }
}

// ISO2 codes that work with the Lambda (confirmed: gb, GB both work)
const KEY_COUNTRIES: [string, string][] = [
  ['Iceland',       'is'],
  ['Malta',         'mt'],
  ['Denmark',       'dk'],
  ['Belgium',       'be'],
  ['Spain',         'es'],
  ['Germany',       'de'],
  ['Netherlands',   'nl'],
  ['Portugal',      'pt'],
  ['Finland',       'fi'],
  ['Ireland',       'ie'],
  ['France',        'fr'],
  ['United Kingdom','gb'],
  ['Sweden',        'se'],
  ['Norway',        'no'],
  ['Switzerland',   'ch'],
  ['Austria',       'at'],
  ['Italy',         'it'],
  ['Poland',        'pl'],
  ['Hungary',       'hu'],
  ['Russia',        'ru'],
  ['Turkey',        'tr'],
  ['United States', 'us'],
  ['Canada',        'ca'],
  ['Argentina',     'ar'],
  ['Brazil',        'br'],
  ['India',         'in'],
  ['Japan',         'jp'],
  ['South Africa',  'za'],
  ['Kenya',         'ke'],
  ['Nigeria',       'ng'],
]

async function fetchAllRights(): Promise<RightsResponse> {
  const results = await Promise.allSettled(
    KEY_COUNTRIES.map(async ([name, iso2]) => {
      const raw = await get<RightsRaw>(`/rights/${iso2}`)
      if (raw.error) throw new Error(raw.error)
      return normaliseRights(raw, name)
    })
  )
  const countries = results
    .filter((r): r is PromiseFulfilledResult<CountryRights> => r.status === 'fulfilled')
    .map(r => r.value)
  return { countries, lastUpdated: new Date().toISOString(), source: 'TGEU Trans Rights Map 2024' }
}

// ── Public API ────────────────────────────────────────────────────────────────

export const api = {
  news: {
    listFeedDigest:   async () => normaliseFeedItems(await get<NewsFeedRaw>('/news/v1/list-feed-digest')),
    sentimentStats:   async () => {
      const raw = await get<{history: Array<{date:string;positive:number;negative:number;neutral:number;total:number;outletBreakdown?:Array<{type:string;positive:number;negative:number;neutral:number;total:number}>;sourceBreakdown?:Array<{name:string;positive:number;negative:number;neutral:number;total:number}>}>;variant:string}>('/news/v1/sentiment-stats?variant=trans&days=30')
      const history = raw.history ?? []
      const latest = history[history.length - 1]
      if (!latest) return { positive: 0, negative: 0, neutral: 0, total: 0, dominantSentiment: 'neutral' as const, bySource: {}, trend: [] }
      const bySource: Record<string, {positive:number;negative:number;neutral:number}> = {}
      for (const sb of latest.sourceBreakdown ?? []) {
        bySource[sb.name] = { positive: sb.positive, negative: sb.negative, neutral: sb.neutral }
      }
      const dom = latest.positive > latest.negative ? 'positive' : latest.negative > latest.positive ? 'negative' : 'neutral'
      return { positive: latest.positive, negative: latest.negative, neutral: latest.neutral, total: latest.total, dominantSentiment: dom as 'positive'|'negative'|'neutral', bySource, trend: history.map(h => ({ date: h.date, positive: h.positive, negative: h.negative, neutral: h.neutral })) }
    },
    summarizeArticle: (url: string)     => post<ArticleSummary>('/news/v1/summarize-article', { url }),
  },
  rights: {
    getAll:     fetchAllRights,
    getCountry: (iso2: string)          => get<RightsRaw>(`/rights/${iso2}`),
  },
  mediaBias: {
    getSources: async () => {
      const data = await get<{ sources: Array<{
        domain: string
        name: string
        editorialBias: string
        articleCount: number
        avgScore: number | null
        avgLabel: string | null
        lastSeenAt: string | null
      }> }>('/media/v1/sources')
      return data
    },
    getSource: async (domain: string) => {
      const data = await get<{
        domain: string
        name: string
        editorialBias: string
        articleCount: number
        avgScore: number | null
        avgLabel: string | null
        articles: Array<{
          id: string
          url: string
          archiveUrl?: string
          title: string
          publishedAt: string
          domain: string
          score: number
          label: string
          reason: string
          scoredAt: string
        }>
      }>(`/media/v1/source/${encodeURIComponent(domain)}`)
      return data
    },
  },
  tmm: {
    getData: fetchTMM,
  },
  insights: {
    generate: (prompt: string, context?: string) => post<InsightsResponse>('/insights', { prompt, context }),
  },
  health: {
    check: () => get<HealthResponse>('/health'),
  },
}
