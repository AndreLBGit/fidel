import { useContext, useMemo, useRef, useState } from 'preact/hooks'
import { signal } from '@preact/signals'
import { cacheAudio, clipPath } from '../audio'
import { RelayOffer } from './Radio'
import { interviews } from './borrowed-parts'
import { onAssignment, studio } from './newsroom'
import { sceneAt } from './tales'
import { TaleShelf } from './Storybook'
import { currentTape } from './relay'
import { Appearance, Jackets } from './Appearance'
import { broadcasts, chooseRide, firstOpen, gear, level, meetup, pendingOuting, readyToBroadcast, relationship, restored, upgrade, type Journey } from './journey'
import { contact, distance, gameClips, learnedReplies, memories, residents, signOff, type Point } from './stories'
import { Directions } from './Wayfinding'
import { altitude } from './terrain'
import { collected, fieldMarker, fieldStop, fieldStops, trails, type FieldStop } from './field-guide'
import { CityMap } from './CityMap'
import { MapFinder } from './MapFinder'
import { addressFor } from './addresses'
import { streetAt } from './city-plan'
import { stations, nearestStation, type Station } from './railway'
import { reach, type Spot } from './navigation'
import { Panel, Pin, SaveState, Symbol } from './ui'
import { Phrasebook, Source } from './Conversations'
import { portrait } from './art'
import type { useRideSounds } from './sounds'
import type { ViewMode } from './view'
import type { Drive } from './drive'

type Close = { close: () => void }

