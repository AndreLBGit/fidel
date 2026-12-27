import { broadcasts, firstOpen, meetup, pendingOuting, readyToBroadcast, type Journey } from './journey'
import { currentTape } from './relay'
import { contact, distance, flashback, gondar, pastEvent, pastGate, pastGuide, residents, start } from './stories'
import type { Era, Mode, Point, Pose } from './stories'

export interface Block extends Point { w: number; d: number }

export interface Spot extends Point {
  id: string
  kind: 'talk' | 'tune' | 'witness' | 'return' | 'clue'
  label: string
  name: string
  done: boolean
  seed?: number
}

export const streets = [-200, -100, 0, 100, 200]
export const radius = 4.4
export const limit = (era: Era) => era === 'today' ? 238 : 34
export const angle = (a: Point, b: Point) => Math.atan2(b.x - a.x, a.z - b.z)
export const wrap = (radians: number) => Math.atan2(Math.sin(radians), Math.cos(radians))

export function dropOff(site: Point): Pose {
  const dx = site.x - Math.round(site.x / 100) * 100
  const dz = site.z - Math.round(site.z / 100) * 100
  const point = Math.abs(dx) <= Math.abs(dz)
    ? { x: site.x - Math.sign(dx) * 2.4, z: site.z + 1.6 }
    : { x: site.x + 1.6, z: site.z - Math.sign(dz) * 2.4 }
  return { ...point, heading: angle(point, site) }
}

export const lanesBetweenCrossings: Block[] = streets.flatMap(road =>
  [-250, -150, -50, 50, 150, 250].flatMap(center => [
    { x: road, z: center, w: 10.3, d: 79 },
    { x: center, z: road, w: 79, d: 10.3 },
  ]))

export function markers(s: Journey): Spot[] {
  const host = currentTape(s)?.person
  if (s.era === 'today') return [
    ...residents.map((r): Spot => ({
      ...r, ...meetup(s, r), kind: 'talk', label: host === r ? 'Play ' + r.name + '’s tape' : 'Talk to ' + r.name,
      done: host !== r && !firstOpen(s, r.id) && !pendingOuting(s, r),
    })),
    ...broadcasts(s).map((m): Spot => ({
      ...m, kind: 'tune', name: m.title, label: 'Tune in · ' + m.place, done: s.done.includes(m.id),
      seed: undefined,
    })),
  ]
  const story = flashback(s.era)
  const ready = s.done.includes(story.task.id)
  const sites: Spot[] = [
    { ...pastGate, id: 'return', name: 'Addis Ababa', kind: 'return', label: 'Return to Addis', done: false },
    { ...pastGuide, id: story.id, name: story.voice, seed: story.seed, kind: 'talk', label: 'Talk to ' + story.voice, done: ready },
  ]
  if (ready) sites.push({
    ...pastEvent, id: 'event', kind: 'witness', name: story.action, label: story.action, done: s.done.includes(story.id),
  })
  sites.push({
    ...story.clue, kind: 'clue', name: story.clue.title, label: 'Examine clue', done: s.done.includes(story.clue.id),
  })
  return sites
}

export function objective(s: Journey, sites: Spot[]) {
  if (s.era !== 'today') return sites.find(p => p.id === s.destination)
    ?? sites.find(p => (p.kind === 'talk' || p.kind === 'witness') && !p.done) ?? sites[0]!
  return sites.find(p => p.id === s.follow) ?? sites.find(p => !p.done)
}

export function nextStop(s: Journey, current: string): string | null {
  const stations = markers(s)
  if (s.era === 'today' && readyToBroadcast(s)) return 'hana'
  const speaker = residents.find(r => r.id === current)
  const outing = speaker && meetup(s, speaker)
  if (outing && distance(s.pose, outing) > radius) return current
  if (current === 'hana' && s.done.includes('learning') && !s.done.includes('assembly')) return 'assembly'
  const unlocked = broadcasts(s)
  if (current === 'hana' && unlocked.includes(gondar) && !s.done.includes(gondar.id)) return gondar.id
  const nearbyStory = unlocked.find(m => m.near === current && !s.done.includes(m.id))
  if (nearbyStory) return nearbyStory.id
  const broadcast = unlocked.find(m => m.id === current)
  if (s.era === 'today' && broadcast) {
    const guide = contact(broadcast.near)
    if (firstOpen(s, guide.id)) return guide.id
  }
  return stations.filter(p => !p.done && p.id !== current)
    .sort((a, b) => distance(a, s.pose) - distance(b, s.pose))[0]?.id ?? null
}

export function afterReply(s: Journey, speaker: string): Journey {
  if (s.era !== 'today' || s.follow !== speaker || firstOpen(s, speaker)) return s
  return { ...s, follow: nextStop(s, speaker) }
}

