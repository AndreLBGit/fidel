import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { JSX } from 'preact'
import { nextTurn } from './directions'
import { Maneuver } from './Wayfinding'
import { stop } from '../audio'
import { href } from '../router'
import { loadRide, saveRide } from '../store'
import { readPending, rememberPending, resumeRide, revisionId } from './checkpoint'
import { begin, chooseRide, enter, leave, level, restored, type Journey } from './journey'
import { angle, dropOff, locationAt, markers, nearby, nextStop, objective, pinStreet, reach, still, type Spot } from './navigation'
import { allMemories, distance, flashback, memories, type Past } from './stories'
import { clearInputs, controls, createDrive, type Dashboard, type Drive } from './drive'
import './addis.css'
import { Moment, Talk, Tune, Witness } from './Conversations'
import { FieldNote } from './FieldNote'
import { fieldMarker, fieldStop, type FieldStop } from './field-guide'
import { HowTo, Journal, MapPanel } from './Journal'
import { Radio } from './Radio'
import { useRideSounds, type RailSound } from './sounds'
import { currentTape, pauseRelay } from './relay'
import { MarketDay } from './MarketDay'
import { marketPin, startMarket } from './market'
import { market } from './city-layout'
import { meeting } from './city-plan'
import { Battle } from './Battle'
import { Shootout } from './Shootout'
import { Cafe } from './Cafe'
import { isRival, type Rival } from './cafe-story'
import { Conductor } from './Conductor'
import { Rail, OnBoard } from './Rail'
import { stationTickets, needsBus, type Station, type Trip } from './railway'
import { Newsroom } from './ReportDesk'
import { onAssignment, studio } from './newsroom'
import { RunningClub, OnCourse, type RunChoice } from './RunningClub'
import { saveRun, type Run } from './open-streets'
import { Modes, Trials, TrialPause, TrialResult, type Selection } from './Modes'
import { advanceTrial, duration, gapAt, recordTrial, startTrial, type Course, type Pace, type Trial } from './time-trials'
import { pauseTale, rattleCargo, sceneAt, type Scene, type Tale } from './tales'
import { TaleChip, TaleScene } from './Storybook'
import { Postcard } from './Postcard'
import { Pin, Radar, SaveAlert, SaveState, Symbol, type SaveStatus } from './ui'
import type { CloseUp, View, ViewMode } from './view'
import './tales.css'

type Overlay = { kind: 'guide'; focus?: FieldStop } | { kind: 'note'; entry: FieldStop }
  | { kind: 'riding'; trip: Trip }
  | { kind: 'club'; previous?: RunChoice; result?: { run: Run; prize: number } }
  | { kind: 'running'; choice: RunChoice }
  | { kind: 'cafe'; at?: Rival }
  | { kind: 'market'; counter?: boolean; visit?: number }
  | { kind: 'desk'; site?: string }
  | { kind: 'rail'; to?: Station }
  | { kind: 'modes' | 'battle' | 'conductor' | 'cup' | 'timeOut' } | { kind: 'trials'; previous?: Course }
  | { kind: 'result'; run: Trial; prior?: number }
  | { kind: 'map' | 'journal' | 'relay' | 'stories' | 'help' | 'event' | 'clue' | 'moment' | 'camera' } | { kind: 'tune'; era: Past } | { kind: 'talk'; id: string }
  | { kind: 'radio'; index: number; id: string } | { kind: 'scene'; id: string; tale: Tale; scene: Scene }

