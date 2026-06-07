import { useQuery, useMutation } from '@tanstack/react-query'
import { api } from '@/api/client'
import { RIGHTS_DATA } from '@/data/rightsData'
import type { RightsResponse, CountryRights } from '@/types'

export const STALE = {
  mediaBias: 5 * 60 * 1000,
  digest:   5 * 60 * 1000,
  sentiment: 10 * 60 * 1000,
  rights:   60 * 60 * 1000,
  tmm:      60 * 60 * 1000,
  health:   30 * 1000,
  insights: 60 * 60 * 1000,  // 1 hour — cached in Redis on the Lambda
}

export function useNewsFeed() {
  return useQuery({
    queryKey: ['news', 'feed'],
    queryFn: () => api.news.listFeedDigest(),
    staleTime: STALE.digest,
    retry: 2,
  })
}

export function useSentimentStats() {
  return useQuery({
    queryKey: ['news', 'sentiment'],
    queryFn: () => api.news.sentimentStats(),
    staleTime: STALE.sentiment,
    retry: 2,
  })
}

export function useTMMData() {
  return useQuery({
    queryKey: ['tmm'],
    queryFn: () => api.tmm.getData(),
    staleTime: STALE.tmm,
    retry: 2,
  })
}

// Rights data comes from local accurate dataset, not the Lambda
// The Lambda scores are unreliable; TGEU 2024 data is embedded directly
export function useMediaBiasSources() {
  return useQuery({
    queryKey: ['media-bias', 'sources'],
    queryFn: () => api.mediaBias.getSources(),
    staleTime: STALE.mediaBias,
    retry: 2,
  })
}

export function useMediaBiasSource(domain: string) {
  return useQuery({
    queryKey: ['media-bias', 'source', domain],
    queryFn: () => api.mediaBias.getSource(domain),
    staleTime: STALE.mediaBias,
    retry: 2,
    enabled: !!domain,
  })
}

export function useRightsAll() {
  return useQuery({
    queryKey: ['rights', 'local'],
    queryFn: (): RightsResponse => ({
      countries: RIGHTS_DATA.map((r): CountryRights => ({
        country:           r.country,
        countryCode:       r.iso2,
        score:             r.score,
        legalRecognition:  r.legalRecognition,
        selfId:            r.selfId,
        xMarker:           r.xMarker,
        nameChange:        r.nameChange,
        healthcareAccess:  r.healthcareAccess,
        antidiscrimination: r.antidiscrimination,
        sameSecMarriage:   r.sameSecMarriage,
        adoptionRights:    r.adoptionRights,
        notes:             r.notes,
        lastUpdated:       '2024',
      })),
      lastUpdated: '2024',
      source: 'TGEU Trans Rights Map 2024',
    }),
    staleTime: Infinity, // static data
  })
}

export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: () => api.health.check(),
    staleTime: STALE.health,
    refetchInterval: STALE.health,
    retry: 1,
  })
}

// Auto-generated insights — fetched on mount, cached 1 hour
// Uses live news feed as context for grounded analysis
export function useAutoInsights() {
  const newsFeed = useNewsFeed()

  // Build context from live news items
  const newsContext = (() => {
    const items = newsFeed.data?.items ?? []
    if (items.length === 0) return ''
    const headlines = items
      .slice(0, 30)
      .map(i => `- [${i.tags[0]?.toUpperCase()}] ${i.title} (${i.source}, ${i.publishedAt.slice(0, 10)})`)
      .join('\n')
    return `\n\nCurrent news headlines from monitoring feeds:\n${headlines}`
  })()

  const prompt = `You are the AI analyst for TransMonitor, a real-time global monitoring dashboard for transgender rights and safety.

Based on the current news and developments below, provide a comprehensive briefing covering:

## Legislative & Legal
Summarise the most significant current legislative threats and advances — bills, court rulings, government policies. Be specific about which countries and what the impact is.

## Healthcare Access
What is happening with healthcare access for trans people — NHS waiting times, puberty blocker bans, care bans, positive developments.

## Safety & Violence
Current safety situation globally — murder rates, hate crime trends, protest movements, police responses.

## UK Specific
Given the EHRC guidance, GRA reform stagnation, and NHS situation, what is the current picture for trans people in the UK specifically?

## Key Developments This Week
The 3-5 most important things happening right now that trans people and allies should know about.

Be direct, factual, and specific. Reference real organisations, bills, and cases where mentioned in the news context. This briefing will be read by trans people and advocates who need accurate current information.${newsContext}`

  return useQuery({
    queryKey: ['insights', 'auto', newsContext.slice(0, 100)],
    queryFn: () => api.insights.generate(prompt),
    staleTime: STALE.insights,
    enabled: !newsFeed.isLoading, // wait for news to load first
    retry: 1,
  })
}

export function useInsights(prompt: string, enabled: boolean) {
  return useQuery({
    queryKey: ['insights', prompt],
    queryFn: () => api.insights.generate(prompt),
    staleTime: STALE.insights,
    enabled,
    retry: 1,
  })
}

export function useSummarizeArticle() {
  return useMutation({
    mutationFn: (url: string) => api.news.summarizeArticle(url),
  })
}
