import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { RailSound } from './sounds'
import type { Journey } from './journey'
import type { Point } from './stories'
import { StreetPlan, MapCredit } from './StreetPlan'
import { interchanges, lineNames, nearestStation, needsBus, planTrip, punched, rail, services, serving, stations,
  tripAt, tripLine, type CarriageView, type Line, type Station, type TrainView, type Trip } from './railway'
import { Panel, Symbol } from './ui'
import { rattleCargo } from './tales'
import './rail.css'

const colors = { green: '#53eda7', blue: '#79c5ff' }
const points = (line: Point[]) => line.map(p => p.x + ',' + p.z).join(' ')

function Network({ trip, here }: { trip: Trip; here: Point }) {
  const path = tripLine(trip)
  const left = Math.min(...path.map(p => p.x)), right = Math.max(...path.map(p => p.x))
  const top = Math.min(...path.map(p => p.z)), bottom = Math.max(...path.map(p => p.z))
  const height = Math.max(260, bottom - top + 105, (right - left + 112) * .79)
  const width = height / .79
  const size = height / 330
  const stops = [trip.origin, ...trip.sections.map(section => section.to)]
  const anchors = [trip.origin, trip.destination, trip.change]
  const viewBox = [(left + right - width) / 2, (top + bottom - height) / 2, width, height].join(' ')
  return <svg class="rail-plan" aria-label={trip.origin.name + ' to ' + trip.destination.name + ' by light rail'} role="img" viewBox={viewBox}>
    <g opacity=".62"><StreetPlan /></g>
    {services.map(key => <polyline key={key} fill="none" stroke={colors[key]} stroke-linejoin="round"
      stroke-width={3 * size} points={points([...rail[key].segments, rail[key].point(rail[key].length)])} />)}
    <polyline points={points(path)} fill="none" stroke="#173636" stroke-width={8 * size} stroke-linejoin="round" />
    <polyline points={points(path)} fill="none" stroke="#ffda70" stroke-width={4 * size} stroke-linejoin="round" />
    {stations.map(stop => {
      const line = rail[serving(stop)[0]!]
      const p = line.point(line.platforms[line.stops.indexOf(stop)]!)
      if (anchors.includes(stop)) return null
      return <circle key={stop.name} cx={p.x} cy={p.z} r={size * (stops.includes(stop) ? 5 : 3)}
        stroke="#152c31" stroke-width={1.6 * size} fill={stops.includes(stop) ? '#fff9da' : '#88aea4'} />
    })}
    <circle cx={here.x} cy={here.z} r={size * 6} stroke="#fffef5" stroke-width={size * 2} fill="#6188f3" />
    {anchors.map((stop, i) => stop && <g key={stop.name} transform={`translate(${stop.x},${stop.z}) scale(${size})`}>
      <circle r="12" fill={i === 2 ? '#eed0ff' : '#ffdf7d'} stroke="#143432" stroke-width="2" />
      <text fill="#173732" y="5" font-size="14" font-weight="800" text-anchor="middle">{['A', 'B', '↔'][i]}</text>
    </g>)}
  </svg>
}

function Badge({ line }: { line: Line }) {
  return <span class={'rail-line ' + line}>{lineNames[line]}</span>
}

export function Rail({ s, here, board, arrive, close, reduced, destination }: {
  destination?: Station
  s: Journey; here: Point; board: (trip: Trip) => void; arrive: (trip: Trip, station: Station) => void
  close: () => void; reduced: boolean
}) {
  const [from, start] = useState(() => nearestStation(here))
  const [to, end] = useState(() => destination && destination !== from ? destination
    : from === interchanges.at(-1) ? rail.green.stops.at(-1)! : interchanges.at(-1)!)
  const trip = useMemo(() => planTrip(from, to)!, [from, to])
  const ride = needsBus(here, trip)
  const fragile = ride && !!rattleCargo(s)
  function picker(origin: boolean) {
    const stop = origin ? from : to
    const label = origin ? 'Board at' : 'Get off at'
    return <label class="rail-picker">
      <span>{origin ? 'A' : 'B'}</span>
      <span>{label}
        <select aria-label={label} value={stop.name} onChange={e => {
          const next = stations.find(place => place.name === e.currentTarget.value)!
          if (next === (origin ? to : from)) {
            start(to)
            end(from)
          } else if (origin) start(next)
          else end(next)
        }}>
          {stations.map(p => <option key={p.name} value={p.name}>{p.name}{s.visitedStations?.includes(p.name) ? ' ✓' : ''}</option>)}
        </select>
        <span lang="am">{stop.am}</span>
      </span>
    </label>
  }
  return <Panel label="Light rail" close={close} wide>
    <div class="ride-eyebrow"><Symbol name="train" /> {punched(s.visitedStations).length} / {stations.length} stops visited</div>
    <h2>Light rail</h2>
    <div class="rail-layout">
      <div class="rail-network"><Network trip={trip} here={here} /><MapCredit /></div>
      <div class="rail-board">
        <div class="rail-pickers">
          {picker(true)}
          <button aria-label="Swap stations" onClick={() => { start(to); end(from) }}>⇅</button>
          {picker(false)}
        </div>
        <div class="rail-summary" aria-live="polite">
          <Badge line={trip.sections[0]!.line} />
          {trip.change ? <> Change at <strong>{trip.change.name}</strong> <Badge line={trip.sections.at(-1)!.line} /></> : ' Direct'}
          <small>{trip.sections.length} {trip.sections.length === 1 ? 'stop' : 'stops'} · {Math.ceil(trip.duration)} s scenic ride</small>
        </div>
        <p class="ride-note">{ride ? 'A minibus takes you to ' + from.name + ' first.' : 'Walk to the platform.'}
          {fragile && ' The minibus could break your delivery.'}</p>
        <div class={'ride-actions rail-actions' + (reduced ? ' reduced' : '')}>
          <button class={reduced ? 'ride-secondary' : 'ride-primary'} onClick={() => board(trip)}><Symbol name="train" /> Scenic ride</button>
          <button class={reduced ? 'ride-primary' : 'ride-secondary'} onClick={() => arrive(trip, to)}>Go now</button>
        </div>
        <details class="rail-stops"><summary>Stops on this trip</summary>
          <ol>{[from, ...trip.sections.map(l => l.to)].map(stop => <li key={stop.name}>
            {stop.name} <span lang="am">{stop.am}</span>{trip.change === stop && ' · Change trains'}
          </li>)}</ol>
        </details>
      </div>
    </div>
    <p class="ride-note">This game covers part of the network. Travel times and platform locations are simplified.</p>
  </Panel>
}

