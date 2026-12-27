import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { JSX } from 'preact'
import { stop } from '../audio'
import { href } from '../router'
import { loadRide, saveRide } from '../store'
import { readPending, rememberPending, resumeRide, revisionId } from './checkpoint'
import { begin, chooseRide, enter, leave, level, restored, type Journey } from './journey'
import { dropOff, locationAt, markers, nearby, nextStop, objective, radius, still, type Spot } from './navigation'
import { allMemories, distance, flashback, memories, type Past } from './stories'
import { clearInputs, controls, createDrive, type Dashboard, type Drive } from './drive'
import { Moment, Talk, Tune, Witness } from './Conversations'
import { HowTo, Journal, MapPanel } from './Journal'
import { Radio } from './Radio'
import { useRideSounds } from './sounds'
import { currentTape } from './relay'
import { Postcard } from './Postcard'
import { Pin, Radar, SaveAlert, SaveState, Symbol, type SaveStatus } from './ui'
import type { CloseUp, View, ViewMode } from './view'
import './addis.css'

type Overlay = { kind: 'map' | 'journal' | 'relay' | 'help' | 'event' | 'clue' | 'moment' | 'camera' } | { kind: 'tune'; era: Past } | { kind: 'talk'; id: string }
  | { kind: 'radio'; index: number; id: string }

export default function Addis({ profile }: { profile: string | null }) {
  const [loaded, setLoaded] = useState<{ ride: Journey; revision?: string; failed?: boolean }>()
  useEffect(() => {
    let active = true
    void loadRide(profile).then(async data => {
      if (!active) return
      const pending = readPending(profile, data)
      if (pending) {
        try {
          const saved = await saveRide(profile, pending.previous, pending.ride, pending.reward)
          pending.acknowledge()
          data = saved ? pending.ride : await loadRide(profile)
        } catch {
          if (active) setLoaded({ ...resumeRide(data), failed: true })
          return
        }
      }
      if (active) setLoaded(resumeRide(data))
    }).catch(() => { if (active) setLoaded({ ride: begin(), failed: true }) })
    return () => { active = false; stop() }
  }, [profile])
  if (!loaded) return <p class="loading" role="status">Opening Addis…</p>
  return <Adventure profile={profile} initial={loaded.ride} revision={loaded.revision} failed={loaded.failed} />
}