export function locationAt(era: Era, at: Point) {
  if (era !== 'today') return flashback(era)
  let nearest = residents[0]!
  for (const n of residents) if (distance(at, n) < distance(at, nearest)) nearest = n
  if (distance(at, nearest) > 75 && at.z < -140 && at.x < -40) return { place: 'Arada', am: 'አራዳ' }
  if (distance(at, nearest) > 80) return { place: 'Addis Ababa', am: 'አዲስ አበባ' }
  return nearest
}

export function nearby(at: Point, spots: Spot[]) {
  let nearest: Spot | undefined
  for (const p of spots) {
    if (distance(at, p) > radius || (nearest && distance(at, p) >= distance(at, nearest))) continue
    nearest = p
  }
  return nearest
}

const riderMargin = .48

export function walkable(p: Point, blocks: Block[], edge: number, margin = riderMargin) {
  return Math.abs(p.x) <= edge && Math.abs(p.z) <= edge &&
    !blocks.some(b => Math.abs(p.x - b.x) < b.w / 2 + margin && Math.abs(p.z - b.z) < b.d / 2 + margin)
}

const footprints = new WeakMap<Block[], Map<number, Block[]>>()

function district(blocks: Block[]) {
  const saved = footprints.get(blocks)
  if (saved) return saved
  const cells = new Map<number, Block[]>()
  for (const b of blocks) {
    const minX = Math.floor((b.x - b.w / 2 - 1) / 8)
    const minZ = Math.floor((b.z - b.d / 2 - 1) / 8)
    for (let x = minX; x <= Math.floor((b.x + b.w / 2 + 1) / 8); x++) {
      for (let z = minZ; z <= Math.floor((b.z + b.d / 2 + 1) / 8); z++) {
        const key = x + z * 128
        const entries = cells.get(key)
        if (entries) entries.push(b)
        else cells.set(key, [b])
      }
    }
  }
  footprints.set(blocks, cells)
  return cells
}

export interface Motion extends Pose {
  speed: number
  turn: number
}
export const still = (pose: Pose): Motion => ({ ...pose, speed: 0, turn: 0 })

export function topSpeed(mode: Mode, owned: Journey['owned']) {
  return mode === 'walk' ? (owned.includes('shoes') ? 5.3 : 3.7)
    : mode === 'bike' ? (owned.includes('gears') ? 11.2 : 8) : 16
}

export function move(body: Motion, mode: Mode, owned: Journey['owned'], thrust: number, steer: number,
  boost: boolean, elapsed: number, blocks: Block[], edge: number, vehicles?: Block[]) {
  const desired = thrust * (thrust < 0 ? 3.2 : topSpeed(mode, owned) * (boost ? 1.38 : 1))
  const dt = Math.min(elapsed, 0.1)
  const accel = thrust === 0 || thrust * body.speed < 0 ? 30 : mode === 'moto' ? 13 : 10
  body.speed += Math.max(-dt * accel, Math.min(dt * accel, desired - body.speed))
  body.turn += (steer - body.turn) * (1 - Math.exp(-14 * dt))
  body.heading = wrap(body.heading + body.turn * (mode === 'walk' ? 3.05 : 2.28) * dt)
  const stride = body.speed * dt
  if (!stride) return
  const steps = Math.max(1, Math.ceil(Math.abs(stride) / 0.35))
  const dx = Math.sin(body.heading) * stride / steps
  const dz = -Math.cos(body.heading) * stride / steps
  for (let i = 0; i < steps; i++) {
    const x = body.x + dx
    const z = body.z + dz
    const before = { x: body.x, z: body.z }
    const across = { x, z: body.z }
    if (walkable(across, blocks, edge) && (!vehicles || walkable(across, vehicles, edge))) body.x = x
    const forward = { x: body.x, z }
    if (walkable(forward, blocks, edge) && (!vehicles || walkable(forward, vehicles, edge))) body.z = z
    if (distance(body, before) < 0.01 * Math.abs(stride) / steps) {
      body.speed = 0
      return
    }
  }
}

const empty: Block[] = []
const step = 2
const routeMargin = .66
const neighbors = [[step, 0], [-step, 0], [0, step], [0, -step]] as const

