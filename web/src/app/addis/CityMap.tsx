import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { mapExtent } from './city-plan'
import { featureLabels, frame, projection, streetLabels, type Window } from './map-window'
import { pinStreet, type Block, type Spot } from './navigation'
import { mapPins } from './pins'
import { MapCredit, MapLabels, StreetPlan } from './StreetPlan'
import type { Era, Point } from './stories'
import { Pin, Symbol } from './ui'
import './city-map.css'

type Props = {
  era: Era
  here: Point
  sites: Spot[]
  selected: Spot
  select: (p: Spot) => void
  route: Point[]
  blocks?: Block[]
}

const dot = (p: Point) => ({ left: p.x, top: p.z })
const overview = frame({ x: 0, z: 0 }, 1)

export function CityMap({ era, here, sites, selected, select, route, blocks }: Props) {
  const today = era === 'today'
  const map = useRef<HTMLDivElement>(null)
  const [width, resize] = useState(320)
  const [view, set] = useState(() => selected.address ? frame(selected, 4) : overview)
  const [amharic, showAmharic] = useState(false)
  const { locate, world, scale, viewBox } = projection(view, width, today ? mapExtent : 34)
  const drag = useRef<{ x: number; z: number; id: number; start: Window; moved: boolean }>()
  const origin = locate(here)
  const line = [here, ...route].map(p => p.x + ',' + p.z).join(' ')
  const available = sites.filter(p => {
    const { x, z } = locate(p)
    return x >= 0 && x <= width && z >= 0 && z <= width
  })
  const stops = available.map(locate)
  const pins = mapPins(stops, origin, width)
  const occupied = [origin, ...pins]
  const labels = featureLabels(view, width, occupied, amharic)
  const names = streetLabels(view, width, occupied, amharic, labels)
  const detail = view.zoom >= 4
  const plan = useMemo(() => today && <StreetPlan detail={detail} />, [today, detail])
  const obstacles = useMemo(() => today ? undefined : blocks?.map(b =>
    `M${(b.x - b.w / 2).toFixed(1)} ${(b.z - b.d / 2).toFixed(1)}h${b.w.toFixed(1)}v${b.d.toFixed(1)}h-${b.w.toFixed(1)}Z`).join(''), [blocks, today])

  useLayoutEffect(() => {
    const el = map.current!
    const observer = new ResizeObserver(() => { if (el.clientWidth) resize(el.clientWidth) })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (view.zoom > 1) set(frame(selected, view.zoom))
  }, [selected])

  function zoom(factor: number) {
    set(frame(view.zoom === 1 ? selected : view, view.zoom * factor))
  }

  function pick(point: Point) {
    if (!today || selected.kind === 'place' || !blocks) return
    const road = pinStreet(point, sites, blocks)
    if (road) select(road)
  }

  const canPin = today && selected.kind !== 'place'
  return <>
    <div ref={map} class={'ride-city-plan' + (today ? '' : ' vintage')}
      data-zoom={view.zoom} tabIndex={today ? 0 : undefined} role="group"
      aria-label={today ? 'Street map. Use plus and minus to zoom, arrow keys to pan, Home to reset.' : 'Historic map'}
      onKeyDown={e => {
        if (!today || e.target !== e.currentTarget) return
        const d = width / (scale * 4)
        switch (e.key) {
          case '+': case '=': zoom(2); break
          case '-': zoom(.5); break
          case 'Home': case '0': set(overview); break
          case 'ArrowUp': set(frame({ ...view, z: view.z - d }, view.zoom)); break
          case 'ArrowDown': set(frame({ ...view, z: view.z + d }, view.zoom)); break
          case 'ArrowLeft': set(frame({ ...view, x: view.x - d }, view.zoom)); break
          case 'ArrowRight': set(frame({ ...view, x: view.x + d }, view.zoom)); break
          case 'Enter': pick(view); break
          default: return
        }
        e.preventDefault()
      }}
      onPointerDown={e => {
        if (!today || !e.isPrimary || e.button || (e.target as Element).closest('button')) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { x: e.clientX, z: e.clientY, id: e.pointerId, start: view, moved: false }
      }}
      onPointerMove={e => {
        const press = drag.current
        if (press?.id !== e.pointerId) return
        const dx = press.x - e.clientX, dz = press.z - e.clientY
        if (!press.moved && Math.hypot(dx, dz) < 6) return
        press.moved = true
        if (view.zoom > 1) set(frame({ x: press.start.x + dx / scale, z: press.start.z + dz / scale }, view.zoom))
      }}
      onPointerUp={e => {
        if (drag.current?.id !== e.pointerId) return
        const rect = e.currentTarget.getBoundingClientRect()
        if (!drag.current.moved) pick(world(e.clientX - rect.left, e.clientY - rect.top))
        drag.current = undefined
      }}
      onLostPointerCapture={e => { if (drag.current?.id === e.pointerId) drag.current = undefined }}>
      <svg viewBox={viewBox} aria-hidden="true" preserveAspectRatio="none">
        {plan}
        {!today && (era === 'assembly'
          ? <g stroke="#edcb8b" stroke-width=".24" fill="none" opacity=".6">
              {[10, 15, 20, 27].map(r => <circle key={r} cx="0" cy="2" r={r} />)}
            </g>
          : <g fill="none" stroke="#f4cf94" stroke-width=".18" opacity=".45">
              {[-8, -4, 0, 4, 8].map(x => <path key={x} transform={`translate(${x},0)`}
                d="M-16-35C-5-16-23-9-21 3S-6 26-12 35M18-35C17-23 28-21 24-5S16 6 19 16L29 35" />)}
            </g>)}
        {!today && <path d={obstacles} fill="#352b27" stroke="#b58a57" stroke-width=".18" opacity=".9" />}
        {today && <polyline points={line} stroke="#764721" stroke-width={5 / scale} opacity=".85" stroke-linejoin="round" fill="none" />}
        <polyline points={line} stroke="#ffcf55" stroke-linejoin="round" stroke-width={today ? 3 / scale : .6}
          stroke-dasharray={today ? undefined : '1 .9'} fill="none" />
      </svg>
      <svg viewBox={'0 0 ' + width + ' ' + width} aria-hidden="true">
        {labels.map(p => <text key={p.name} lang={amharic ? 'am' : 'en'} class={'ride-feature-label' + (p.rail ? ' rail' : '')}
          x={p.x} y={p.z + 4} text-anchor="middle">{p.name}</text>)}
        {names.map(p => <text key={p.name} lang={amharic ? 'am' : 'en'} class="ride-road-label"
          transform={`translate(${p.x},${p.z}) rotate(${p.angle})`} text-anchor="middle" y="3.5">{p.name}</text>)}
        {pins.map((pin, i) => <g key={available[i]!.id} stroke="#f6f6e9" stroke-width="1.5">
          <line x1={pin.x} y1={pin.z} x2={stops[i]!.x} y2={stops[i]!.z} />
          <circle cx={stops[i]!.x} cy={stops[i]!.z} r="2.4" fill="#173331" />
        </g>)}
      </svg>
      <span class="ride-map-north">N ↑</span>
      {today && view.zoom === 1 && <MapLabels width={width} pins={pins} here={origin} amharic={amharic} />}
      {today && view.zoom > 1 && <span class="ride-map-crosshair" aria-hidden="true" />}
      <i class="ride-you" style={dot(origin)} />
      {available.map((p, i) => <button key={p.id} aria-label={'Select ' + p.name} aria-pressed={p.id === selected.id}
        class="ride-map-button" style={dot(pins[i]!)} onClick={() => select(p)}><Pin site={p} /></button>)}
    </div>
    {today && <>
      <div class="ride-map-tools" role="group" aria-label="Map controls">
        <button aria-label="Zoom out" disabled={view.zoom === 1} onClick={() => zoom(.5)}>−</button>
        <button aria-label={'Reset map · ' + view.zoom + '×'} title="Show the whole city" onClick={() => set(overview)}>{view.zoom}×</button>
        <button aria-label="Zoom in" disabled={view.zoom === 8} onClick={() => zoom(2)}>+</button>
        <button aria-label="Find me" title="Find me" onClick={() => set(frame(here, Math.max(4, view.zoom)))}><Symbol name="target" /></button>
        <button aria-label={amharic ? 'EN · Show English map labels' : 'አማ · Show Amharic map labels'}
          title={amharic ? 'English map labels' : 'Amharic map labels'} onClick={() => showAmharic(!amharic)}>
          {amharic ? 'EN' : <span lang="am">አማ</span>}
        </button>
        {canPin ? <button onClick={() => pick(view)} title="Drop a waypoint at map centre">Drop pin</button>
          : <button onClick={() => set(frame(selected, Math.max(4, view.zoom)))}>Find stop</button>}
      </div>
      <MapCredit />
    </>}
  </>
}
