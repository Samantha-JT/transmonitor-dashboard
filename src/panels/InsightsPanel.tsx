import { useState } from 'react'
import { useAutoInsights, useInsights } from '@/hooks/queries'
import { Skeleton, ErrorMessage, Tag } from '@/components/UI'
import styles from './InsightsPanel.module.css'

const DEFAULT_PLACEHOLDER = 'e.g. What is the situation for trans people in Scotland? Or: Summarise the Don\'t Say Trans bill implications.'

function renderMarkdown(text: string): string {
  return text
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>[\s\S]+?<\/li>)(\n(?!<li>)|$)/g, '$1</ul>\n')
    .replace(/(<li>)(?!.*<\/ul>)/g, '<ul>$1')
    .replace(/\n\n+/g, '</p><p>')
    .replace(/\n(?!<)/g, '<br/>')
}

function InsightCard({ text, timestamp }: { text: string; timestamp: string }) {
  const html = renderMarkdown(text)
  return (
    <div className={styles.insightsList}>
      <div className={styles.meta}>
        <Tag variant="blue">Claude Haiku</Tag>
        <span className={styles.metaTime}>{timestamp}</span>
        <span className={styles.metaBadge}>AUTO</span>
      </div>
      <div className={styles.card}>
        <div className={styles.cardBody} dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  )
}

export function InsightsPanel() {
  const [customPrompt, setCustomPrompt] = useState('')
  const [customEnabled, setCustomEnabled] = useState(false)
  const [showCustom, setShowCustom] = useState(false)

  const autoQuery = useAutoInsights()
  const customQuery = useInsights(customPrompt, customEnabled && customPrompt.length > 0)

  const autoData  = autoQuery.data  as Record<string, unknown> | undefined
  const customData = customQuery.data as Record<string, unknown> | undefined

  const autoText: string   = (autoData?.insight   as string) ?? ''
  const customText: string = (customData?.insight  as string) ?? ''

  const now = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  function handleCustomSubmit() {
    setCustomEnabled(true)
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>AI Insights</div>
        <div className={styles.headerSub}>
          Live news briefing · Claude Haiku via Bedrock · grounded in current monitoring data
        </div>
      </div>

      {/* Auto insights — shown by default */}
      {autoQuery.isLoading && (
        <div className={styles.loadingWrap}>
          <div className={styles.loadingLabel}>
            Analysing live news feeds and generating briefing…
          </div>
          <Skeleton lines={8} />
        </div>
      )}
      {autoQuery.error && (
        <ErrorMessage message={`Failed to generate insights — ${(autoQuery.error as Error).message}`} />
      )}
      {autoText && <InsightCard text={autoText} timestamp={now} />}

      {/* Custom prompt toggle */}
      <div className={styles.customSection}>
        <button
          className={styles.customToggle}
          onClick={() => setShowCustom(v => !v)}
        >
          {showCustom ? '↑ Hide custom prompt' : '+ Ask a specific question'}
        </button>

        {showCustom && (
          <div className={styles.promptArea}>
            <textarea
              className={styles.promptInput}
              placeholder={DEFAULT_PLACEHOLDER}
              value={customPrompt}
              onChange={e => { setCustomPrompt(e.target.value); setCustomEnabled(false) }}
              rows={3}
            />
            <button
              className={styles.generateBtn}
              onClick={handleCustomSubmit}
              disabled={customQuery.isLoading || customPrompt.trim().length === 0}
            >
              {customQuery.isLoading ? 'Generating…' : 'Generate'}
            </button>
            {customQuery.isLoading && <Skeleton lines={4} />}
            {customText && <InsightCard text={customText} timestamp={now} />}
          </div>
        )}
      </div>
    </div>
  )
}
