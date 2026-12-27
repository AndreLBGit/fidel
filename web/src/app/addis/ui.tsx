import { useContext, useEffect, useLayoutEffect, useRef } from 'preact/hooks'
import { createContext, type ComponentChildren } from 'preact'
import { Icon } from '../ui'
import { distance, type Point } from './stories'
import { streets, type Spot } from './navigation'
import type { Dashboard } from './drive'

const glyphs = {
  camera: 'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  moon: 'M20.5 13A9 9 0 0 1 11 3.5 8.7 8.7 0 1 0 20.5 13Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  bike: 'M5 18a3.5 3.5 0 1 1 0-7 3.5 3.5 0 1 1 0 7Zm14 0a3.5 3.5 0 1 1 0-7 3.5 3.5 0 1 1 0 7ZM5 14.5 9 7l3 7.5 4-7.5h-7m-2-2h3m2 9.5H5M14 4h2l3 10.5',
  walk: 'M13 5a1.6 1.6 0 1 1 0-3.2A1.6 1.6 0 0 1 13 5ZM5 13l2-4 5-2 3 5 4 1m-7-6-2 7 4 3 2 5m-6-8-2 5-4 2',
  moto: 'M5 19a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm14 0a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2 9h6l3 4 4-5h-4L9 10M5 15.5h6l4-6M12 5h3l4 10.5m-2-8h3',
  radio: 'M4 7 19 2M3 7h18v14H3zM6 10h12M8.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM15 14h3m-3 3h3',
  compass: 'm12 2 9 19-9-5-9 5Z',
  target: 'M4 12a8 8 0 1 1 16 0 8 8 0 0 1-16 0Zm8-10v4m0 12v4M2 12h4m12 0h4M12 9v6m-3-3h6',
  award: 'm12 2 8 8-8 8-8-8ZM5 15l7 7 7-7',
  gear: 'M3 6h12m4 0h2M3 12h3m4 0h11M3 18h9m4 0h5M15 4h4v4h-4zm-9 6h4v4H6zm6 6h4v4h-4z',
  heart: 'M12 21 3 12C-2 5 7 1 12 7c5-6 14-2 9 5Z',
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
    <Symbol name={site.done ? 'check' : site.kind === 'talk' ? 'chat' : site.kind === 'return' ? 'back' : site.kind === 'clue' ? 'eye' : 'radio'} />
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
    const road = (width: number, color: string) => {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.beginPath()
      if (past) {
        ctx.moveTo(dx({x:0,z:0}),-500)
        ctx.lineTo(dx({x:0,z:0}),500)
      } else for (const axis of streets) {
        const i = (axis - body.x) * scale, j = (axis - body.z) * scale
        ctx.moveTo(i, -400)
        ctx.lineTo(i, 400)
        ctx.moveTo(-400, j)
        ctx.lineTo(400, j)
      }
      ctx.stroke()
    }
    road(past ? 36 : 31, past ? '#9d7855' : '#46665f')
    road(past ? 26 : 21, past ? '#ad8d66' : '#789088')
    if (!past) {
      ctx.strokeStyle = '#1b373e'
      ctx.lineWidth = 2
      ctx.strokeRect((-238 - body.x) * scale, (-238 - body.z) * scale, 476 * scale, 476 * scale)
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
      ctx.fillStyle = site.done ? '#c1ddbc' : site.kind === 'talk' ? '#ffcf54' : site.kind === 'clue' ? '#dfb1ff' : '#7ce8f3'
      ctx.strokeStyle = '#163035'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(dx(site) * f, dz(site) * f, site.id === target?.id ? 11 : 8, 0, 2 * Math.PI)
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
