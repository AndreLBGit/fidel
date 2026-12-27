import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { collected, collectNote, fieldStops, remaining, type FieldStop } from './field-guide'
import type { Journey } from './journey'
import { Panel, Symbol } from './ui'
import type { Lens } from './view'
import './field-guide.css'

type NoteProps = {
  s: Journey
  entry: FieldStop
  save: (s: Journey) => void
  close: () => void
  map: (focus: FieldStop) => void
  next: (stop: FieldStop) => void
  play: () => void
  draw?: (lens: Lens) => HTMLCanvasElement | null
}

const stamps = {
  palace: 'M6 45h52M8 43V19h48v24M22 43V14h20v29M20 14h24M12 23v16m6-16v16m28-16v16m6-16v16M27 43v-9h10v9m-10-24h10v9H27zM23 30h18M16 49h32',
  lake: 'M6 40q26 9 52 0M10 46q22 7 44 0M8 34q24 6 48 0M31 34C31 11 12 10 12 25m21 9c0-23 19-24 19-9M32 9v23M20 29c0-7 9-4 9 5m6 0c0-9 9-13 9-5',
  square: 'M6 14h52v9M6 21c0 17 19 28 45 28M12 21c0 14 17 23 39 23M18 21c0 11 14 18 33 18M24 21c0 8 12 13 27 13M30 21c0 5 10 8 21 8M42 14V6h12l-5 4h-7',
  pitch: 'M5 12h54v34H5zM32 12v34M5 21h11v16H5m54-16H48v16h11M39 29a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  medhane: 'M7 47h50M10 44V29h44v15M8 29h48M17 29C7 19 20 13 20 13s13 6 3 16m18 0C31 19 44 13 44 13s13 6 3 16M23 29C12 17 32 7 32 7s20 10 9 22M20 34v10m7-10v10m10-10v10m7-10v10',
  dembel: 'M6 48h52M14 46V17l22-7 14 6v30M37 11v35m-23-24 22-6 14 6m-36 6 22-5 14 5m-36 6 22-4 14 4m-36 6 22-3 14 3',
  hall: 'M5 47h54M10 43V22h44v21M5 22h54M19 21c2-9 24-9 26 0m-28 3v19m8-19v19m7-19v19m7-19v19m8-19v19M11 34h42',
  union: 'M5 48h54M33 44V12l15-5 5 4v33M47 10v33m-8-25v12M7 44V34q12-14 28 0v10M7 35h28M12 39v5m6-5v5m6-5v5m6-5v5',
  martyrs: 'M14 49h36M19 45h26V35H19zM26 34 29 12l3-6 3 6 3 22M32 12v17m-8 11h16',
  victory: 'M15 49h34M20 45h24l-4-8H24zM27 36V20h10v16M25 19h14M26 16l1-6h9l3-4 3 6h-5v4m-6-4v4M27 11l-5-3',
  trinity: 'M6 48h52M10 45V22h8v23m28 0V22h8v23M9 22l5-7 5 7m26 0 5-7 5 7M20 30h24q2-14-12-19-14 5-12 19ZM32 7v8m-4-5h8M26 45v-6a6 6 0 0 1 12 0v6',
  science: 'M5 48h54M8 36v7h48v-7M7 34c0-11 50-11 50 0S7 45 7 34ZM19 34c0-5 26-5 26 0S19 39 19 34ZM17 23a16 16 0 0 1 31 0',
  stGeorge: 'M6 47h52M10 44V29l22-15 22 15v15M7 30h50M22 29l10-15 10 15M32 6v9m-4-6h8M21 33v11m21-11v11M28 44v-5a4 4 0 1 1 8 0v5',
  taitu: 'M5 48h54M10 44V22h44v22M5 22l9-10h36l9 10ZM8 34h48M16 26v18m8-18v18m16-18v18m8-18v18M10 30h44M28 44v-6h8v6',
  anwar: 'M5 48h54M8 44V18l4-9 4 9v26M6 22h12M22 44V29h32v15M21 29c-1-18 33-18 34 0M38 10v5M32 44v-4q6-13 12 0v4',
  lion: 'M10 48h44M17 44h30V31H17zM13 30h38M20 26l2-12h17l5-6 6 3 2 7h-7l-2 8m-5 0 1-8-10 2-1 6m-6-12q-10-12-10 4',
}

