import { useContext, useEffect, useLayoutEffect, useRef } from 'preact/hooks'
import { createContext, type ComponentChildren } from 'preact'
import { Icon } from '../ui'
import { distance, type Point } from './stories'
import { cityLimit, rivers, roads, tracks, type Span } from './city-plan'
import type { Spot } from './navigation'
import type { Dashboard } from './drive'

const glyphs = {
  football: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 7l5 4-2 5H9l-2-5zM12 7V2m5 9 5-1m-7 6 3 4m-9-4-3 4m1-9-5-1',
  gebeta: 'M2 6q0-1 1-1h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1ZM6 9.5h.5m5.25 0h.5m5.25 0h.5M6 14.5h.5m5.25 0h.5m5.25 0h.5',
  find: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM16 16l6 6',
  headphones: 'M3 15v-4a9 9 0 0 1 18 0v4M3 13h4v8H5a2 2 0 0 1-2-2zm18 0h-4v8h2a2 2 0 0 0 2-2z',
  modes: 'M2 7a4 4 0 0 1 4-4h1l3 2h4l3-2h1a4 4 0 0 1 4 4l1 10a3 3 0 0 1-5 2l-3-4H9l-3 4a3 3 0 0 1-5-2ZM5 10h5m-2.5-2.5v5M16 11h.1m2-3h.1',
  flag: 'M5 22V3m0 1c7-5 8 5 15 0v10c-7 5-8-5-15 0',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  trail: 'M12 2v5m0 9v6M3 10h15l3-3-3-3H3zm18 8H6l-3-3 3-3h15z',
  camera: 'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  rain: 'M5 14a4 4 0 0 1 .4-8 6.1 6.1 0 0 1 11.7 1A3.6 3.6 0 0 1 19 14M9 13l-2 4m7-4-2 4m6 0-2 4m-6-2-1 2',
  moon: 'M20.5 13A9 9 0 0 1 11 3.5 8.7 8.7 0 1 0 20.5 13Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  bike: 'M5 18a3.5 3.5 0 1 1 0-7 3.5 3.5 0 1 1 0 7Zm14 0a3.5 3.5 0 1 1 0-7 3.5 3.5 0 1 1 0 7ZM5 14.5 9 7l3 7.5 4-7.5h-7m-2-2h3m2 9.5H5M14 4h2l3 10.5',
  walk: 'M13 5a1.6 1.6 0 1 1 0-3.2A1.6 1.6 0 0 1 13 5ZM5 13l2-4 5-2 3 5 4 1m-7-6-2 7 4 3 2 5m-6-8-2 5-4 2',
  moto: 'M5 19a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm14 0a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2 9h6l3 4 4-5h-4L9 10M5 15.5h6l4-6M12 5h3l4 10.5m-2-8h3',
  mic: 'M8 6a4 4 0 1 1 8 0v5a4 4 0 0 1-8 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8',
  radio: 'M4 7 19 2M3 7h18v14H3zM6 10h12M8.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM15 14h3m-3 3h3',
  compass: 'm12 2 9 19-9-5-9 5Z',
  basket: 'M3 10h18l-2.5 10H5.5L3 10Zm3-1 4-6m8 6-4-6M9 13v4m6-4v4',
  target: 'M4 12a8 8 0 1 1 16 0 8 8 0 0 1-16 0Zm8-10v4m0 12v4M2 12h4m12 0h4M12 9v6m-3-3h6',
  award: 'm12 2 8 8-8 8-8-8ZM5 15l7 7 7-7',
  gear: 'M3 6h12m4 0h2M3 12h3m4 0h11M3 18h9m4 0h5M15 4h4v4h-4zm-9 6h4v4H6zm6 6h4v4h-4z',
  heart: 'M12 21 3 12C-2 5 7 1 12 7c5-6 14-2 9 5Z',
  train: 'M5 17V6C5 2 19 2 19 6v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Zm0-5h14M5 7h14M12 7v5M8 15h.25m7.75 0h.25M8 19l-3 3m11-3 3 3',
  bus: 'M4 18h16V7c0-3-2-4-8-4S4 4 4 7zM4 12h16M4 7h16M7 15h.5M17 15h-.5M6 18v3m12-3v3M2 8v3m20-3v3',
  boost: 'm5 18 7-7 7 7M5 11l7-7 7 7',
  keys: 'M2 5h20v14H2zM6 9h.2M10 9h.2M14 9h.2M18 9h.2M8 13h.2M12 13h.2M16 13h.2M9 16h6',
}

export function Symbol({ name }: { name: string }) {
  if (!Object.hasOwn(glyphs, name)) return <Icon name={name} />
  return <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={glyphs[name as keyof typeof glyphs]} /></svg>
}

export type SaveStatus = 'ok' | 'saving' | 'broken' | 'conflict'
export const SaveState = createContext<SaveStatus>('ok')

export function SaveAlert() {
  const status = useContext(SaveState)
  if (status === 'ok' || status === 'saving') return null
  return <div class="ride-warning" role="alert">
    {status === 'conflict'
      ? 'Another tab saved this ride. Reload to continue from its last save.'
      : 'Saving is unavailable. Your previous save is untouched.'}
    {' '}New progress and XP are temporary.
    <button onClick={() => window.location.reload()}>Reload</button>
  </div>
}

