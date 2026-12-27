import { arrows } from './directions'
import { cream, Frame, ink, person, shade, yellow } from './atlas-art'
import { cityScene } from './atlas-city'
import { riderStyles } from './rider-style'
import { historyScene } from './atlas-history'
import { coats, type Journey } from './journey'
import { limit, objective, type Block, type Motion, type Spot } from './navigation'
import type { Lens } from './view'
import type { Era, Point } from './stories'

function rider(a: Frame, s: Journey, ghost?: Motion) {
  const walk = s.mode === 'walk', motor = s.mode === 'moto'
  const { x, z, turn, speed, heading } = ghost ?? a.body
  const stride = Math.sin(a.time * (walk ? 12 : 8)) * Math.min(1, Math.abs(speed) / 2)
  const jacket = ghost ? '#5afcff' : coats[s.jacket] ?? coats[0]
  const look = riderStyles[s.style ?? 0]!
  const skin = '#' + look.skin.toString(16).padStart(6, '0')
  a.upright(x, z, () => {
    a.pen.rotate(heading - a.heading)
    a.pen.scale(1.3, 1.3)
    a.oval(shade, 0.26, 0.33, 0.9, walk ? 0.79 : 1.65)
    const tip = walk ? -2.08 : -2.67
    a.poly(ink, 0, tip - 0.16, 0.68, tip + 0.64, 0, tip + 0.4, -0.68, tip + 0.64)
    a.poly(yellow, 0, tip, 0.43, tip + 0.46, 0, tip + 0.28, -0.43, tip + 0.46)
    if (!walk) {
      for (const side of [-1, 1]) {
        a.oval(ink, 0, side * 1.12, motor ? 0.29 : 0.16, 0.71)
        a.line('#87939e', 0.07, 0, side * 0.89, 0, side * 1.62)
        a.line(motor ? '#25788c' : yellow, motor ? 0.5 : 0.13, 0, 0, 0, side * 1.33)
      }
      a.line(ink, 0.13, -0.78, -0.82, 0, -0.94, 0.78, -0.82)
      a.line(cream, 0.05, -0.48, -0.84, 0, -0.94, 0.48, -0.84)
      if (motor) {
        a.oval(cream, 0, -1.45, 0.28, 0.14)
        a.rect(ink, -0.42, 0.52, 0.84, 0.76)
        a.rect('#fc6045', -0.31, 1.19, 0.62, 0.16)
        a.line('#c0d1c5', 0.23, 0.5, 0.71, 0.5, 1.35)
      } else {
        a.line('#e5c08b', 0.08, -0.36, 0.18, 0, 1.28, 0.36, 0.18)
        a.line(ink, 0.11, -0.45, 0.39 + stride * 0.36, 0.45, 0.39 - stride * 0.36)
      }
    }
    for (const side of [-1, 1]) {
      const foot = (walk ? 0.31 : 0.47) + side * (motor ? 0 : stride * 0.36)
      a.line(ink, 0.29, side * 0.24, -0.09, side * 0.4, foot)
      a.line(s.owned.includes('shoes') ? yellow : cream, 0.21, side * 0.41, foot, side * 0.41, foot - 0.19)
    }
    a.pen.translate(turn * 0.21, walk ? -0.31 : -0.08)
    for (const side of [-1, 1]) {
      const hand = walk ? 0.18 + stride * side * 0.32 : -0.84
      a.line(ink, 0.36, side * 0.34, -0.41, side * 0.67, hand)
      a.line(jacket, 0.26, side * 0.34, -0.41, side * 0.67, hand)
      a.oval(skin, side * 0.67, hand, 0.135)
    }
    a.oval(ink, 0, -0.08, 0.59, 0.71)
    a.oval(jacket, 0, -0.1, 0.51, 0.63)
    a.line(yellow, 0.09, -0.39, 0.18, 0, 0.3, 0.39, 0.18)
    if (s.jacket === 3) a.line(cream, 0.07, -0.41, 0, 0, 0.12, 0.41, 0)
    a.oval(ink, 0, -0.74, 0.53, 0.54)
    const hair = look.style === 'silver' ? '#c4bec2' : look.style === 'bald' ? skin
      : look.style === 'scarf' ? cream : '#493138'
    a.oval(motor ? yellow : hair, -.03, -.82, .44, .43)
    if (motor) a.line(ink, .15, -.38, -.93, 0, -1.09, .38, -.93)
    else {
      a.line(skin, .09, -.31, -1, -.16, -1.12, .11, -1.13)
      if (look.style === 'puff') a.oval(hair, 0, -.41, .51, .36)
      if (look.style === 'braids') for (const x of [-.25, 0, .25]) a.line(hair, .13, x, -.64, x, -.16)
    }
  })
}