function clear(a: Point, b: Point, cells: Map<number, Block[]>, edge: number) {
  // A stopped rider can already be inside the extra route margin. Check the
  // segment against the actual collision box before the first half-metre sample.
  const startCell = cells.get(Math.floor(a.x / 8) + Math.floor(a.z / 8) * 128)
  if (startCell) for (const block of startCell) {
    const x = block.x - a.x, z = block.z - a.z
    if (Math.abs(x) >= block.w / 2 + routeMargin || Math.abs(z) >= block.d / 2 + routeMargin) continue
    const w = block.w / 2 + riderMargin, d = block.d / 2 + riderMargin
    const dx = b.x - a.x, dz = b.z - a.z
    if (x + w <= Math.min(0, dx) || x - w >= Math.max(0, dx) ||
        z + d <= Math.min(0, dz) || z - d >= Math.max(0, dz)) continue
    if (Math.abs(dx * z - dz * x) < w * Math.abs(dz) + d * Math.abs(dx)) return false
  }
  const count = Math.ceil(distance(a, b) / 0.5)
  for (let i = 1; i <= count; i++) {
    const x = a.x + (b.x - a.x) * i / count
    const z = a.z + (b.z - a.z) * i / count
    const nearby = cells.get(Math.floor(x / 8) + Math.floor(z / 8) * 128)
    if (!walkable({ x, z }, nearby ?? empty, edge, routeMargin)) return false
  }
  return true
}

export function resumePose(s: Journey, blocks: Block[]): Pose {
  const { pose, era } = s
  const edge = limit(era)
  if (walkable(pose, blocks, edge)) return pose
  const city = era === 'today'
  const fallback = city ? start : pastGate
  if (!walkable(pose, empty, edge)) return { ...fallback, heading: pose.heading }

  // Flood one city block from its intersections, or a historical scene from its gate.
  // A walkable point outside that connected area can leave the rider walled in.
  const span = city ? 100 : edge * 2
  const left = city ? Math.floor(pose.x / span) * span : -edge
  const top = city ? Math.floor(pose.z / span) * span : -edge
  const entries = city
    ? [left, left + span].flatMap(x => [top, top + span].map(z => ({ x, z })))
    : [{ x: pastGate.x, z: Math.round(pastGate.z / step) * step }]
  const size = span / step + 1
  const index = (p: Point) => ((p.z - top) * size + p.x - left) / step
  const seen = new Uint8Array(size * size)
  const queue = entries.filter(p => walkable(p, blocks, edge, routeMargin))
  for (const entry of queue) seen[index(entry)] = 1
  const cells = district(blocks)
  const near = nearby(pose, markers(s))
  let best: Point = fallback
  let closest = Infinity
  for (const here of queue) {
    // Two points in the same interaction circle are at most one diameter apart.
    const score = distance(here, pose) + (near && distance(here, near) > radius ? radius * 2 : 0)
    if (score < closest) {
      best = here
      closest = score
    }
    for (const [dx, dz] of neighbors) {
      const there = { x: here.x + dx, z: here.z + dz }
      if (there.x < left || there.x > left + span || there.z < top || there.z > top + span) continue
      const key = index(there)
      if (seen[key] || !clear(here, there, cells, edge)) continue
      seen[key] = 1
      queue.push(there)
    }
  }
  return { ...best, heading: pose.heading }
}

export function routeTo(from: Point, to: Point, blocks: Block[], edge: number): Point[] {
  const cells = district(blocks)
  if (clear(from, to, cells, edge)) return [to]
  const size = Math.floor(edge * 2 / step) + 1
  const cell = (p: Point) => Math.round((p.z + edge) / step) * size + Math.round((p.x + edge) / step)
  const point = (cell: number) => ({ x: cell % size * step - edge, z: Math.floor(cell / size) * step - edge })
  const origin = cell(from)
  const prior = new Int32Array(size * size).fill(-1)
  const cost = new Float32Array(size * size).fill(Infinity)
  const open = new Map<number, number>([[origin, 0]])
  const seen = new Set<number>()
  prior[origin] = origin
  cost[origin] = 0
  while (open.size) {
    let key = -1
    let best = Infinity
    for (const [candidate, f] of open) if (f < best) { key = candidate; best = f }
    open.delete(key)
    seen.add(key)
    const here = key === origin ? from : point(key)
    if (distance(here, to) <= 3 && clear(here, to, cells, edge)) {
      const chain: Point[] = [to]
      for (let k = key; k !== origin; k = prior[k]!) chain.push(point(k))
      const path: Point[] = []
      let last = from
      for (let i = chain.length - 1; i >= 0;) {
        while (i > 0 && clear(last, chain[i - 1]!, cells, edge)) i--
        last = chain[i--]!
        path.push(last)
      }
      return path
    }
    for (const offset of [-size, size, 1, -1, size + 1, -size + 1, size - 1, -size - 1]) {
      const next = key + offset
      if (next < 0 || next >= prior.length || seen.has(next)) continue
      const there = point(next)
      const stride = distance(here, there)
      const tentative = cost[key]! + stride
      if (stride > 4.5 || tentative >= cost[next]! || !clear(here, there, cells, edge)) continue
      prior[next] = key
      cost[next] = tentative
      open.set(next, tentative + distance(there, to) * 1.15)
    }
  }
  return []
}