export function FieldNote({ s, entry, save, close, map, next, draw, play }: NoteProps) {
  const [feedback, report] = useState('')
  const [reward, award] = useState(0)
  const [enlarged, enlarge] = useState(false)
  const frame = useRef<HTMLCanvasElement>(null)
  const done = s.done.includes(entry.id)
  const ahead = remaining(s, entry.trail)
  const seen = collected(s)
  const trail = fieldStops.filter(stop => stop.trail === entry.trail)
  const nextTrail = fieldStops.find(stop => !s.done.includes(stop.id))

  useLayoutEffect(() => {
    const card = frame.current
    if (!draw || !card) return
    const image = draw({ yaw: 0, pitch: 0, zoom: 1, portrait: false, landmark: entry })
    const ctx = card.getContext('2d')
    if (!image || !ctx || !image.width) return
    const side = Math.min(image.width, image.height)
    ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, card.width, card.height)
    card.hidden = false
  }, [entry, !!draw])

  function answer(pick: number) {
    const next = collectNote(s, entry, pick)
    if (next === s) {
      report(pick !== entry.answer ? 'Take another look at the note and try again.' : 'Move closer to the landmark.')
      return
    }
    award(next.xp - s.xp)
    save(next)
  }

  return <Panel label="Field note" close={close}>
    <div class="ride-eyebrow"><Symbol name="trail" /> {entry.trail}</div>
    <div class={'ride-field-cover' + (enlarged ? ' enlarged' : '')}>
      <div><h2>{entry.name}</h2><span lang="am">{entry.am}</span>
        <small>{entry.area} · Stop {trail.indexOf(entry) + 1} of {trail.length}</small></div>
      <button class="ride-stamp" aria-expanded={enlarged} aria-label={(enlarged ? 'Shrink ' : 'Enlarge ') + entry.name}
        onClick={() => enlarge(!enlarged)}>
        <svg viewBox="0 0 64 56" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d={stamps[entry.key]} />
        </svg>
        {draw && <canvas ref={frame} width={540} height={540} hidden aria-label={'Street view of ' + entry.name} />}
        <span aria-hidden="true">{enlarged ? '−' : '+'}</span>
      </button>
    </div>
    <p class="ride-field-text">{entry.text}</p>
    <a class="ride-field-source" href={entry.source} target="_blank" rel="noopener noreferrer">Read the source online ↗</a>
    {done ? <>
      <div role="status" class="ride-field-result"><b><Symbol name="check" /> {ahead ? 'Field note collected' : 'Trail complete'}</b>
        {reward > 0 && <span>+{reward} game XP</span>}
        <small>{seen.length} / {fieldStops.length} places · {ahead ? entry.trail : nextTrail ? 'Choose a new walk' : 'All walks complete'}</small>
      </div>
      <div class="ride-actions">
        {ahead && <button class="ride-primary" onClick={() => next(ahead)}><Symbol name="compass" /> Guide me to {ahead.name}</button>}
        <button class={ahead ? 'ride-secondary' : 'ride-primary'} onClick={() => map(ahead ?? nextTrail ?? entry)}>City walks</button>
      </div>
    </> : <div class="ride-field-question">
      <h3>{entry.question}</h3>
      {entry.options.map((option, index) => <button key={option} class="ride-answer" lang={entry.key === 'pitch' ? 'am' : undefined} onClick={() => answer(index)}>{option}</button>)}
      <span role="status">{feedback}</span>
    </div>}
    {entry.key === 'pitch' && <button class="ride-link" onClick={play}>Play the Sunday shootout</button>}
  </Panel>
}