export function MapPanel({ s, sites: all, here, current, close, go, drive, guide, focus, rail }: Close & {
  guide?: boolean
  focus?: FieldStop
  rail: (station: Station) => void
  drive?: Pick<Drive, 'route' | 'blocks'>
  s: Journey; sites: Spot[]; here: Point; current?: Spot; go: (spot: Spot, how: 'guide' | 'pin' | 'bus') => void
}) {
  const today = s.era === 'today'
  const ordinary = useMemo(() => all.filter(p => p.kind !== 'place'), [all])
  const places = useMemo(() => fieldStops.map(entry => fieldMarker(s, entry)), [s])
  const destination = current?.kind === 'place' ? ordinary[0]! : current ?? ordinary[0]!
  const suggested = places.find(p => p.id === focus?.id) ??
    (current?.kind === 'place' ? current : places.find(p => !p.done) ?? places[0]!)
  const [selected, select] = useState(guide ? suggested : current ?? destination)
  const [finding, find] = useState(false)
  const entry = fieldStop(selected.id)
  const address = addressFor(selected.address)
  const station = address?.kind === 'Station' ? stations.find(stop => stop.name === address.name) : undefined
  const sites = entry ? places : selected.kind === 'waypoint'
    ? [selected, ...ordinary.filter(p => p.kind !== 'waypoint')] : ordinary
  const details = useRef<HTMLDivElement>(null)
  const route = useMemo(() => drive?.route(selected) ?? [], [drive, selected])
  const metres = route.reduce((sum, p, i) => sum + distance(route[i - 1] ?? here, p), 0)
  const elevation = Math.round(altitude(selected.x, selected.z))
  const rise = elevation - Math.round(altitude(here.x, here.z))
  const story = broadcasts(s).find(m => m.id === selected.id)
  const who = today && selected.kind === 'talk' ? contact(selected.id) : undefined
  const appointment = who && meetup(s, who)
  const assignment = onAssignment(selected.id)
  const title = selected.kind === 'stall' ? 'Merkato' : selected.kind === 'report' ? 'Borrowed parts' : selected.kind === 'waypoint' ? 'Street waypoint' : entry?.area ?? appointment?.place ?? who?.place ?? (story && today ? contact(story.near).place : story?.place)
  const outing = who && pendingOuting(s, who)
  const tape = currentTape(s)
  const lead = sceneAt(s, selected.id)
  const detail = assignment ? interviews[assignment.id].lead : selected.id === studio.id ? 'Bring the four reports to Hana in Bole.'
    : address ? address.kind === 'Street' ? 'Follow this street from the marked sidewalk.'
      : 'Approach from ' + streetAt(selected).road.streetName + '.'
    : selected.kind === 'waypoint' ? 'This pin sits on the nearest clear sidewalk. Tap another street to move it.'
    : entry ? entry.sketch : lead ? lead.tale.title + ' · ' + lead.scene.lead
    : tape && tape.person.id === selected.id ? 'Radio relay · Match tape ' + tape.number + ' to its English label'
    : outing ? outing.activity + ' · Make plans or practice'
    : who ? (appointment?.activity ?? who.job) + ' · ' + (firstOpen(s, who.id)?.goal ?? 'Visit again')
    : selected.kind === 'clue' ? (selected.done ? 'Read your finding' : 'Optional clue · +8 game XP')
    : story?.date ?? selected.label
  if (finding) return <MapFinder here={here} sites={[...ordinary, ...places]} blocks={drive?.blocks ?? []}
    select={spot => { select(spot); find(false) }} back={() => find(false)} />
  return <Panel label="Map" close={close} wide>
    <div class="ride-eyebrow">{today ? 'Addis Ababa' : 'Inside a broadcast'} · {entry
      ? collected(s).length + ' / ' + fieldStops.length + ' field notes'
      : restored(s).length + ' / ' + memories.length + ' restored'}</div>
    <div class="ride-map-header">
      <h2>Map</h2>
      {today && <div role="group" aria-label="Map layers">
        <button aria-pressed={!entry} onClick={() => select(destination)}>People & radio</button>
        <button aria-pressed={!!entry} onClick={() => select(suggested)}>City walks</button>
        <button aria-label="Find a place" title="Find a place" onClick={() => find(true)}><Symbol name="find" /></button>
      </div>}
    </div>
    <div class="ride-atlas-layout">
      <div class="ride-map-frame">
        <CityMap era={s.era} here={here} selected={selected} sites={sites} select={select} route={route} blocks={drive?.blocks} />
      </div>
      <div class="ride-map-layers">
        {entry ? <div class="ride-trails" role="group" aria-label="Choose a walk">
          {trails.map(trail => {
            const group = places.filter(p => fieldStop(p.id)?.trail === trail)
            return <button key={trail} aria-pressed={entry.trail === trail} onClick={() => select(group.find(p => !p.done) ?? group[0]!)}>
              <Symbol name="trail" /> {trail} <small>{group.filter(p => p.done).length} / {group.length}</small>
            </button>
          })}
        </div> : <div class="ride-legend"><span>● You</span><span><Symbol name="chat" /> People</span><span><Symbol name="radio" /> History</span>
          {!today && <span><Symbol name="eye" /> Clue</span>}
        </div>}
      </div>
      <div class="ride-map-itinerary">
        <div class="ride-destination" ref={details} aria-live="polite">
          <small>{title} {title && '·'} {route.length ? Math.round(metres) + ' m by route' : 'No route from here'}</small>
          <h3>{selected.name}</h3>
          {address && <div class="ride-field-name"><span lang="am">{address.am}</span> <small>· {address.kind}</small></div>}
          {entry && <div class="ride-field-name"><span lang="am">{entry.am}</span> <small>· {entry.trail}</small></div>}
          {today && <div class="ride-elevation">≈ {elevation.toLocaleString('en')} m above sea level
            {Math.abs(rise) >= 5 && ' · ' + Math.abs(rise) + ' m ' + (rise > 0 ? 'higher' : 'lower')}</div>}
          <p>{detail}</p>
          <div class="ride-actions">
            <button class="ride-primary" onClick={() => go(selected, 'guide')}>{distance(here, selected) <= reach(selected) ? selected.label : 'Guide me'} <Symbol name="compass" /></button>
            {today && <button class="ride-secondary" onClick={() => go(selected, 'bus')}>{selected.kind === 'stall' ? 'Skip to the stall' : 'Take minibus'}</button>}
          </div>
          {station && nearestStation(here) !== station && <button class="ride-link" onClick={() => rail(station)}>
            <Symbol name="train" /> Ride here by rail
          </button>}
          {today && <button class="ride-link" onClick={() => go(selected, 'pin')}>Mark on my map</button>}
          {today && metres > 18 && <Directions key={selected.id + ':' + selected.x} here={here} path={route} name={selected.name} />}
        </div>
        <div class="ride-stop-list" aria-label="Destinations">
          {sites.filter(p => !entry || fieldStop(p.id)?.trail === entry.trail).map(p => <button key={p.id} aria-pressed={selected.id === p.id} onClick={() => {
            select(p)
            details.current?.scrollIntoView({ block: 'nearest' })
          }}>
            <Pin site={p} /><span>{p.name}
              <small>{entry ? fieldStop(p.id)?.area : today && p.kind === 'talk' ? meetup(s, contact(p.id))?.place ?? contact(p.id).place : p.label}</small></span>
            <small>{Math.round(distance(here, p))} m</small></button>)}
        </div>
      </div>
    </div>
    {today && <p class="ride-note">Zoom in and drag to see street names. Tap a street on the people map to plan your own route. Gold marks major avenues. Dots follow the light rail. Distances use the game’s condensed scale.</p>}
  </Panel>
}