export function Panel({ label, close, children, wide = false }: {
  label: string; close: () => void; children: ComponentChildren; wide?: boolean
}) {
  const root = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const element = root.current!
    element.showModal()
    return () => element.close()
  }, [])
  return <dialog class={'ride-panel' + (wide ? ' wide' : '')} ref={root} aria-label={label}
    onCancel={event => { event.preventDefault(); close() }}
    onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div class="ride-sheet">
      <button class="ride-close" aria-label="Close" onClick={close}><Symbol name="x" /></button>
      <SaveAlert />
      {children}
    </div>
  </dialog>
}

export function Pin({ site }: { site: Spot }) {
  return <span class={'ride-pin ' + site.kind + (site.done ? ' complete' : '')}>
    <Symbol name={site.done ? 'check' : site.kind === 'stall' ? 'basket' : site.kind === 'talk' ? 'chat' : site.kind === 'return' ? 'back' : site.kind === 'clue' ? 'eye' : site.kind === 'report' ? 'mic' : site.kind === 'place' ? 'book' : site.kind === 'waypoint' ? 'target' : 'radio'} />
  </span>
}

export function Radar({ dash, sites, target, past }: {
  dash: Dashboard; sites: Spot[]; target?: Spot; past: boolean
}) {
  const map = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = map.current?.getContext('2d')
    if (!ctx) return
    const { heading, body, path } = dash
    const scale = past ? 3.8 : 1.52
    const dx = (p: Point) => (p.x - body.x) * scale
    const dz = (p: Point) => (p.z - body.z) * scale
    ctx.save()
    ctx.fillStyle = past ? '#765843' : '#264748'
    ctx.fillRect(0, 0, 240, 240)
    ctx.translate(120, 120)
    ctx.rotate(-heading)
    const road = (width: number, color: string, lines: Span[] = roads) => {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.beginPath()
      if (past) {
        ctx.moveTo(dx({x:0,z:0}),-500)
        ctx.lineTo(dx({x:0,z:0}),500)
      } else for (const line of lines) {
        const x = dx(line), z = dz(line)
        if (Math.abs(x) > 170 + line.length * scale || Math.abs(z) > 170 + line.length * scale) continue
        ctx.moveTo(x, z)
        ctx.lineTo(x + line.sin * line.length * scale, z + line.cos * line.length * scale)
      }
      ctx.stroke()
    }
    ctx.lineCap = 'round'
    if (!past) road(9, '#62b3b6', rivers)
    road(past ? 36 : 31, past ? '#9d7855' : '#46665f')
    road(past ? 26 : 21, past ? '#ad8d66' : '#789088')
    if (!past) {
      ctx.setLineDash([5, 5])
      road(3, '#254446', tracks)
      ctx.setLineDash([])
      ctx.strokeStyle = '#1b373e'
      ctx.lineWidth = 2
      ctx.strokeRect((-cityLimit - body.x) * scale, (-cityLimit - body.z) * scale, cityLimit * 2 * scale, cityLimit * 2 * scale)
    }
    if (target && distance(target, body) > 4) {
      ctx.beginPath()
      ctx.lineWidth = 6
      ctx.lineJoin = 'round'
      ctx.moveTo(0, 0)
      for (const p of path.length ? path : [target]) ctx.lineTo(dx(p), dz(p))
      ctx.strokeStyle = '#ffcf54'
      ctx.stroke()
    }
    for (const site of sites) {
      const d = distance(site, body) * scale
      if (d > 106 && site.id !== target?.id) continue
      const f = d ? Math.min(1, 102 / d) : 1
      ctx.fillStyle = site.done ? '#c1ddbc' : site.kind === 'waypoint' ? '#ff9870' : site.kind === 'talk' ? '#ffcf54' : site.kind === 'clue' || site.kind === 'place' ? '#dfb1ff' : '#7ce8f3'
      ctx.strokeStyle = '#163035'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(dx(site) * f, dz(site) * f, site.id === target?.id ? 11 : 8, 0, 2 * Math.PI)
      ctx.stroke()
      ctx.fill()
    }
    if (target?.ghost) {
      ctx.beginPath()
      ctx.arc(dx(target.ghost), dz(target.ghost), 7, 0, 2 * Math.PI)
      ctx.fillStyle = '#79fcff'
      ctx.strokeStyle = '#145764'
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.fill()
    }
    ctx.rotate(heading)
    ctx.translate(-93 * Math.sin(heading), -93 * Math.cos(heading))
    ctx.font = 'bold 22px system-ui'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fffaf0'
    ctx.strokeStyle = '#173337'
    ctx.lineWidth = 5
    ctx.strokeText('N', 0, 0)
    ctx.fillText('N', 0, 0)
    ctx.restore()
  }, [dash, sites, target, past])
  return <><canvas ref={map} width="240" height="240" aria-hidden="true" />
    <span class="ride-needle"><Symbol name="compass" /></span></>
}
