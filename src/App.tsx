import { useState } from 'react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { NewsPanel } from '@/panels/NewsPanel'
import { TMMPanel } from '@/panels/TMMPanel'
import { MediaBiasPanel } from '@/panels/MediaBiasPanel'
import { RightsPanel } from '@/panels/RightsPanel'
import { LegalPanel } from '@/panels/LegalPanel'
import { SentimentPanel } from '@/panels/SentimentPanel'
import type { Panel } from '@/types'
import styles from './App.module.css'

const IS_DEV = import.meta.env.DEV

export default function App() {
  const [activePanel, setActivePanel] = useState<Panel>('news')

  return (
    <div className={styles.app}>
      <Header activePanel={activePanel} onPanelChange={setActivePanel} />

      <div className={styles.body}>
        {IS_DEV && <Sidebar activePanel={activePanel} onPanelChange={setActivePanel} />}

        <main className={styles.main} key={activePanel}>
          {activePanel === 'news'      && <NewsPanel />}
          {activePanel === 'tmm'       && <TMMPanel />}
          {activePanel === 'media-bias' && <MediaBiasPanel />}
          {activePanel === 'rights'    && <RightsPanel />}
          {activePanel === 'legal'     && <LegalPanel />}
          {activePanel === 'sentiment' && <SentimentPanel />}
        </main>
      </div>

      {IS_DEV && (
        <footer className={styles.footer}>
          <div className={styles.footerBadges}>
            <span className={styles.badge}>CSP: strict</span>
            <span className={styles.badge}>x-origin-verify ✓</span>
            <span className={styles.badge}>CORS: trans-news.com</span>
            <span className={styles.badge}>TLS 1.3</span>
            <span className={styles.badge}>eu-west-1</span>
            <span className={styles.badge}>EventBridge /15m</span>
          </div>
          <span className={styles.footerRight}>
            Cloudflare WAF · S3 + API GW + Lambda
          </span>
        </footer>
      )}
    </div>
  )
}