function Adventure({ profile, initial, revision, failed }: {
  profile: string | null; initial: Journey; revision?: string; failed?: boolean
}) {
  const [s, update] = useState(initial)
  const [panel, overlay] = useState<Overlay | null>(null)
  const photo = useRef(false)
  const [mode, viewMode] = useState<ViewMode>(initial.view ?? 'street')
  const [systemReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const reduced = s.reducedMotion ?? systemReduced
  const evening = s.era === 'today' && !!s.evening
  const [ready, setReady] = useState(false)
  const [fatal, setFatal] = useState(false)
  const [notice, message] = useState('')
  const [firstRide, coach] = useState(initial.done.length === 0 && !initial.relay)
  const [saving, setSaving] = useState<SaveStatus>(failed ? 'broken' : 'ok')
  const [dash, setDash] = useState<Dashboard>({
    body: still(initial.pose), heading: initial.pose.heading, near: undefined, guiding: false, path: [],
  })
  const sounds = useRideSounds(s.era, s.mode, dash.body.speed, !!panel || !ready)
  const mount = useRef<HTMLDivElement>(null)
  const drive = useRef<Drive>()
  const input = useRef(controls())
  const lastRevision = useRef(revision)
  const writing = useRef(new Map<string, string | undefined>())
  const usable = useRef(!failed)
  const state = useRef(initial)
  const paused = useRef(false)
  const replay = useRef<number>()
  const shot = useRef<CloseUp>()
  const messageTimer = useRef(0)
  const sites = useMemo(() => markers(s), [s])
  const allSites = useRef(sites)
  allSites.current = sites
  const today = s.era === 'today'
  const target = objective(s, sites)
  const at = locationAt(s.era, dash.body)
  const meters = target && Math.round(distance(target, dash.body))
  const available = dash.near
  const onFoot = s.mode === 'walk'
  const archive = restored(s).length
  const tape = currentTape(s)
  const angleDrag = useRef<number>()
  const joystick = useRef<HTMLButtonElement>(null)

  function notify(text: string) {
    clearTimeout(messageTimer.current)
    message(text)
    messageTimer.current = window.setTimeout(() => message(''), 3500)
  }

  function persist(next: Journey, reward = 0) {
    if (!usable.current) return
    const previous = lastRevision.current
    const id = revisionId()
    lastRevision.current = id
    writing.current.set(id, previous)
    setSaving('saving')
    const fail = (reason: 'conflict' | 'broken') => {
      if (!usable.current) return
      usable.current = false
      setSaving(reason)
    }
    void saveRide(profile, previous, { revision: id, state: next }, reward)
      .then(saved => {
        if (!saved) fail('conflict')
        else if (usable.current && lastRevision.current === id) setSaving('ok')
      }, () => fail('broken'))
      .finally(() => writing.current.delete(id))
  }

  function save(next: Journey, reward = 0) {
    const sameWorld = next.era === state.current.era
    const value = sameWorld && drive.current ? { ...next, pose: drive.current.pose() } : next
    state.current = value
    allSites.current = markers(value)
    update(value)
    persist(value, reward)
  }

  function checkpoint() {
    const pose = drive.current?.pose()
    const current = state.current
    if (!pose || (distance(pose, current.pose) < .05 && Math.abs(pose.heading - current.pose.heading) < .015)) return
    state.current = { ...current, pose }
    persist(state.current)
  }

  function halt() {
    clearInputs(input.current)
    angleDrag.current = undefined
    joystick.current?.style.removeProperty('--dx')
    joystick.current?.style.removeProperty('--dy')
    drive.current?.stop()
  }

  function show(p: Overlay | null) {
    halt()
    stop()
    if (p) checkpoint()
    paused.current = !!p
    photo.current = p?.kind === 'camera'
    const speaker = p?.kind === 'talk' || p?.kind === 'radio' ? allSites.current.find(site => site.id === p.id) : undefined
    shot.current = speaker ? { speaker, gesture: { kind: 'wave', elapsed: 0 } } : undefined
    replay.current = p?.kind === 'moment' ? 0 : undefined
    overlay(p)
  }

  const close = () => show(null)
  const here = () => drive.current?.pose() ?? state.current.pose

  function react(right: boolean) {
    if (shot.current) shot.current = {
      speaker: shot.current.speaker,
      gesture: { kind: right ? 'welcome' : 'nod', elapsed: 0 },
    }
  }

  function transfer(era?: Past) {
    const current = { ...state.current, pose: here() }
    let next = era ? enter(current, era) : leave(current)
    if (!era && current.done.includes(current.era)) next = { ...next, follow: nextStop(next, current.era) }
    close()
    drive.current = undefined
    setReady(false)
    save(next)
    notify(era ? flashback(era).date : 'Back in Addis Ababa')
  }

  function interact(site = nearby(here(), allSites.current)) {
    if (!site) { show({ kind: 'map' }); return }
    const current = state.current
    if (current.era !== 'today' && current.destination && site.kind !== 'return') {
      save({ ...current, destination: undefined })
    }
    switch (site.kind) {
      case 'clue': show({ kind: 'clue' }); break
      case 'talk': {
        const recording = currentTape(current)
        show(recording?.person.id === site.id
          ? { kind: 'radio', id: site.id, index: recording.index }
          : { kind: 'talk', id: site.id })
        break
      }
      case 'tune': {
        const memory = allMemories.find(m => m.id === site.id)!
        show({ kind: 'tune', era: memory.id })
        break
      }
      case 'return': transfer(); break
      case 'witness': show({ kind: 'event' }); break
    }
  }

  function visit(site: Spot, how: 'pin' | 'guide' | 'bus') {
    const engine = drive.current
    if (!engine) return
    close()
    const current = state.current
    if (current.era === 'today') save({ ...current, follow: site.id })
    else if (distance(here(), site) > radius) save({ ...current, destination: site.id })
    if (how === 'pin') return
    if (how === 'bus' && current.era === 'today') {
      engine.place(dropOff(site))
      checkpoint()
      setDash(engine.snapshot(allSites.current))
    } else if (distance(here(), site) <= radius) interact(site)
    else if (!engine.guide(site)) notify('Path blocked. Move into the street or use the map.')
  }

  function guideTo(id: string) {
    const site = allSites.current.find(p => p.id === id)
    if (site) visit(site, 'guide')
  }

  function next() {
    const now = state.current
    const focus = now.era === 'today' && panel?.kind === 'talk' ? nextStop(now, panel.id) : objective(now, allSites.current)?.id
    const site = allSites.current.find(p => p.id === focus)
    if (site) visit(site, 'guide')
    else if (now.era === 'today') show({ kind: 'relay' })
    else close()
  }

  function swapRide() {
    const now = state.current
    if (now.era !== 'today') return
    halt()
    const mode = now.mode === 'bike' ? now.owned.includes('motor') ? 'moto' : 'walk' : now.mode === 'moto' ? 'walk' : 'bike'
    save(chooseRide(now, mode))
    notify(mode === 'walk' ? 'On foot' : mode === 'moto' ? 'Motorcycle' : 'Bicycle')
  }

  useLayoutEffect(() => {
    const host = mount.current!
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    host.replaceChildren(canvas)
    let active = true
    let frame = 0
    let last = 0, report = 0, lastWrite = 0, restingSince = 0
    let drawn: Journey | undefined
    let lastReplay: number | undefined
    let lastShot: CloseUp | undefined
    const resize = new ResizeObserver(() => { drawn = undefined })
    resize.observe(host)
    let engine: Drive | undefined
    setReady(false)
    setFatal(false)
    function fallback() {
      if (!active) return
      checkpoint()
      if (mode === 'street') {
        if (photo.current) close()
        notify('Street view unavailable. Switched to aerial view.')
        viewMode('atlas')
      } else setFatal(true)
    }
    canvas.addEventListener('webglcontextlost', fallback)
    function refresh(now: number) {
      if (!active || !engine || engine !== drive.current) return
      const closeUp = mode === 'street' ? shot.current : undefined
      const playing = replay.current !== undefined
      if (lastShot !== closeUp) drawn = undefined
      const idle = !playing && engine.atRest(input.current)
      if (!idle) restingSince = 0
      const settled = idle && restingSince > 0 && state.current === drawn && lastReplay === undefined
      const frozen = playing && reduced && lastReplay === 5 && drawn === state.current
      const holding = closeUp && (reduced || closeUp.gesture.elapsed >= 2.8) && drawn === state.current
      if (document.hidden || (!playing && !closeUp && paused.current) || holding || frozen || (settled && reduced)) {
        last = now
        frame = requestAnimationFrame(refresh)
        return
      }
      if (settled && now - restingSince > 2200 && now - last < 32) {
        frame = requestAnimationFrame(refresh)
        return
      }
      const dt = last ? (now - last) / 1000 : 0
      last = now
      const sites = allSites.current
      try {
        if (closeUp) {
          closeUp.gesture.elapsed += Math.min(.1, dt)
          engine.render(state.current, sites, undefined, undefined, closeUp)
        } else if (replay.current !== undefined) {
          replay.current = reduced ? 5 : Math.min(12, replay.current + Math.min(dt, .1))
          engine.render(state.current, sites, Math.max(0, replay.current - .42))
        } else {
          const event = engine.tick(state.current, sites, input.current, dt)
          if (event === 'blocked') notify('Route blocked. Try the map.')
          engine.render(state.current, sites)
          if (!settled && (now - report > 90 || event || idle)) {
            setDash(engine.snapshot(sites))
            report = now
          }
          if (!settled && (idle || now - lastWrite > 3000)) {
            checkpoint()
            lastWrite = now
          }
          if (idle && !restingSince) restingSince = now
        }
        drawn = state.current
        lastReplay = replay.current
        lastShot = closeUp
      } catch (error) {
        console.error('Addis view failed', error)
        fallback()
        return
      }
      frame = requestAnimationFrame(refresh)
    }
    async function run() {
      const create = mode === 'street' ? (await import('./street')).makeStreet : (await import('./atlas')).makeAtlas
      if (!active) return
      const view: View = create(canvas, state.current.era, allSites.current, reduced, evening)
      engine = createDrive(view, state.current, reduced)
      drive.current = engine
      engine.render(state.current, allSites.current)
      setDash(engine.snapshot(allSites.current))
      setReady(true)
      frame = requestAnimationFrame(refresh)
    }
    void run().catch(error => { console.error('Could not open Addis view', error); fallback() })
    return () => {
      active = false
      if (state.current.era === s.era) checkpoint()
      resize.disconnect()
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', fallback)
      engine?.dispose()
      drive.current = undefined
      host.replaceChildren()
    }
  }, [mode, s.era, reduced, evening])

  useEffect(() => {
    const reset = () => { halt(); checkpoint() }
    const hide = () => {
      reset()
      if (usable.current && lastRevision.current) {
        rememberPending(profile, writing.current, { revision: lastRevision.current, state: state.current })
      }
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && replay.current !== undefined) {
        close()
        return
      }
      if (e.altKey || e.metaKey || e.ctrlKey || paused.current || !drive.current) return
      const k = e.key.toLowerCase()
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 's', 'a', 'd', 'shift'].includes(k)) {
        e.preventDefault()
        if (k !== 'shift') coach(false)
        input.current.keys.add(k)
        return
      }
      if (e.repeat) return
      if (k === 'm') show({ kind: 'map' })
      if (k === 'p' && mode === 'street') show({ kind: 'camera' })
      if (k === 'j') show({ kind: 'journal' })
      if (k === 'escape' || k === '?') show({ kind: 'help' })
      if (k === 'e') {
        if (drive.current.snapshot(allSites.current).guiding) halt()
        else interact()
      }
      if (k === 'b') swapRide()
    }
    const up = (e: KeyboardEvent) => input.current.keys.delete(e.key.toLowerCase())
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', reset)
    window.addEventListener('pagehide', hide)
    document.addEventListener('visibilitychange', reset)
    return () => {
      clearTimeout(messageTimer.current)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', reset)
      window.removeEventListener('pagehide', hide)
      document.removeEventListener('visibilitychange', reset)
    }
  }, [mode])

  function stick(e: JSX.TargetedPointerEvent<HTMLButtonElement>) {
    const el = e.currentTarget
    if (!el.hasPointerCapture(e.pointerId)) return
    const box = el.getBoundingClientRect()
    const x = (e.clientX - box.x - box.width / 2) / (box.width * .33)
    const y = (e.clientY - box.y - box.height / 2) / (box.height * .33)
    if (Math.hypot(x, y) > .18) coach(false)
    const k = Math.max(1, Math.hypot(x, y))
    input.current.stick = { x: Math.abs(x) > .18 ? x / k : 0, y: Math.abs(y) > .18 ? y / k : 0 }
    el.style.setProperty('--dx', x / k * 33 + '%')
    el.style.setProperty('--dy', y / k * 33 + '%')
  }
  function releaseStick() {
    input.current.stick = { x: 0, y: 0 }
    joystick.current?.style.removeProperty('--dx')
    joystick.current?.style.removeProperty('--dy')
  }

  return <SaveState.Provider value={saving}><div class="ride" aria-busy={saving === 'saving'} data-view={mode} data-era={s.era} data-light={evening ? 'evening' : 'day'}
    data-nearby={!!available || undefined} data-speaking={mode === 'street' && (panel?.kind === 'talk' || panel?.kind === 'radio') || undefined}
    data-x={dash.body.x.toFixed(1)} data-z={dash.body.z.toFixed(1)}>
    <h1 class="visually-hidden">Echoes of Addis</h1>
    <div class="ride-world" ref={mount} onPointerDown={e => {
      e.currentTarget.setPointerCapture(e.pointerId)
      angleDrag.current = e.clientX
    }} onPointerMove={e => {
      if (angleDrag.current !== undefined) input.current.look = (angleDrag.current - e.clientX) * .009
    }} onLostPointerCapture={() => { angleDrag.current = undefined; input.current.look = 0 }} />
    {panel?.kind !== 'camera' && <div class="ride-shade" />}
    {panel?.kind !== 'moment' && panel?.kind !== 'camera' && <div class="ride-top">
      <a class="ride-circle" href={href()} aria-label="Exit to Fidel" title="Exit to Fidel" onClick={checkpoint}><Symbol name="back" /></a>
      <div class="ride-location"><b>{at.place}</b><span lang="am">{at.am}</span>{!today && <span>{flashback(s.era).date}</span>}</div>
      <button class="ride-level" onClick={() => show({ kind: 'journal' })}>
        <Symbol name="award" /><span><span class="visually-hidden">Rider journal</span><small>LV {level(s)}</small> <b>{s.xp} XP</b></span>
      </button>
      <button class="ride-circle" aria-label="How to play" onClick={() => show({ kind: 'help' })}><Symbol name="gear" /></button>
    </div>}
    {panel?.kind === 'camera'
      ? <Postcard place={at} close={close} draw={lens => {
          drive.current?.render(state.current, allSites.current, undefined, lens)
          return mount.current?.querySelector('canvas') ?? null
        }} />
      : panel?.kind === 'moment' && s.era !== 'today'
      ? <Moment story={flashback(s.era)} close={close} repeat={reduced ? undefined : () => { replay.current = 0 }}
        leave={() => transfer()} />
      : !ready ? <div class="ride-loading" role="status">{fatal ? <>
      <p>We couldn’t draw this view.</p><a href={href()}>Return to Fidel</a>
    </> : <><Symbol name="bike" /><span>Opening {at.place}…</span></>}</div> : <>
      <div class="ride-track">
        {target ? <button class="ride-objective"
          onClick={() => dash.guiding ? drive.current?.stop() : visit(target, 'guide')}>
          <Pin site={target} />
          <span><small>{dash.guiding ? 'Stop guidance' : available?.id === target.id ? 'Nearby' : 'Guide me to'}</small>
            <b>{target.name}</b></span>
          <span class="ride-distance">{meters} m</span>
        </button> : <button class="ride-objective" onClick={() => show({ kind: 'map' })}><Symbol name="map" /> Explore the city</button>}
        {tape && <button class="ride-broadcasts" onClick={() => guideTo(tape.person.id)}>
          <Symbol name="radio" /> Tape {tape.number} · {tape.person.name}
        </button>}
        {today && !tape && <button class="ride-broadcasts ride-map-count" aria-label={'Open map · ' + archive + '/' + memories.length + ' broadcasts'} onClick={() => show({ kind: 'map' })}>
          <Symbol name="radio" /> {archive}/{memories.length}
        </button>}
        {!today && <button class="ride-broadcasts" onClick={() => transfer()}><Symbol name="back" /> Return to Addis</button>}
      </div>
      <button class="ride-radar" aria-label="City map" aria-keyshortcuts="M" title="City map · M" onClick={() => show({ kind: 'map' })}>
        <Radar dash={dash} sites={sites} past={!today} target={target} />
        <span class="ride-map-key">City map</span>
      </button>
      <div class="ride-under">
        {mode === 'street' && <button class="ride-circle" aria-label="Photo mode" title="Photo mode · P"
          aria-keyshortcuts="P" onClick={() => show({ kind: 'camera' })}><Symbol name="camera" /></button>}
        <div class="ride-tach"><b>{Math.round(Math.abs(dash.body.speed) * 3.6)}</b><small>km/h</small></div>
        {today && <button class="ride-circle" aria-label={onFoot ? 'Ride bicycle' : s.mode === 'bike' && s.owned.includes('motor') ? 'Ride motorcycle' : 'Dismount'}
          title="Change ride · B" onClick={swapRide}><Symbol name={onFoot ? 'bike' : s.mode === 'bike' && s.owned.includes('motor') ? 'moto' : 'walk'} /></button>}
        <button class="ride-circle ride-boost" aria-label="Speed boost" onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId)
          input.current.boost = true
        }} onLostPointerCapture={() => { input.current.boost = false }}><Symbol name="boost" /></button>
      </div>
      <button class="ride-stick" ref={joystick} aria-label="Steer" onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId)
        stick(e)
      }} onPointerMove={stick} onLostPointerCapture={releaseStick} onPointerCancel={releaseStick}>
        <i /><span />
      </button>
      <div class="ride-bottom" aria-live="polite">
        {available ? <button class="ride-interact" aria-keyshortcuts="E" onClick={() => interact()}>
          <kbd aria-hidden="true">E</kbd><Symbol name={available.kind === 'talk' ? 'chat' : available.kind === 'clue' ? 'eye' : 'radio'} /> {available.label}
        </button> : dash.guiding ? <button class="ride-interact" onClick={halt}>Stop guidance</button>
          : !s.earned && !s.relay && (firstRide || (target?.id === 'hana' && meters !== undefined && meters <= 14)) &&
          <button class="ride-tip" onClick={() => show({ kind: 'help' })}>
            {firstRide ? <>
              <span class="ride-desktop"><kbd>W A S D</kbd> Move <kbd>B</kbd> Switch ride <kbd>J</kbd> Journal</span>
              <span class="ride-mobile">Steer with the stick</span>
            </> : 'Let go beside Hana to talk'}
          </button>}
      </div>
      {notice && <div class="ride-notice" role="status">{notice}</div>}
    </>}
    {(!panel || panel.kind === 'moment') && <SaveAlert />}
    {panel?.kind === 'map' && <MapPanel drive={drive.current} s={s} sites={sites} here={here()} current={target} go={visit} close={close} />}
    {(panel?.kind === 'journal' || panel?.kind === 'relay') &&
      <Journal s={s} close={close} save={save} go={guideTo} initial={panel.kind === 'relay' ? 'Relay' : 'Gear'} />}
    {panel?.kind === 'help' && <HowTo close={close} sounds={sounds} readAloud={s.readAloud !== false}
      setReadAloud={readAloud => save({ ...s, readAloud })} view={mode} setView={value => {
        save({ ...s, view: value }); viewMode(value); close()
      }} reduced={reduced} setReduced={value => { save({ ...s, reducedMotion: value }); close() }} />}
    {panel?.kind === 'radio' && <Radio s={s} save={save} index={panel.index} go={guideTo} close={close}
      talk={() => show({ kind: 'talk', id: panel.id })} />}
    {panel?.kind === 'talk' && <Talk s={s} id={panel.id} close={close} save={save} guide={next} react={react} />}
    {panel?.kind === 'tune' && <Tune story={flashback(panel.era)} close={close} travel={() => transfer(panel.era)} />}
    {panel?.kind === 'clue' && <Witness s={s} close={close} save={save} clue watch={next} />}
    {panel?.kind === 'event' && <Witness s={s} close={close} save={save} watch={() => show({ kind: 'moment' })} />}
  </div></SaveState.Provider>
}
