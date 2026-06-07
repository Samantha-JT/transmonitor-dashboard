import { StatusDot, SectionLabel } from './UI'
import { useHealth } from '@/hooks/queries'
import type { Panel } from '@/types'
import styles from './Sidebar.module.css'

const DOMAINS: { id: Panel; label: string; count: string }[] = [
  { id: 'news',      label: 'News & Digest',   count: '6 feeds' },
  { id: 'tmm',       label: 'Murder Monitor',  count: '54 countries' },
  { id: 'rights',    label: 'Trans Rights',    count: '54 countries' },
  { id: 'insights',  label: 'AI Insights',     count: 'Claude Haiku' },
  { id: 'sentiment', label: 'Sentiment',       count: 'Media analysis' },
]

const LAMBDAS = [
  'feed-digest', 'feed-ingestor', 'ai-insights',
  'news-digest', 'news-extra', 'sentiment-stats',
  'trans-rights', 'tmm-data', 'rss-proxy', 'health',
]

interface SidebarProps {
  activePanel: Panel
  onPanelChange: (panel: Panel) => void
}

export function Sidebar({ activePanel, onPanelChange }: SidebarProps) {
  const { data: health } = useHealth()

  function getLambdaStatus(name: string) {
    if (!health) return 'ok' as const
    const lambda = health.lambdas?.find(l => l.name.includes(name))
    return lambda?.status ?? 'ok'
  }

  return (
    <aside className={styles.sidebar}>
      <div className={styles.section}>
        <SectionLabel>Data Domains</SectionLabel>
        {DOMAINS.map(({ id, label, count }) => (
          <button
            key={id}
            className={`${styles.domainBtn} ${activePanel === id ? styles.domainBtnActive : ''}`}
            onClick={() => onPanelChange(id)}
          >
            <StatusDot status={id === 'tmm' ? 'pink' : id === 'rights' ? 'blue' : 'blue'} />
            <span className={styles.domainLabel}>{label}</span>
            <span className={styles.domainCount}>{count}</span>
          </button>
        ))}
      </div>

      <div className={styles.section}>
        <SectionLabel>Lambda Health</SectionLabel>
        <div className={styles.healthGrid}>
          {LAMBDAS.map(name => (
            <div key={name} className={styles.healthChip}>
              <StatusDot status={getLambdaStatus(name)} />
              <span className={styles.healthName}>{name.replace('transmonitor-prod-', '')}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.section}>
        <SectionLabel>Infrastructure</SectionLabel>
        <div className={styles.infraList}>
          <div className={styles.infraRow}>
            <span className={styles.infraName}>Cloudflare WAF</span>
            <StatusDot status="ok" />
          </div>
          <div className={styles.infraRow}>
            <span className={styles.infraName}>API Gateway</span>
            <StatusDot status={health?.status === 'ok' ? 'ok' : 'degraded'} />
          </div>
          <div className={styles.infraRow}>
            <span className={styles.infraName}>ElastiCache Redis</span>
            <StatusDot status={health?.redis === 'ok' ? 'ok' : 'error'} />
          </div>
          <div className={styles.infraRow}>
            <span className={styles.infraName}>Bedrock eu-west-1</span>
            <StatusDot status="ok" />
          </div>
          <div className={styles.infraRow}>
            <span className={styles.infraName}>S3 static</span>
            <StatusDot status="ok" />
          </div>
        </div>
      </div>
    </aside>
  )
}