function marker(a: Frame, site: Spot, active: boolean) {
  const { x, z, kind, done } = site
  const color = done ? '#9aedd0' : kind === 'waypoint' ? '#ff9870' : kind === 'talk' ? yellow : kind === 'clue' || kind === 'place' ? '#dfb1ff' : '#78d3ff'
  const pulse = active ? Math.sin(a.time * 3) * 0.16 : 0
  if (kind === 'gate') {
    a.ring(ink, x, z, 5.35, .72)
    a.ring(yellow, x, z, 5.35, .46)
    a.upright(x, z, () => {
      a.oval(ink, 0, 0, 2.36, 1.18)
      a.text(site.name, yellow, 0, 0, 1.12)
    })
    return
  }
  a.oval(shade, x, z, 1.7, 1.7)
  a.ring(ink, x, z, 1.52 + pulse, 0.39)
  a.ring(color, x, z, 1.52 + pulse, 0.2)
  if (site.seed !== undefined) person(a, x, z, site.seed, site.chair ? 1.04 : 1.33)
  if (site.chair) a.upright(x, z, () => {
    a.rect('#295270', -.68, -.86, 1.36, .42)
    for (const sign of [-1, 1]) {
      a.oval(ink, sign * .72, -.42, .22, .68)
      a.line('#c4e9e6', .095, sign * .74, -.9, sign * .72, .1)
      a.oval(ink, sign * .48, .3, .12, .17)
    }
    a.oval(yellow, -.74, -.97, .14)
  })
  a.upright(x, z, () => {
    if (site.seed === undefined) {
      a.oval(ink, 0, -0.22, 1.12)
      if (kind === 'return') {
        a.line(color, 0.17, -0.68, -0.36, 0.55, -0.36, 0.55, 0.31)
        a.line(color, 0.17, -0.25, -0.78, -0.68, -0.36, -0.25, 0.06)
      } else if (kind === 'tune') {
        a.line(color, 0.12, -0.49, -0.69, 0.37, -1.11)
        a.rect(color, -0.76, -0.69, 1.52, 0.99)
        a.oval(ink, -0.24, -0.18, 0.34)
        a.rect(ink, 0.21, -0.47, 0.36, 0.19)
      } else a.poly(color, 0, -1, 0.62, -0.24, 0, 0.53, -0.62, -0.24)
    }
    const p = a.pen
    p.scale(1 / a.scale, 1 / a.scale)
    const size = Math.max(13, Math.min(17, a.scale * 1.12))
    const label = (done ? '✓ ' : '') + site.name
    p.font = `bold ${size}px system-ui, sans-serif`
    const half = p.measureText(label).width / 2 + 12
    const depth = a.depth(x, z)
    const lift = Math.max(site.seed !== undefined ? 3.52 : 1.76, 4.1 + depth) + pulse
    const below = kind === 'return' && Math.abs(depth) < 1 ? Math.cos(a.heading) >= 0 : depth > 0.5
    const top = below ? 2.55 * a.scale : -lift * a.scale - size - 14
    p.beginPath()
    p.roundRect(-half, top, half * 2, size + 14, 9)
    p.fillStyle = active ? color : ink
    p.fill()
    p.strokeStyle = active ? ink : color
    p.lineWidth = 2
    p.stroke()
    a.text(label, active ? ink : cream, 0, top + size / 2 + 7, size)
  })
}

function rain(pen: CanvasRenderingContext2D, time: number, width: number, height: number, reduced: boolean) {
  pen.fillStyle = 'rgba(29,57,91,.25)'
  pen.fillRect(0, 0, width, height)
  if (reduced) return
  pen.strokeStyle = 'rgba(230,245,255,.45)'
  pen.lineWidth = 1
  pen.beginPath()
  const count = Math.min(420, Math.ceil(width * height / 1950))
  for (let i = 0; i < count; i++) {
    const x = ((i * 137.57 + i * i * .23 + time * 46) % (width + 12)) - 6
    const y = ((i * 73.37 + time * (246 + 14 * (i % 7))) % (height + 18)) - 9
    pen.moveTo(x, y)
    pen.lineTo(x + 1.3, y + 7 + i % 4)
  }
  pen.stroke()
}

