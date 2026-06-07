// ── Feed / News ───────────────────────────────────────────────────────────────

export interface FeedItem {
  id: string
  title: string
  summary: string
  url: string
  source: string
  publishedAt: string
  tags: string[]
  sentiment?: 'positive' | 'negative' | 'neutral'
  sentimentScore?: number
}

export interface DigestResponse {
  variant: string
  items: FeedItem[]
  generatedAt: string
  totalCount: number
}

export interface SentimentStats {
  positive: number
  negative: number
  neutral: number
  total: number
  dominantSentiment: 'positive' | 'negative' | 'neutral'
  bySource: Record<string, { positive: number; negative: number; neutral: number }>
  trend: Array<{ date: string; positive: number; negative: number; neutral: number }>
}

export interface ArticleSummary {
  url: string
  title: string
  summary: string
  keyPoints: string[]
  sentiment: 'positive' | 'negative' | 'neutral'
  tags: string[]
}

// ── Trans Rights ──────────────────────────────────────────────────────────────

export interface CountryRights {
  country: string
  countryCode: string
  score: number
  legalRecognition: boolean
  selfId: boolean
  xMarker: boolean
  nameChange: boolean
  healthcareAccess: boolean
  antidiscrimination: boolean
  sameSecMarriage: boolean
  adoptionRights: boolean
  notes: string
  lastUpdated: string
}

export interface RightsResponse {
  countries: CountryRights[]
  lastUpdated: string
  source: string
}

// ── TMM ───────────────────────────────────────────────────────────────────────

export interface TMMVictim {
  year: number
  country: string
  countryCode: string
  region: string
  age?: number
  occupation?: string
  causeOfDeath?: string
  perpetratorRelationship?: string
}

export interface TMMData {
  totalCount: number
  year: number
  byRegion: Record<string, number>
  byCountry: Record<string, number>
  byYear: Record<string, number>
  yearlyData: Array<{ year: number; total: number; byRegion: Record<string, number>; byCountry: Record<string, number> }>
  percentSexWorkers: number
  percentMigrants: number
  percentUnder30: number
  recentVictims: TMMVictim[]
  lastUpdated: string
  source: string
}

// ── AI Insights ───────────────────────────────────────────────────────────────

export interface Insight {
  id: string
  type: 'trend' | 'anomaly' | 'alert' | 'summary'
  title: string
  body: string
  confidence: number
  model: string
  generatedAt: string
  sources: string[]
}

export interface InsightsResponse {
  insights: Insight[]
  generatedAt: string
  model: string
}

// ── Health ────────────────────────────────────────────────────────────────────

export interface LambdaHealth {
  name: string
  status: 'ok' | 'degraded' | 'error'
  latencyMs?: number
}

export interface HealthResponse {
  status: 'ok' | 'degraded' | 'error'
  lambdas: LambdaHealth[]
  redis: 'ok' | 'error'
  timestamp: string
}

// ── UI ────────────────────────────────────────────────────────────────────────

export type Panel = 'news' | 'rights' | 'tmm' | 'insights' | 'sentiment' | 'legal' | 'media-bias'

export type ScoreLevel = 'high' | 'medium' | 'low' | 'critical'

export function scoreLevel(score: number): ScoreLevel {
  if (score >= 70) return 'high'
  if (score >= 40) return 'medium'
  if (score >= 20) return 'low'
  return 'critical'
}
