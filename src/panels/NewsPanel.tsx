import { useState } from 'react'
import { useNewsFeed, useSummarizeArticle } from '@/hooks/queries'
import { Tag, Skeleton, ErrorMessage } from '@/components/UI'
import type { FeedItem } from '@/types'
import styles from './NewsPanel.module.css'

function sentimentTag(s?: string) {
  if (s === 'positive') return <Tag variant="green">Positive</Tag>
  if (s === 'negative') return <Tag variant="pink">Negative</Tag>
  return null
}

function tagVariant(tag: string) {
  const t = tag.toLowerCase()
  if (['legal', 'rights', 'policy'].includes(t)) return 'blue' as const
  if (['safety', 'healthcare', 'violence'].includes(t)) return 'pink' as const
  if (['progress', 'win', 'landmark'].includes(t)) return 'green' as const
  if (['legislation', 'bill', 'ban'].includes(t)) return 'warn' as const
  return 'gray' as const
}

interface ArticleDrawerProps {
  item: FeedItem
  onClose: () => void
}

function ArticleDrawer({ item, onClose }: ArticleDrawerProps) {
  const summarize = useSummarizeArticle()

  return (
    <div className={styles.drawer}>
      <div className={styles.drawerHeader}>
        <button className={styles.drawerClose} onClick={onClose} aria-label="Close">
          ✕
        </button>
        <span className={styles.drawerSource}>{item.source}</span>
      </div>

      <h2 className={styles.drawerTitle}>{item.title}</h2>
      <p className={styles.drawerMeta}>
        {new Date(item.publishedAt).toLocaleDateString('en-GB', {
          day: 'numeric', month: 'short', year: 'numeric',
          hour: '2-digit', minute: '2-digit',
        })}
      </p>

      <div className={styles.drawerTags}>
        {item.tags.map(t => <Tag key={t} variant={tagVariant(t)}>{t}</Tag>)}
        {sentimentTag(item.sentiment)}
      </div>

      {item.summary && (
        <p className={styles.drawerSummary}>{item.summary}</p>
      )}

      {!summarize.data && !summarize.isPending && (
        <button
          className={styles.summarizeBtn}
          onClick={() => summarize.mutate(item.url)}
        >
          Generate AI summary
        </button>
      )}

      {summarize.isPending && <Skeleton lines={4} />}

      {summarize.data && (
        <div className={styles.aiSummary}>
          <div className={styles.aiSummaryLabel}>AI Summary · Claude Haiku</div>
          <p className={styles.aiSummaryText}>{summarize.data.summary}</p>
          {summarize.data.keyPoints.length > 0 && (
            <ul className={styles.keyPoints}>
              {summarize.data.keyPoints.map((kp, i) => (
                <li key={i}>{kp}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.readMore}
      >
        Read full article ↗
      </a>
    </div>
  )
}

export function NewsPanel() {
  const { data, isLoading, error, refetch } = useNewsFeed()
  const [selected, setSelected] = useState<FeedItem | null>(null)

  if (isLoading) return <Skeleton lines={8} />

  if (error) {
    return (
      <div className={styles.errorState}>
        <ErrorMessage message={`Failed to load news feed — ${(error as Error).message}`} />
        <div className={styles.errorHint}>
          <p>Check that <code>VITE_API_BASE</code> points to the live API:</p>
          <pre>VITE_API_BASE=https://trans-news.com/api npm run dev</pre>
        </div>
        <button className={styles.retryBtn} onClick={() => refetch()}>
          Retry
        </button>
      </div>
    )
  }

  const items = data?.items ?? []
  const top = items[0]
  const rest = items.slice(1)

  if (selected) {
    return <ArticleDrawer item={selected} onClose={() => setSelected(null)} />
  }

  return (
    <div className={styles.panel}>
      {top && (
        <button className={styles.hero} onClick={() => setSelected(top)}>
          <div className={styles.heroLabel}>Top story · trans digest</div>
          <h1 className={styles.heroTitle}>{top.title}</h1>
          <div className={styles.heroMeta}>
            <span>{top.source}</span>
            {top.tags.slice(0, 2).map(t => <Tag key={t} variant={tagVariant(t)}>{t}</Tag>)}
            {sentimentTag(top.sentiment)}
          </div>
        </button>
      )}

      <div className={styles.divider} />

      <ol className={styles.list}>
        {rest.map((item, i) => (
          <li key={item.id}>
            <button className={styles.item} onClick={() => setSelected(item)}>
              <span className={styles.index}>{String(i + 2).padStart(2, '0')}</span>
              <div className={styles.itemBody}>
                <div className={styles.itemTitle}>{item.title}</div>
                <div className={styles.itemMeta}>
                  <span>{item.source}</span>
                  {item.tags.slice(0, 2).map(t => (
                    <Tag key={t} variant={tagVariant(t)}>{t}</Tag>
                  ))}
                  {sentimentTag(item.sentiment)}
                </div>
              </div>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
