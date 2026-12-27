import { render } from 'preact'
import { Database } from '../db'
import { content, hydrate, progress } from '../store'
import { route } from '../router'
import { buildContent } from '../../content/content'
import type { RawContent } from '../../content/types'
import '../../styles/tokens.css'
import Addis from './Addis'
import { portrait } from './art'

declare const ADDIS_CONTENT: Pick<RawContent, 'audio' | 'phrases' | 'numbers'>

function OfflineEdition() {
  if (route.value[0] === 'addis' || !location.hash) return <Addis profile={null} />
  return <main class="offline-cover">
    <img alt="" src={portrait('cover')} />
    <article>
      <b>ፊ　Fidel · Offline edition</b>
      <h1>Echoes of Addis</h1>
      <p>Find three missing radio broadcasts, meet the people of Addis and practice Amharic.</p>
      <a href="#/addis">Resume your ride →</a>
      <p>Fidel XP earned here · {progress.value.totalXP}</p>
      <small>This browser saves the offline game separately from Fidel Web. The game works offline. Links to historical sources need a connection.</small>
    </article>
  </main>
}

async function start() {
  content.value = buildContent({
    ...ADDIS_CONTENT, fidelChart: [], patterns: [], vocabulary: [], conversations: [], culturalNotes: [],
    readingPassages: [], sentenceExercises: [], scenes: [], glyphStrokeWidths: {},
  })
  try {
    const db = await Database.open('echoes-of-addis-offline')
    hydrate(db, await db.load())
  } catch {
    console.warn('Offline ride storage unavailable. Starting a temporary session.')
  }
  const root = document.getElementById('root')!
  root.replaceChildren()
  render(<OfflineEdition />, root)
}

void start()
