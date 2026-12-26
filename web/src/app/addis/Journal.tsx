import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { signal } from '@preact/signals'
import { cacheAudio, clipPath } from '../audio'
import { chooseRide, coats, firstOpen, gear, level, meetup, readyToBroadcast, relationship, restored, upgrade, type Journey } from './journey'
import { contact, distance, gamePhrases, memories, residents, signOff, type Point } from './stories'
import { mapPins } from './pins'
import { streets, type Spot } from './navigation'
import { Panel, Pin, Symbol } from './ui'
import { Source } from './Conversations'
import type { ViewMode } from './view'

type Close = { close: () => void }

export function MapPanel({ s, sites, here, current, close, go }: Close & {
  s: Journey; sites: Spot[]; here: Point; current?: Spot; go: (spot: Spot, how: 'guide' | 'pin' | 'bus') => void
}) {
  const today = s.era === 'today'
  const span = today ? 250 : 34
  const [selected, select] = useState(current ?? sites[0]!)
  const map = useRef<HTMLDivElement>(null)
  const details = useRef<HTMLDivElement>(null)
  const [width, resize] = useState(320)
  useLayoutEffect(() => {
    const el = map.current!
    const observer = new ResizeObserver(() => { if (el.clientWidth) resize(el.clientWidth) })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  function locate(p: Point) {
    return { x: (.5 + p.x / (2 * span)) * width, z: (.5 + p.z / (2 * span)) * width }
  }
  const origin = locate(here)
  const stops = sites.map(locate)
  const pins = mapPins(stops, origin, width)
  const point = (p: Point) => ({ left: p.x, top: p.z })
  const story = memories.find(m => m.id === selected.id)
  const who = today && selected.kind === 'talk' ? contact(selected.id) : undefined
  const appointment = who && meetup(s, who)
  const title = appointment?.place ?? who?.place ?? (story && today ? contact(story.near).place : story?.place)
  return <Panel label="Map" close={close} wide>
    <div class="ride-eyebrow">{today ? 'Addis Ababa' : 'Inside a broadcast'} · {restored(s).length} / {memories.length} restored</div>
    <h2>Map</h2>
    <div class="ride-atlas-layout">
      <div>
        <div ref={map} class={'ride-city-plan' + (today ? '' : ' vintage')}>
          <svg viewBox="-250 -250 500 500" aria-hidden="true" preserveAspectRatio="none">
            <defs>
              <pattern id="ride-grid" width="48" height="48" patternUnits="userSpaceOnUse">
                <path fill="#295247" d="M0 0H48V48H0z" />
                <path fill="#346054" d="M3 3h22v42H3zM28 3h16v18H28zM28 25h16v20H28z" />
              </pattern>
            </defs>
            {today && <>
              <rect x="-250" y="-250" width="500" height="500" fill="url(#ride-grid)" />
              <path fill="#234337" d="m-250-180 60-25 42 6 62-18 51 17 99-15 71 27 63-21 52 16v-57h-500Z" />
              {streets.map(a => <path key={a} stroke="#779384" stroke-width="12"
                d={'M' + a + ' -250v500M-250 ' + a + 'h500'} />)}
              <path d="M-250 0H250" fill="none" stroke="#22403a" stroke-width="3" stroke-dasharray="6 5" />
            </>}
            <path d={'M' + here.x * 250 / span + ' ' + here.z * 250 / span + 'L' + selected.x * 250 / span + ' ' + selected.z * 250 / span}
              stroke="#ffcf55" stroke-width="4" stroke-dasharray="8 7" fill="none" />
          </svg>
          <svg viewBox={'0 0 ' + width + ' ' + width} aria-hidden="true">
            {pins.map((pin, i) => <g key={sites[i]!.id} stroke="#f6f6e9" stroke-width="1.5">
              <line x1={pin.x} y1={pin.z} x2={stops[i]!.x} y2={stops[i]!.z} />
              <circle cx={stops[i]!.x} cy={stops[i]!.z} r="2.4" fill="#173331" />
            </g>)}
          </svg>
          {today && <><span class="ride-map-north">N ↑</span><span class="ride-map-place bole">Bole</span>
            <span class="ride-map-place arada">Arada</span><span class="ride-map-place lideta">Lideta</span></>}
          <i class="ride-you" style={point(origin)} />
          {sites.map((p, i) => <button key={p.id} aria-label={'Select ' + p.name} aria-pressed={p.id === selected.id}
            class="ride-map-button" style={point(pins[i]!)} onClick={() => select(p)}><Pin site={p} /></button>)}
        </div>
        <div class="ride-legend"><span>● You</span><span><Symbol name="chat" /> People</span><span><Symbol name="radio" /> History</span></div>
      </div>
      <div>
        <div class="ride-destination" ref={details} aria-live="polite">
          <small>{title} {title && '·'} {Math.round(distance(here, selected))} m</small>
          <h3>{selected.name}</h3>
          <p>{who ? (appointment?.activity ?? who.job) + ' · ' + (firstOpen(s, who.id)?.goal ?? 'Visit again') : story?.date ?? selected.label}</p>
          <div class="ride-actions">
            <button class="ride-primary" onClick={() => go(selected, 'guide')}>{distance(here, selected) <= 4.4 ? selected.label : 'Guide me'} <Symbol name="compass" /></button>
            {today && <button class="ride-secondary" onClick={() => go(selected, 'bus')}>Take minibus</button>}
          </div>
          {today && <button class="ride-link" onClick={() => go(selected, 'pin')}>Mark on my map</button>}
        </div>
        <div class="ride-stop-list" aria-label="Destinations">
          {sites.map(p => <button key={p.id} aria-pressed={selected.id === p.id} onClick={() => {
            select(p)
            details.current?.scrollIntoView({ block: 'nearest' })
          }}>
            <Pin site={p} /><span>{p.name}
              <small>{today && p.kind === 'talk' ? meetup(s, contact(p.id))?.place ?? contact(p.id).place : p.label}</small></span>
            <small>{Math.round(distance(here, p))} m</small></button>)}
        </div>
      </div>
    </div>
    {today && <p class="ride-note">A condensed game map of Addis Ababa. Distances are in-game estimates.</p>}
  </Panel>
}

export function Journal({ s, close, save, go }: Close & {
  s: Journey; save: (state: Journey) => void; go: (id: string) => void
}) {
  const [page, setPage] = useState<'Gear' | 'People' | 'Archive'>('Gear')
  const collected = restored(s)
  return <Panel label="Rider journal" close={close}>
    <div class="ride-eyebrow">Level {level(s)} · {s.earned} earned</div>
    <h2>Rider journal</h2>
    <div class="ride-journal-nav">{(['Gear', 'People', 'Archive'] as const).map(name =>
      <button key={name} aria-pressed={page === name} onClick={() => setPage(name)}>{name}</button>)}</div>
    {page === 'Gear' ? <>
      <h3>{s.xp} game XP to spend</h3>
      <p class="ride-note">Correct replies earn 12 game XP and 2 Fidel XP. A missed reply costs up to 3 game XP. Your lesson XP and rider level stay safe.</p>
      <div class="ride-swatches">Jacket
        {coats.map((color, i) => (i < 3 || s.owned.includes('weave')) && <button style={{ backgroundColor: color }} key={color}
          aria-label={['Clay jacket', 'Teal jacket', 'Indigo jacket', 'Festival jacket'][i]}
          aria-pressed={s.jacket === i} onClick={() => save({ ...s, jacket: i })}>
          {s.jacket === i && <Symbol name="check" />}</button>)}
      </div>
      <div class="ride-items">{gear.map(item => {
        const owned = s.owned.includes(item.id)
        return <div key={item.id}>
          <span><strong>{item.name}</strong><small>{item.detail}</small></span>
          <button class="ride-secondary" disabled={owned || item.cost > s.xp}
            aria-label={(owned ? 'Owned ' : 'Buy ') + item.name + ' for ' + item.cost + ' XP'}
            onClick={() => save(upgrade(s, item.id))}>{owned ? 'Owned' : item.cost + ' XP'}</button>
        </div>
      })}</div>
      {s.era === 'today' && <div class="ride-actions">
        {(['walk', 'bike', 'moto'] as const).map(mode => (mode !== 'moto' || s.owned.includes('motor')) &&
          <button class="ride-secondary" key={mode} aria-pressed={s.mode === mode} onClick={() => save(chooseRide(s, mode))}>
            <Symbol name={mode} />{mode === 'moto' ? 'Moto' : mode === 'bike' ? 'Cycle' : 'Walk'}
          </button>)}
      </div>}
      <p class="ride-note">Your ride, friendships and gear stay in this browser. Lesson backups include your Fidel XP only.</p>
    </> : page === 'People' ? <>
      <p class="ride-note">A good reply adds two bond points. A miss costs one. Return to practice after the conversation to rebuild your bond, one point at a time. Practice leaves XP unchanged.</p>
      <div class="ride-items">{residents.map(n => {
        const amount = s.bonds[n.id] ?? 0
        const going = meetup(s, n)
        const completed = n.outing && s.done.includes(n.outing.task.id)
        const plan = s.invitations?.[n.id]
        return <div key={n.id}>
          <img width="42" height="42" alt="" src={import.meta.env.BASE_URL + 'addis/' + n.id + '.webp'} />
          <span><strong>{n.name} · {n.role}</strong><small>{going?.place ?? n.place}</small>
            <small>{amount ? relationship(s, n) + ' · ' + amount : 'New acquaintance'} · {n.tasks.filter(t => s.done.includes(t.id)).length}/{n.tasks.length}</small>
            {plan && <small>{completed ? '✓ ' : ''}{n.outing?.activity} · {plan === 'date' ? 'Date' : 'Friends'}</small>}
          </span>{s.era === 'today' && <button class="ride-secondary" onClick={() => go(n.id)}>Visit</button>}
        </div>
      })}</div>
    </> : <>
      <h3>{collected.length} of {memories.length} broadcasts restored</h3>
      {s.done.includes(signOff.id) ? <p><Symbol name="radio" /> On air · You and Hana shared all three recordings with Addis.</p>
        : readyToBroadcast(s) ? <div class="ride-actions">
          {s.era === 'today' ? <button class="ride-primary" onClick={() => go('hana')}>Join Hana on air</button>
            : <p>Return to Addis to join Hana on air.</p>}
        </div> : <p class="ride-note">Find each radio, talk to a witness and record the event. Then take the three recordings back to Hana.</p>}
      <p class="ride-note">The characters are fictional. Read the sources for the history behind each broadcast.</p>
      {memories.map(m => <section key={m.id} class="ride-entry">
        <div class="ride-eyebrow">{m.date} · {m.place}</div>
        <h3>{m.title}</h3><p>{s.done.includes(m.id) ? m.result : m.briefing}</p>
        {s.era === 'today' && <button class="ride-secondary" onClick={() => go(m.id)}>Find radio</button>}
        <Source story={m} />
      </section>)}
    </>}
  </Panel>
}

const audioPack = signal<'idle' | 'saved' | 'failed' | number>('idle')

function OfflineAudio() {
  if (location.protocol === 'file:' || !('caches' in window) || !('serviceWorker' in navigator)) return null
  const status = audioPack.value
  async function download() {
    if (typeof audioPack.value === 'number') return
    const sources = gamePhrases.map(id => clipPath('phrase', String(id)))
    audioPack.value = 0
    const paths = sources.filter((path): path is string => !!path)
    const saved = await cacheAudio(paths, done => { audioPack.value = done }).catch(() => false)
    audioPack.value = saved && paths.length === gamePhrases.length ? 'saved' : 'failed'
  }
  return <div class="ride-offline">
    {status === 'saved'
      ? <p role="status">Game pronunciation saved for offline play.</p>
      : <button class="ride-link" disabled={typeof status === 'number'} onClick={download}>
          {typeof status === 'number' ? 'Saving ' + status + ' of ' + gamePhrases.length + ' clips…'
            : status === 'failed' ? 'Retry missing game clips'
            : 'Save ' + gamePhrases.length + ' game clips for offline play'}
        </button>}
  </div>
}

export function HowTo({ close, view, setView, reduced, setReduced }: Close & {
  view: ViewMode; setView: (next: ViewMode) => void; reduced: boolean; setReduced: (value: boolean) => void
}) {
  return <Panel label="How to play" close={close}>
    <div class="ride-eyebrow">Echoes of Addis</div>
    <h2>How to play</h2>
    <p>Hana needs help recovering three lost broadcasts. Follow the gold line to a person or a turquoise radio. Any order works.</p>
    <dl class="ride-keys">
      <dt>Ride</dt><dd>WASD, arrows or the thumbstick. Left and right steer. Hold Shift to speed up.</dd>
      <dt>Look</dt><dd>Drag the street view. Let go to face forward.</dd>
      <dt>Talk</dt><dd>Press E or tap the prompt nearby. Listen before you answer.</dd>
      <dt>Map</dt><dd>M selects a destination. Guide me travels there. Steer to take over.</dd>
      <dt>Gear</dt><dd>J opens your journal. B switches between walking and riding.</dd>
    </dl>
    <div class="ride-actions">
      <button class="ride-secondary" onClick={() => setView(view === 'atlas' ? 'street' : 'atlas')}>
        {view === 'atlas' ? 'Try street view' : 'Use aerial view'}
      </button>
      <button class="ride-secondary" aria-pressed={reduced} onClick={() => setReduced(!reduced)}>
        Reduced motion {reduced ? 'on' : 'off'}
      </button>
    </div>
    <OfflineAudio />
    <button class="ride-primary" onClick={close}>Back to the game</button>
  </Panel>
}