const speaking = (panel: Overlay | null) =>
  panel?.kind === 'talk' || panel?.kind === 'radio' || panel?.kind === 'scene' ? panel.id :
    panel?.kind === 'desk' && panel.site !== studio.id ? panel.site : undefined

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
  const rain = s.era === 'today' && !!s.rain
  const [ready, setReady] = useState(false)
  const [fatal, setFatal] = useState(false)
  const [notice, message] = useState('')
  const [firstRide, coach] = useState(initial.done.length === 0 && !initial.relay)
  const [saving, setSaving] = useState<SaveStatus>(failed ? 'broken' : 'ok')
  const [dash, setDash] = useState<Dashboard>({
    body: still(initial.pose), heading: initial.pose.heading, near: undefined, guiding: false, path: [],
  })
  const stallVisit = useRef(0)
  const trial = useRef<Trial>()
  const run = trial.current
  const [trainSound, setTrainSound] = useState<RailSound>('platform')
  const running = panel?.kind === 'running'
  const riding = panel?.kind === 'riding'
  const sounds = useRideSounds(s.era, run ? 'bike' : s.mode, dash.body, !ready || (!!panel && !riding), riding ? trainSound : undefined, rain)
  const mount = useRef<HTMLDivElement>(null)
  const drive = useRef<Drive>()
  const input = useRef(controls())
  const lastRevision = useRef(revision)
  const writing = useRef(new Map<string, string | undefined>())
  const usable = useRef(!failed)
  const state = useRef(initial)
  const stored = useRef(initial.pose)
  const paused = useRef(false)
  const repaint = useRef(false)
  const replay = useRef<number>()
  const shot = useRef<CloseUp>()
  const messageTimer = useRef(0)
  const sites = useMemo(() => markers(s), [s])
  const allSites = useRef(sites)
  allSites.current = sites
  const today = s.era === 'today'
  const target = run?.gate ?? objective(s, sites)
  const at = locationAt(s.era, dash.body)
  const end = dash.path.at(-1)
  const turn = today && !run && target && end && distance(end, target) < .01 ? nextTurn(dash.body, dash.path) : undefined
  const meters = target && Math.round(turn?.length ?? distance(target, dash.body))
  const available = run ? undefined : dash.near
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
    stored.current = next.pose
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
    if (trial.current) return
    const pose = drive.current?.pose()
    const current = state.current
    if (!pose) return
    if (distance(pose, current.pose) || pose.heading !== current.pose.heading) state.current = { ...current, pose }
    const saved = stored.current
    if (distance(pose, saved) >= .05 || Math.abs(pose.heading - saved.heading) >= .015) persist(state.current)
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
    if (p) {
      checkpoint()
      update(state.current)
    }
    repaint.current = true
    paused.current = !!p
    photo.current = p?.kind === 'camera'
    const speaker = allSites.current.find(site => site.id === speaking(p))
    shot.current = speaker ? { speaker, gesture: { kind: 'wave', elapsed: 0 } } : undefined
    replay.current = p?.kind === 'moment' ? 0 : undefined
    overlay(p)
  }

  const close = () => show(null)
  const here = () => drive.current?.pose() ?? state.current.pose

  function selectMode(key: Selection) {
    if (key === 'free') {
      const free = pauseTale(pauseRelay(state.current))
      save({ ...free, follow: 'free', waypoint: undefined })
      close()
      coach(false)
      notify('Free ride · Open the map to pick a destination')
    } else show({ kind: key })
  }

  function launch(course: Course, pace: Pace = 'Solo') {
    const engine = drive.current
    if (!engine || state.current.era !== 'today') return
    checkpoint()
    const race = startTrial(state.current, course, pace)
    trial.current = race
    close()
    coach(false)
    message('')
    engine.place(race.start)
    setDash(engine.snapshot([race.gate]))
  }

  function leaveTrial(finished = false) {
    const race = trial.current
    if (!race) return
    trial.current = undefined
    const current = state.current
    const engine = drive.current
    if (engine) {
      engine.place(current.pose)
      setDash(engine.snapshot(allSites.current))
    }
    if (finished) {
      const next = recordTrial(current, race)
      if (next !== current) save(next)
      show({ kind: 'result', run: race, prior: current.bestTimes?.[race.course.id] })
    } else close()
  }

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
      case 'waypoint':
        save({ ...current, follow: 'free', waypoint: undefined })
        notify('Waypoint cleared · Free ride')
        break
      case 'stall':
        show({ kind: 'market', counter: true, visit: ++stallVisit.current })
        break
      case 'report':
        if (current.follow !== site.id) save({ ...current, follow: site.id })
        show({ kind: 'desk', site: site.id })
        break
      case 'place': show({ kind: 'note', entry: fieldStop(site.id)! }); break
      case 'talk': {
        const recording = currentTape(current)
        const beat = sceneAt(current, site.id)
        show(recording?.person.id === site.id
          ? { kind: 'radio', id: site.id, index: recording.index }
          : beat ? { kind: 'scene', id: site.id, ...beat } : { kind: 'talk', id: site.id })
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
    const jolt = how === 'bus' && (site.kind !== 'stall' || distance(here(), market) > 28) ? rattleCargo(state.current) : undefined
    const arrived = jolt?.state ?? state.current
    const current = site.kind === 'place' || site.kind === 'waypoint' || site.kind === 'report'
      ? pauseTale(pauseRelay(arrived)) : arrived
    if (jolt) notify(jolt.notice)
    if (current.era === 'today') save({
      ...current, follow: site.id, waypoint: site.kind === 'waypoint' ? { x: site.x, z: site.z, address: site.address } : undefined,
    })
    else if (distance(here(), site) > reach(site)) save({ ...current, destination: site.id })
    if (how === 'pin') return
    if (how === 'bus' && current.era === 'today') {
      engine.place(dropOff(site))
      checkpoint()
      setDash(engine.snapshot(allSites.current))
    } else if (distance(here(), site) <= reach(site)) interact(site)
    else if (!engine.guide(site)) notify('Path blocked. Move into the street or use the map.')
  }

  function shop(order: number, item: number, skip: boolean) {
    const engine = drive.current
    const current = state.current
    if (!engine || current.era !== 'today') return
    const far = distance(here(), market) > 28
    const jolt = far ? rattleCargo(current) : undefined
    const next = startMarket(pauseTale(pauseRelay(jolt?.state ?? current)), order, item)
    const spot = marketPin(next)
    if (!spot) return
    if (skip) engine.place(dropOff(spot))
    else if (far) {
      const landing = dropOff(meeting.almaz)
      engine.place({ ...landing, heading: angle(landing, spot) })
    }
    save(next)
    coach(false)
    if (jolt) notify(jolt.notice)
    if (distance(here(), spot) <= reach(spot)) interact(spot)
    else {
      close()
      if (!engine.guide(spot)) notify('Move into the aisle or use the map to reach the stall.')
    }
    setDash(engine.snapshot(allSites.current))
  }

  function arrive(trip: Trip, stop: Station) {
    const engine = drive.current
    close()
    const landing = engine && pinStreet(stop, allSites.current, engine.blocks)
    if (!engine || !landing) return notify('No clear pavement at ' + stop.name + '. Trip cancelled.')
    const jolt = needsBus(here(), trip) ? rattleCargo(state.current) : undefined
    const current = jolt?.state ?? state.current
    const pose = dropOff(landing)
    engine.place({ ...pose, heading: angle(pose, stop) })
    save({ ...current, visitedStations: stationTickets(current.visitedStations, trip, stop) })
    coach(false)
    setDash(engine.snapshot(allSites.current))
    notify(jolt?.notice ?? stop.name + ' · ' + stop.am)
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
    let lastTrial: Trial | undefined
    const resize = new ResizeObserver(() => { drawn = undefined })
    resize.observe(host)
    let engine: Drive | undefined
    setReady(false)
    setFatal(false)
    function fallback() {
      if (!active) return
      if (trial.current) leaveTrial()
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
      const race = trial.current
      if (repaint.current || lastShot !== closeUp || lastTrial !== race) {
        repaint.current = false
        drawn = undefined
        last = now
      }
      const idle = !playing && engine.atRest(input.current)
      if (!idle) restingSince = 0
      const settled = idle && restingSince > 0 && state.current === drawn && lastReplay === undefined
      const frozen = playing && reduced && lastReplay === 5 && drawn === state.current
      const holding = closeUp && (reduced || closeUp.gesture.elapsed >= 2.8) && drawn === state.current
      if (document.hidden || (!playing && !closeUp && paused.current) || holding || frozen || (settled && !race && reduced)) {
        last = now
        frame = requestAnimationFrame(refresh)
        return
      }
      if (!race && settled && now - restingSince > 2200 && now - last < 32) {
        frame = requestAnimationFrame(refresh)
        return
      }
      const dt = last ? (now - last) / 1000 : 0
      last = now
      const sites = allSites.current
      try {
        if (race) {
          const courseSites = [...sites, race.gate]
          engine.tick(race.ride, courseSites, input.current, dt)
          const event = advanceTrial(race, engine.pose(), dt)
          if (event === 'finish') leaveTrial(true)
          else {
            if (event === 'split') courseSites[courseSites.length - 1] = race.gate
            engine.render(race.ride, courseSites)
            if (now - report > 75 || event || !drawn) {
              setDash(engine.snapshot(courseSites))
              report = now
            }
          }
        } else if (closeUp) {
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
        lastTrial = race
      } catch (error) {
        console.error('Addis view failed', error)
        fallback()
        return
      }
      frame = requestAnimationFrame(refresh)
    }
    async function run() {
      let view: View
      if (mode === 'street') {
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
        if (!gl) { fallback(); return }
        const { makeStreet } = await import('./street')
        if (!active) return
        view = makeStreet(canvas, gl, state.current.era, allSites.current, reduced, evening, rain)
      } else {
        const { makeAtlas } = await import('./atlas')
        if (!active) return
        view = makeAtlas(canvas, state.current.era, allSites.current, reduced)
      }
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
  }, [mode, s.era, reduced, evening, rain])

  useEffect(() => {
    const reset = () => {
      if (trial.current && !paused.current) show({ kind: 'timeOut' })
      else { halt(); checkpoint() }
    }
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
      if (trial.current) {
        if (['escape', 'm', '?', 'p', 'g', 'j'].includes(k)) show({ kind: 'timeOut' })
        return
      }
      if (k === 'g' && state.current.era === 'today') show({ kind: 'modes' })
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

  return <SaveState.Provider value={saving}><div class="ride" aria-busy={saving === 'saving'} data-view={mode} data-era={s.era} data-light={evening ? 'evening' : 'day'} data-weather={rain ? 'rain' : 'clear'}
    data-trial={run?.course.id} data-nearby={!!available || undefined} data-speaking={mode === 'street' && !!speaking(panel) || undefined}
    data-x={dash.body.x.toFixed(1)} data-z={dash.body.z.toFixed(1)}>
    <h1 class="visually-hidden">Echoes of Addis</h1>
    <div class="ride-world" ref={mount} onPointerDown={e => {
      e.currentTarget.setPointerCapture(e.pointerId)
      angleDrag.current = e.clientX
    }} onPointerMove={e => {
      if (angleDrag.current !== undefined) input.current.look = (angleDrag.current - e.clientX) * .009
    }} onLostPointerCapture={() => { angleDrag.current = undefined; input.current.look = 0 }} />
    {panel?.kind !== 'camera' && !riding && !running && <div class="ride-shade" />}
    {run && <div class="ride-top">
      <div class="ride-location"><b>{run.course.name}</b><span>{run.started ? 'Time trial' : 'Start pedaling'}</span></div>
      <div class="ride-level ride-trial-timer" aria-label="Time elapsed">{duration(run.elapsed)}</div>
      <button class="ride-circle" aria-label="Pause time trial" onClick={() => show({ kind: 'timeOut' })}><Symbol name="pause" /></button>
    </div>}
    {!run && panel?.kind !== 'moment' && panel?.kind !== 'camera' && !riding && !running && <div class="ride-top">
      <a class="ride-circle" href={href()} aria-label="Exit to Fidel" title="Exit to Fidel" onClick={checkpoint}><Symbol name="back" /></a>
      <div class="ride-location"><b>{at.place}</b><span lang="am">{at.am}</span>{!today && <span>{flashback(s.era).date}</span>}</div>
      <button class="ride-level" onClick={() => show({ kind: 'journal' })}>
        <Symbol name="award" /><span><span class="visually-hidden">Rider journal</span><small>LV {level(s)}</small> <b>{s.xp} XP</b></span>
      </button>
      <button class="ride-circle" aria-label="How to play" onClick={() => show({ kind: 'help' })}><Symbol name="gear" /></button>
    </div>}
    {panel?.kind === 'running' && ready
      ? <OnCourse choice={panel.choice} draw={club => drive.current?.render(state.current, [], undefined,
          { club, yaw: 0, pitch: 0, zoom: 1, portrait: true })}
          finish={run => {
            const prior = state.current
            const next = saveRun(prior, run)
            if (next !== prior) save(next)
            show({ kind: 'club', previous: panel.choice, result: { run, prize: next.xp - prior.xp } })
          }} exit={() => show({ kind: 'club', previous: panel.choice })} />
      : panel?.kind === 'riding' && ready
      ? <OnBoard trip={panel.trip} sound={setTrainSound} street={mode === 'street'} arrive={arrive} cancel={close}
          draw={train => drive.current?.render(state.current, allSites.current, undefined,
            { train, yaw: 0, pitch: 0, zoom: 1, portrait: false })} />
      : panel?.kind === 'camera'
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
        {run ? <div class="ride-objective ride-trial-gate">
          <span style={{ transform: 'rotate(' + (angle(dash.body, run.gate) - dash.heading) + 'rad)' }}><Symbol name="compass" /></span>
          <span><small>{run.gate.name} · {run.splits.length + 1} / {run.course.points.length - 1}</small><b>{meters} m</b></span>
        </div> : target ? <button class="ride-objective"
          onClick={() => dash.guiding ? drive.current?.stop() : visit(target, 'guide')}>
          <Pin site={target} />
          <span><small>{dash.guiding ? 'Stop guidance' : available?.id === target.id ? 'Nearby' : 'Guide me to'}</small>
            <b>{target.name}</b></span>
          <span class="ride-distance">{meters} m</span>
        </button> : <button class="ride-objective" onClick={() => show({ kind: 'map' })}><Symbol name="map" /> Explore the city</button>}
        {turn && s.directions !== false && <Maneuver turn={turn} />}
        {run?.ghost && <div class="ride-rival-time">
          <b>{run.ghost.pace} ghost</b>
          <span>{gapAt(run, run.splits.length - 1) ?? 'Target ' + duration(run.ghost.splits.at(-1)!)}</span>
        </div>}
        {!run && tape && <button class="ride-broadcasts" onClick={() => guideTo(tape.person.id)}>
          <Symbol name="radio" /> Tape {tape.number} · {tape.person.name}
        </button>}
        {!run && today && !tape && <button class="ride-broadcasts ride-map-count" aria-label={'Open map · ' + archive + '/' + memories.length + ' broadcasts'} onClick={() => show({ kind: 'map' })}>
          <Symbol name="radio" /> {archive}/{memories.length}
        </button>}
        {!run && today && <div class="ride-mode-links">
          <button class="ride-broadcasts" aria-label="Game modes" title="Game modes · G" aria-keyshortcuts="G"
            onClick={() => show({ kind: 'modes' })}><Symbol name="modes" /> Modes</button>
          {!tape && (target?.kind === 'stall' ?
            <button class="ride-broadcasts" onClick={() => show({ kind: 'market' })}>Bag · {s.market?.basket?.picked.length ?? 0}</button>
            : onAssignment(s.follow) || s.follow === studio.id ?
            <button class="ride-broadcasts" onClick={() => show({ kind: 'desk' })}>Desk · {s.edition?.clips.length ?? 0}/4</button>
            : <TaleChip s={s} open={() => show({ kind: 'stories' })} />)}
        </div>}
        {!today && <button class="ride-broadcasts" onClick={() => transfer()}><Symbol name="back" /> Return to Addis</button>}
      </div>
      <button class="ride-radar" aria-label={run ? 'Pause at gate' : 'City map'} aria-keyshortcuts="M"
        title={run ? 'Pause · M' : 'City map · M'} onClick={() => show({ kind: run ? 'timeOut' : 'map' })}>
        <Radar dash={dash} sites={run ? [run.gate] : sites} past={!today} target={target} />
        <span class="ride-map-key">{run ? 'Pause' : 'City map'}</span>
      </button>
      <div class="ride-under">
        {!run && mode === 'street' && <button class="ride-circle" aria-label="Photo mode" title="Photo mode · P"
          aria-keyshortcuts="P" onClick={() => show({ kind: 'camera' })}><Symbol name="camera" /></button>}
        <div class="ride-tach"><b>{Math.round(Math.abs(dash.body.speed) * 3.6)}</b><small>km/h</small></div>
        {!run && today && <button class="ride-circle" aria-label={onFoot ? 'Ride bicycle' : s.mode === 'bike' && s.owned.includes('motor') ? 'Ride motorcycle' : 'Dismount'}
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
        {run ? !run.started && <div class="ride-tip ride-trial-hint">
          <span class="ride-desktop">W to ride · A D to turn · Shift to boost</span>
          <span class="ride-mobile">Steer with the stick</span>
        </div> : available ? <button class="ride-interact" aria-keyshortcuts="E" onClick={() => interact()}>
          <kbd aria-hidden="true">E</kbd><Symbol name={available.kind === 'stall' ? 'basket' : available.kind === 'talk' ? 'chat' : available.kind === 'clue' ? 'eye' : available.kind === 'report' ? 'mic' : available.kind === 'place' ? 'book' : available.kind === 'waypoint' ? 'target' : 'radio'} /> {available.label}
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
    {panel?.kind === 'modes' && <Modes s={s} open={selectMode} close={close} />}
    {panel?.kind === 'desk' && <Newsroom s={state.current} here={here()} site={panel.site} go={visit} save={save}
      close={close} desk={() => show({ kind: 'desk' })} react={react} />}
    {panel?.kind === 'rail' && <Rail s={s} here={here()} reduced={reduced} destination={panel.to}
      board={trip => show({ kind: 'riding', trip })} arrive={arrive} close={close} />}
    {panel?.kind === 'cup' && <Shootout s={s} save={save} close={close} reduced={reduced}
      back={() => show({ kind: 'modes' })} map={() => show({ kind: 'guide', focus: fieldStop('field-pitch') })} />}
    {panel?.kind === 'club' && <RunningClub s={s} previous={panel.previous} result={panel.result}
      start={choice => show({ kind: 'running', choice })} close={close} reduced={reduced} back={() => show({ kind: 'modes' })} />}
    {panel?.kind === 'cafe' && <Cafe s={s} save={save} reduced={reduced} at={panel.at} back={() => show({ kind: 'modes' })} close={close} />}
    {panel?.kind === 'market' && <MarketDay key={panel.visit} s={state.current} save={save} close={close}
      counter={!!panel.counter} visit={shop} />}
    {panel?.kind === 'conductor' && <Conductor s={s} save={save} close={close} />}
    {panel?.kind === 'battle' && <Battle s={s} save={save} close={close} />}
    {panel?.kind === 'trials' && <Trials s={s} previous={panel.previous} close={close} start={launch} back={() => show({ kind: 'modes' })} />}
    {panel?.kind === 'timeOut' && run && <TrialPause run={run} resume={close} restart={() => launch(run.course, run.ghost?.pace)} exit={() => leaveTrial()} />}
    {panel?.kind === 'result' && <TrialResult result={panel} close={close} restart={() => launch(panel.run.course, panel.run.ghost?.pace)}
      choose={() => show({ kind: 'trials', previous: panel.run.course })} />}
    {(panel?.kind === 'map' || panel?.kind === 'guide') && <MapPanel drive={drive.current} s={s} sites={sites}
      here={here()} current={target} guide={panel.kind === 'guide'} focus={panel.kind === 'guide' ? panel.focus : undefined}
      go={visit} rail={to => show({ kind: 'rail', to })} close={close} />}
    {panel?.kind === 'note' && <FieldNote s={state.current} entry={panel.entry} close={close} save={save} play={() => show({ kind: 'cup' })}
      map={focus => show({ kind: 'guide', focus })} next={entry => visit(fieldMarker(state.current, entry), 'guide')}
      draw={mode === 'street' ? lens => {
        drive.current?.render(state.current, allSites.current, undefined, lens)
        return mount.current?.querySelector('canvas') ?? null
      } : undefined} />}
    {(panel?.kind === 'journal' || panel?.kind === 'relay' || panel?.kind === 'stories') &&
      <Journal s={s} close={close} save={save} go={guideTo}
        initial={panel.kind === 'relay' ? 'Relay' : panel.kind === 'stories' ? 'Stories' : 'Gear'} />}
    {panel?.kind === 'help' && <HowTo close={close} sounds={sounds} s={s} save={save}
      view={mode} setView={value => {
        save({ ...s, view: value }); viewMode(value); close()
      }} reduced={reduced} setReduced={value => { save({ ...s, reducedMotion: value }); close() }} />}
    {panel?.kind === 'radio' && <Radio s={s} save={save} index={panel.index} go={guideTo} close={close}
      talk={() => show({ kind: 'talk', id: panel.id })} />}
    {panel?.kind === 'scene' && <TaleScene key={panel.scene.id} s={s} tale={panel.tale} scene={panel.scene} save={save} react={react}
      close={close} go={guideTo} talk={() => show({ kind: 'talk', id: panel.id })} stories={() => show({ kind: 'stories' })} />}
    {panel?.kind === 'talk' && <Talk s={s} id={panel.id} close={close} save={save} guide={next} react={react}
      market={s.era === 'today' && panel.id === 'almaz' ? () => show({ kind: 'market' }) : undefined}
      shootout={s.era === 'today' && panel.id === 'nahom' ? () => show({ kind: 'cup' }) : undefined}
      play={s.era === 'today' && isRival(panel.id) ? () => show({ kind: 'cafe', at: panel.id as Rival }) : undefined} />}
    {panel?.kind === 'tune' && <Tune story={flashback(panel.era)} close={close} travel={() => transfer(panel.era)} />}
    {panel?.kind === 'clue' && <Witness s={s} close={close} save={save} clue watch={next} />}
    {panel?.kind === 'event' && <Witness s={s} close={close} save={save} watch={() => show({ kind: 'moment' })} />}
  </div></SaveState.Provider>
}
