import { useEffect, useState } from 'preact/hooks'
import { playContent, playing, stop } from '../audio'
import type { Cue } from './street-language'
import { Symbol } from './ui'
import './street-phrases.css'

export function StreetPhrases({ clips, labels }: { clips: readonly Cue[]; labels?: readonly string[] }) {
  const [unavailable, failed] = useState(false)
  useEffect(() => () => {
    if (clips.some(c => playing.value === c.kind + ':' + c.id)) stop()
  }, [clips])
  return <>
    <small>Generated pronunciation</small>
    <div class="ride-direction-clips">
      {clips.map(({ kind, id, am, gloss }, i) => {
        const active = playing.value === kind + ':' + id
        return <button key={id} aria-pressed={active} onClick={async () => {
          if (active) return stop()
          failed(false)
          if (await playContent(kind, id) === 'failed') failed(true)
        }}>
          <Symbol name="speaker" />
          <span><b lang="am">{am}</b> {labels ? <small>{gloss} · {labels[i]}</small> : gloss}</span>
        </button>
      })}
    </div>
    {unavailable && <small role="status">Recording unavailable.</small>}
  </>
}