export function Journal({ s, close, save, go, initial }: Close & {
  initial: 'Gear' | 'Relay' | 'Stories'
  s: Journey; save: (state: Journey) => void; go: (id: string) => void
}) {
  const [page, setPage] = useState<'Gear' | 'People' | 'Archive' | 'Rider' | 'Relay' | 'Stories' | 'Phrases'>(initial)
  const phrases = learnedReplies(s.done)
  const saving = useContext(SaveState)
  const collected = restored(s)
  const unlocked = broadcasts(s)
  const tabs = s.era === 'today' ? ['Gear', 'People', 'Stories', 'Archive', 'Relay'] as const : ['Gear', 'People', 'Archive'] as const
  if (page === 'Phrases') return <Panel label="My phrases" close={close}>
    <button class="ride-link" onClick={() => setPage('People')}><Symbol name="back" /> People</button>
    <Phrasebook cards={phrases} />
  </Panel>
  return <Panel label="Rider journal" close={close}>
    <div class="ride-eyebrow">Level {level(s)} · {s.earned} earned</div>
    {(saving === 'ok' || saving === 'saving') && <small role="status">
      {saving === 'ok' ? 'Saved on this device' : 'Saving ride…'}
    </small>}
    <h2>Rider journal</h2>
    <div class="ride-journal-nav">{tabs.map(name =>
      <button key={name} aria-pressed={page === name} onClick={() => setPage(name)}>{name}</button>)}</div>
    {page === 'Stories' ? <TaleShelf s={s} save={save} go={go} /> : page === 'Relay' ? <RelayOffer s={s} save={save} close={close} go={go} /> : page === 'Rider' ? <Appearance s={s} save={save} back={() => setPage('Gear')} /> : page === 'Gear' ? <>
      <h3>{s.xp} game XP to spend</h3>
      <p class="ride-note">Correct replies earn 12 game XP and 2 Fidel XP. A missed reply costs up to 3 game XP. Your lesson XP and rider level stay safe.</p>
      <Jackets s={s} save={save} />
      <button class="ride-link" onClick={() => setPage('Rider')}>Customize rider <Symbol name="arrow" /></button>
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
      {s.era === 'today' && (s.done.includes(signOff.id)
        ? <div class="ride-actions" role="group" aria-label="City lighting">
            <button class="ride-secondary" aria-pressed={!s.evening} onClick={() => save({ ...s, evening: false })}>
              <Symbol name="sun" /> Daylight
            </button>
            <button class="ride-secondary" aria-pressed={!!s.evening} onClick={() => save({ ...s, evening: true })}>
              <Symbol name="moon" /> Evening
            </button>
          </div>
        : <p class="ride-note">Go on air with Hana to unlock evening rides.</p>)}
      <p class="ride-note">Your ride, friendships and gear stay in this browser. Lesson backups include your Fidel XP only.</p>
    </> : page === 'People' ? <>
      {phrases.length > 0 && <button class="ride-primary" onClick={() => setPage('Phrases')}>
        My phrases · {phrases.length} <Symbol name="arrow" />
      </button>}
      <p class="ride-note">A good reply adds two bond points. A miss costs one. Return to practice after the conversation to rebuild your bond, one point at a time. Practice leaves XP unchanged.</p>
      <div class="ride-items">{residents.map(n => {
        const amount = s.bonds[n.id] ?? 0
        const going = meetup(s, n)
        const offer = pendingOuting(s, n)
        const completed = n.outing && s.done.includes(n.outing.task.id)
        const plan = s.invitations?.[n.id]
        return <div key={n.id}>
          <img width="42" height="42" alt="" src={portrait(n.id)} />
          <span><strong>{n.name} · {n.role}</strong><small>{going?.place ?? n.place}</small>
            <small>{amount ? relationship(s, n) + ' · ' + amount : 'New acquaintance'} · {n.tasks.filter(t => s.done.includes(t.id)).length}/{n.tasks.length}</small>
            {offer && <small>{offer.activity} · Make plans or practice</small>}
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
      {s.done.includes(signOff.id) && <p>{s.done.includes('gondar') ? '✓ Bonus restored · Gondar' : 'Bonus unlocked · Find Stone by stone near Legehar.'}</p>}
      <p class="ride-note">The characters are fictional. Read the sources for the history behind each broadcast.</p>
      <p><Symbol name="eye" /> {unlocked.filter(m => s.done.includes(m.clue.id)).length} of {unlocked.length} clues collected</p>
      {unlocked.map(m => <section key={m.id} class="ride-entry">
        <div class="ride-eyebrow">{m.id === 'gondar' && 'Bonus · '}{m.date} · {m.place}</div>
        <h3>{m.title}</h3><p>{s.done.includes(m.id) ? m.result : m.briefing}</p>
        {s.era === 'today' && <button class="ride-secondary" onClick={() => go(m.id)}>Find radio</button>}
        <Source story={m} />
        {s.done.includes(m.clue.id) ? <>
          <h3><Symbol name="check" /> {m.clue.title}</h3>
          <p>{m.clue.finding}</p>
          {m.clue.reference && <Source story={m.clue.reference} />}
        </> : s.era === m.id ? <button class="ride-secondary" onClick={() => go(m.clue.id)}>
          <Symbol name="eye" /> Find clue
        </button> : <p class="ride-note">Clue to find · {m.clue.title}</p>}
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
    const sources = gameClips.map(({ kind, id }) => clipPath(kind, id))
    audioPack.value = 0
    const paths = sources.filter((path): path is string => !!path)
    const saved = await cacheAudio(paths, done => { audioPack.value = done }).catch(() => false)
    audioPack.value = saved && paths.length === gameClips.length ? 'saved' : 'failed'
  }
  return <div class="ride-offline">
    {status === 'saved'
      ? <p role="status">Game pronunciation saved for offline play.</p>
      : <button class="ride-link" disabled={typeof status === 'number'} onClick={download}>
          {typeof status === 'number' ? 'Saving ' + status + ' of ' + gameClips.length + ' clips…'
            : status === 'failed' ? 'Retry missing game clips'
            : 'Save ' + gameClips.length + ' game clips for offline play'}
        </button>}
  </div>
}

export function HowTo({ close, sounds, s, save, view, setView, reduced, setReduced }: Close & {
  s: Journey; save: (state: Journey) => void
  sounds: ReturnType<typeof useRideSounds>
  view: ViewMode; setView: (next: ViewMode) => void; reduced: boolean; setReduced: (value: boolean) => void
}) {
  const readAloud = s.readAloud !== false
  return <Panel label="How to play" close={close}>
    <div class="ride-eyebrow">Echoes of Addis</div>
    <h2>How to play</h2>
    <p>Find three lost broadcasts for Hana. Follow the gold line on your map to a person or a turquoise radio. In the past, look for lilac clues to earn extra XP.</p>
    <dl class="ride-keys">
      <dt>Ride</dt><dd>WASD, arrows or the thumbstick. Left and right steer. Hold Shift to speed up.</dd>
      <dt>Look</dt><dd>Drag the street view. Let go to face forward.</dd>
      <dt>Talk</dt><dd>Let go near a person. Press E or tap to talk. Use Show English for help on a reply.</dd>
      <dt>Map</dt><dd>Press M to find a destination. Mark it and follow the gold arrows, or choose Guide me. Steer to take over.</dd>
      <dt>Modes</dt><dd>G opens the games. Run a minibus route, play gebeta or race a ghost.</dd>
      <dt>Stories</dt><dd>Open Stories to follow a neighbor’s story. Choose who to visit and what to say. Pause and come back anytime.</dd>
      <dt>Relay</dt><dd>Open Relay in the journal for a repeatable listening run. Match three tapes to their English labels.</dd>
      <dt>Gear</dt><dd>J opens your journal. B switches between walking and riding.</dd>
      {view === 'street' && <><dt>Camera</dt><dd>Tap the camera or press P. Drag or use the arrows to frame a postcard.</dd></>}
    </dl>
    <div class="ride-actions">
      <button class="ride-secondary" onClick={() => setView(view === 'atlas' ? 'street' : 'atlas')}>
        {view === 'atlas' ? 'Try street view' : 'Use aerial view'}
      </button>
      <button class="ride-secondary" aria-pressed={reduced} onClick={() => setReduced(!reduced)}>
        Reduced motion {reduced ? 'on' : 'off'}
      </button>
      {s.era === 'today' && <button class="ride-secondary" aria-pressed={s.directions !== false} onClick={() => save({ ...s, directions: s.directions === false })}>
        <Symbol name="compass" /> Route arrows {s.directions !== false ? 'on' : 'off'}
      </button>}
      {s.era === 'today' && <button class="ride-secondary" aria-pressed={!!s.rain} onClick={() => save({ ...s, rain: !s.rain })}>
        <Symbol name="rain" /> Kiremt rain {s.rain ? 'on' : 'off'}
      </button>}
      <button class="ride-secondary" aria-pressed={sounds.state === 'on'} onClick={sounds.toggle}>
        <Symbol name="speaker" /> Ride sounds {sounds.state === 'loading' ? 'loading…' : sounds.state === 'on' ? 'on' : 'off'}
      </button>
      <button class="ride-secondary" aria-pressed={readAloud} onClick={() => save({ ...s, readAloud: !readAloud })}>
        Read replies aloud {readAloud ? 'on' : 'off'}
      </button>
      <button class="ride-secondary" aria-pressed={s.hints} onClick={() => save({ ...s, hints: !s.hints })}>
        Street translations {s.hints ? 'on' : 'off'}
      </button>
    </div>
    {s.era === 'today' && s.rain && <p class="ride-note">Kiremt brings the main rains to Addis from June through September. Your handling and race times use the same rules in any weather.</p>}
    {sounds.state === 'unavailable' && <p role="status">Ride sounds unavailable. You can keep playing.</p>}
    {s.rain && sounds.rainUnavailable && <div>
      <p role="status">Rain sound unavailable. Other ride sounds are still on.</p>
      <button class="ride-secondary" onClick={sounds.retryRain}>Retry rain sound</button>
    </div>}
    {sounds.state === 'on' && <p class="ride-note">Listen for market stalls, birds in the gardens and wheels on the rails. Ride sounds pause for conversations.</p>}
    <OfflineAudio />
    <button class="ride-primary" onClick={close}>Back to the game</button>
  </Panel>
}