export function makeAtlas(canvas: HTMLCanvasElement, era: Era, _sites?: Spot[], reduced = false) {
  const pen = canvas.getContext('2d', { alpha: false })
  if (!pen) throw new Error('Canvas 2D is unavailable')
  const scene = era === 'today' ? cityScene() : historyScene(era)
  const blocks: Block[] = scene.blocks
  const edge = limit(era)

  let path: readonly Point[] = []
  const draw = (s: Journey, body: Motion, sites: Spot[], time: number, heading: number, replay?: number, lens?: Lens) => {
    const width = canvas.clientWidth, height = canvas.clientHeight
    if (!width || !height) return
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1)
    const w = Math.round(width * dpr), h = Math.round(height * dpr)
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    pen.save()
    pen.setTransform(w / width, 0, 0, h / height, 0, 0)
    pen.fillStyle = '#698c6b'
    pen.fillRect(0, 0, width, height)
    if (replay !== undefined && 'replay' in scene) {
      const zoom = Math.min(2.1, width / height < .75 ? 1.95 : 1.45)
      pen.translate(width * .5, height * .5)
      pen.scale(zoom, zoom)
      pen.translate(-width * .5, -height * .5)
      const center = era === 'assembly' ? { x: 7.8, z: -11 }
        : era === 'gondar' ? { x: 0, z: -17 } : { x: era === 'adwa' ? -8 : 10, z: -10 }
      const shot = new Frame(pen, { ...body, ...center }, time + replay, 0, width, height)
      scene.replay(shot, replay)
      pen.restore()
      return
    }
    const a = new Frame(pen, body, reduced && !lens?.train ? 0 : time, lens?.train ? 0 : heading, width, height, lens?.train ? .44 : 1)
    scene.paint(a, s.done.includes(era), sites, lens?.train, lens?.club)
    if (s.era === 'today' && s.evening) {
      a.rect('rgba(31,26,81,.44)', -edge, -edge, 2 * edge, 2 * edge)
      for (const site of sites) {
        if (!a.visible(site.x, site.z, 8)) continue
        const light = pen.createRadialGradient(site.x, site.z, 0, site.x, site.z, 6)
        light.addColorStop(0, 'rgba(255,186,78,.45)')
        light.addColorStop(1, 'rgba(255,186,78,0)')
        pen.fillStyle = light
        pen.fillRect(site.x - 6, site.z - 6, 12, 12)
      }
    }
    if (s.era === 'today' && s.rain) {
      pen.save()
      pen.setTransform(w / width, 0, 0, h / height, 0, 0)
      rain(pen, time, width, height, reduced)
      pen.restore()
    }
    if (lens?.train) {
      pen.restore()
      return
    }
    for (let i = 0; i < 4; i++) a.local(0, 0, i * Math.PI / 2, () => {
      a.rect(shade, -edge, edge, 2 * edge + 250, 250)
      a.rect(ink, -edge, edge, 2 * edge, 0.47)
      a.pen.setLineDash([2, 2])
      a.line('#f3c470', 0.23, -edge, edge + 0.23, edge, edge + 0.23)
    })
    arrows(body, path, (x, z, heading) => {
      a.local(x, z, heading, () => {
        a.poly(ink, -1.06, .12, 0, -.84, 1.06, .12, 1.06, .9, 0, -.03, -1.06, .9)
        a.poly(yellow, -.91, .15, 0, -.65, .91, .15, .91, .6, 0, -.22, -.91, .6)
      })
    })
    const target = objective(s, sites)
    for (const site of sites) {
      if (site !== target && target?.kind !== 'gate' && a.visible(site.x, site.z, 6)) marker(a, site, false)
    }
    if (target && a.visible(target.x, target.z, 6)) marker(a, target, true)
    if (target?.ghost && a.visible(target.ghost.x, target.ghost.z, 5)) {
      pen.save()
      pen.globalAlpha = .7
      a.ring('#63f1ff', target.ghost.x, target.ghost.z, 1.86, .22)
      rider(a, s, target.ghost)
      pen.restore()
    }
    rider(a, s)
    pen.restore()
  }

  return {
    blocks, vehicles: 'vehicles' in scene ? scene.vehicles : undefined, draw,
    trace: era === 'today' ? (_: Point, points: readonly Point[]) => { path = points } : undefined,
    dispose() {},
  }
}