type OnBoardProps = {
  trip: Trip; street: boolean; sound: (value: RailSound) => void; draw: (pose: TrainView) => void
  arrive: (trip: Trip, station: Station) => void; cancel: () => void
}

export function OnBoard(props: OnBoardProps) {
  const { trip, street, cancel } = props
  const live = useRef(props)
  live.current = props
  const dialog = useRef<HTMLElement>(null)
  const elapsed = useRef(0)
  const [clock, update] = useState(0)
  const [paused, pause] = useState(false)
  const [view, change] = useState<CarriageView>('follow')
  const [double, speed] = useState(false)
  const ended = useRef(false)

  function finish(station: Station) {
    if (ended.current) return
    ended.current = true
    live.current.arrive(trip, station)
  }

  useLayoutEffect(() => {
    dialog.current?.focus({ preventScroll: true })
    const stop = () => pause(true)
    window.addEventListener('blur', stop)
    return () => window.removeEventListener('blur', stop)
  }, [])
  useLayoutEffect(() => {
    let handle = 0, last = 0, report = 0
    function render() {
      const p = tripAt(trip, elapsed.current)
      live.current.draw({ line: p.line, at: p.at, direction: p.direction, view, time: elapsed.current })
    }
    function tick(now: number) {
      if (ended.current || document.hidden) { pause(true); return }
      if (last) elapsed.current += Math.min(.12, (now - last) / 1000) * (double ? 2 : 1)
      last = now
      if (elapsed.current >= trip.duration) { finish(trip.destination); return }
      render()
      if (now - report > 90) { update(elapsed.current); report = now }
      handle = requestAnimationFrame(tick)
    }
    const resize = new ResizeObserver(render)
    resize.observe(dialog.current!)
    render()
    if (!paused) handle = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(handle); resize.disconnect() }
  }, [trip, view, double, paused, street])

  const progress = tripAt(trip, clock)
  const { section, waiting, line } = progress
  useLayoutEffect(() => {
    live.current.sound(paused ? 'paused' : waiting ? 'platform' : 'rolling')
  }, [paused, waiting])
  const active = waiting ? section.from : section.to
  function cycle() { change(view === 'follow' ? 'cab' : view === 'cab' ? 'above' : 'follow') }
  return <section aria-label="On the train" class="rail-riding" ref={dialog} tabIndex={-1}
    onKeyDown={event => {
      if (event.key === 'Escape') pause(true)
      if (event.key.toLowerCase() === 'c' && street) cycle()
      if (event.code === 'Space' && event.target === event.currentTarget) { event.preventDefault(); pause(!paused) }
    }}>
    <div class="rail-now">
      <div aria-live="polite">
        <small><Badge line={line} /> {waiting ? section.transfer ? 'Change trains' : 'At platform' : 'Next stop'}</small>
        <b>{active.name}</b><span lang="am">{active.am}</span>
      </div>
      <button class="ride-circle" aria-label={paused ? 'Resume ride' : 'Pause ride'} onClick={() => pause(!paused)}>
        <Symbol name={paused ? 'play' : 'pause'} />
      </button>
    </div>
    <div class="rail-foot">
      <div><b>To {trip.destination.name}</b><small>{progress.visited} / {trip.sections.length} stops</small></div>
      <progress aria-label="Trip progress" value={clock} max={trip.duration} />
      <div class="rail-options">
        {street && <button onClick={cycle} aria-label={'Camera · ' + view}><Symbol name="camera" /> {view}</button>}
        <button aria-pressed={double} onClick={() => speed(!double)}>{double ? '2×' : '1×'}</button>
        <button onClick={() => finish(trip.destination)}>Skip to arrival</button>
      </div>
      {paused && <div class="rail-options">
        <button onClick={() => finish(section.to)}>Exit at {section.to.name}</button>
        <button onClick={cancel}>Cancel trip</button>
      </div>}
    </div>
  </section>
}
