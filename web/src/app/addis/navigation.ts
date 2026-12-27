import { addressFor, type Address } from './addresses'
import { marketPin, stallRange } from './market'
import { market, marketAisles } from './city-layout'
import { newsroomPins } from './newsroom'
import { sceneAt } from './tales'
import { fieldMarker, fieldStop, fieldStops } from './field-guide'
import { cityLimit, districts, halfRoad, local, localNames, offset, roads, streetAt, streetEdges, visitingRadius } from './city-plan'
import { slope } from './terrain'
import { bikeRoute } from './bike-route'
import { cellKey, district, inside, rayToBlock, type Block } from './footprints'
import { broadcasts, firstOpen, meetup, pendingOuting, readyToBroadcast, type Journey } from './journey'
import { currentTape } from './relay'
import { contact, distance, flashback, gondar, pastEvent, pastGate, pastGuide, residents, start } from './stories'
import type { Era, Mode, Point, Pose } from './stories'

export type { Block } from './footprints'

export interface Spot extends Point {
  id: string
  kind: 'talk' | 'tune' | 'witness' | 'return' | 'clue' | 'gate' | 'place' | 'waypoint' | 'report' | 'stall'
  label: string
  name: string
  done: boolean
  seed?: number
  ghost?: Motion
  chair?: boolean
  address?: string
  counter?: Point
  vendors?: readonly (Pose & { speed: number })[]
}

export const radius = visitingRadius
export const reach = (site: Spot) => site.kind === 'stall' ? stallRange : radius
export const limit = (era: Era) => era === 'today' ? cityLimit : 34
export const angle = (a: Point, b: Point) => Math.atan2(b.x - a.x, a.z - b.z)
export const wrap = (radians: number) => Math.atan2(Math.sin(radians), Math.cos(radians))

export function dropOff(site: Point & { counter?: Point }): Pose {
  if (site.counter) return { x: site.x, z: site.z, heading: angle(site, site.counter) }
  const { road, along, across } = streetAt(site)
  const point = offset(road, across - Math.sign(across) * 2.4, along + 1.6)
  const place = 'id' in site && typeof site.id === 'string' && fieldStop(site.id)
  return { ...point, heading: angle(point, place ? place.building : site) }
}

export const lanesBetweenCrossings: Block[] = streetEdges.flatMap(edge => {
  const { road } = edge
  const start = edge.start.traffic, end = road.length - edge.end.traffic
  return end <= start ? [] : [{
    ...offset(road, 0, (start + end) / 2), w: 10.3, d: end - start, axis: { sin: road.sin, cos: road.cos },
  }]
})

function waypoint(p: Point & { address?: string }): Spot {
  const address = addressFor(p.address)?.name
  return { x: p.x, z: p.z, address, id: 'waypoint', kind: 'waypoint',
    name: address ?? streetAt(p).road.streetName, label: 'Clear waypoint', done: false }
}

export function pinStreet(tap: Point, sites: Spot[], blocks: Block[], target?: Address): Spot | undefined {
  let nearest: Point | undefined
  let best = Infinity
  for (const road of roads) {
    if (target?.kind === 'Street' && road.streetName !== target.name) continue
    const delta = (tap.x - road.x) * road.sin + (tap.z - road.z) * road.cos
    const centre = Math.min(road.length, Math.max(0, delta))
    if (distance(tap, offset(road, 0, centre)) > best + 10) continue
    for (const side of [-9.3, 9.3]) {
      for (const advance of [0, -6, 6, -12, 12, -20, 20]) {
        const along = Math.min(road.length - 3, Math.max(3, centre + advance))
        const p = offset(road, side, along)
        const d = distance(tap, p)
        if (d >= best || streetAt(p).distance < 9 ||
          sites.some(s => s.kind !== 'waypoint' && distance(p, s) < radius * 2)) continue
        if (target?.kind === 'Street' && streetAt(p).road.streetName !== target.name) continue
        const landing = dropOff(p)
        if (streetAt(landing).distance < 6 || !walkable(p, blocks, cityLimit, .66) ||
          !walkable(landing, blocks, cityLimit, .66)) continue
        best = d
        nearest = p
      }
    }
  }
  return nearest && waypoint({ ...nearest, address: target?.name })
}

export function markers(s: Journey): Spot[] {
  const host = currentTape(s)?.person
  const place = fieldStop(s.follow)
  const stall = s.follow === 'market' && marketPin(s)
  if (s.era === 'today') return [
    ...newsroomPins(s),
    ...(stall ? [stall] : []),
    ...(s.follow === 'waypoint' && s.waypoint ? [waypoint(s.waypoint)] : []),
    ...(s.follow === 'free' ? fieldStops : place ? [place] : []).map(stop => fieldMarker(s, stop)),
    ...residents.map((r): Spot => {
      const beat = sceneAt(s, r.id)
      return {
        ...r, ...meetup(s, r), kind: 'talk',
        label: host === r ? 'Play ' + r.name + '’s tape' : beat ? beat.scene.action : 'Talk to ' + r.name,
        done: host !== r && !beat && !firstOpen(s, r.id) && !pendingOuting(s, r),
      }
    }),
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
  if (s.follow === 'free') return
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

export function locationAt(era: Era, at: Pose) {
  if (era !== 'today') return flashback(era)
  const { road, distance: fromStreet } = streetAt(at, at.heading)
  if (fromStreet <= halfRoad) return { place: road.streetName, am: localNames[road.streetName]! }
  const person = residents.reduce((a, b) => distance(at, b) < distance(at, a) ? b : a)
  if (distance(at, person) < 36) return person
  return districts.reduce((a, b) => distance(at, b) < distance(at, a) ? b : a)
}

export function nearby(at: Point, spots: Spot[]) {
  let nearest: Spot | undefined
  for (const p of spots) {
    if (distance(at, p) > reach(p) || (nearest && distance(at, p) >= distance(at, nearest))) continue
    nearest = p
  }
  return nearest
}

const riderMargin = .48

export function walkable(p: Point, blocks: Block[], edge: number, margin = riderMargin) {
  if (Math.abs(p.x) > edge || Math.abs(p.z) > edge) return false
  const candidates = blocks.length > 200 && margin <= .66
    ? district(blocks).get(cellKey(p.x, p.z)) : blocks
  return !candidates?.some(b => inside(p.x, p.z, b, margin))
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

export function travelSpeed(body: Motion, mode: Mode, owned: Journey['owned'], edge: number) {
  const speed = topSpeed(mode, owned)
  if (mode !== 'bike' || edge !== cityLimit) return speed
  return speed * (1 - Math.max(-.16, Math.min(.23, slope(body, body.heading, 4) * 2)))
}

export function simulationStep(elapsed: number) {
  return Math.max(0, Math.min(.1, elapsed))
}

export function move(body: Motion, mode: Mode, owned: Journey['owned'], thrust: number, steer: number,
  boost: boolean, elapsed: number, blocks: Block[], edge: number, vehicles?: Block[]) {
  const desired = thrust * (thrust < 0 ? 3.2 : travelSpeed(body, mode, owned, edge) * (boost ? 1.38 : 1))
  const dt = simulationStep(elapsed)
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
const gridSpacing = 2
const routeMargin = .66
const neighbors = [[gridSpacing, 0], [-gridSpacing, 0], [0, gridSpacing], [0, -gridSpacing]] as const

function clear(a: Point, b: Point, cells: Map<number, Block[]>, edge: number) {
  const startCell = cells.get(cellKey(a.x, a.z))
  if (startCell) for (const block of startCell) {
    if (inside(a.x, a.z, block, routeMargin) && rayToBlock(a, b.x - a.x, b.z - a.z, block, riderMargin) < 1) return false
  }
  const count = Math.ceil(distance(a, b) / 0.5)
  for (let i = 1; i <= count; i++) {
    const x = a.x + (b.x - a.x) * i / count
    const z = a.z + (b.z - a.z) * i / count
    const nearby = cells.get(cellKey(x, z))
    if (!walkable({ x, z }, nearby ?? empty, edge, routeMargin)) return false
  }
  return true
}

export function resumePose(s: Journey, blocks: Block[]): Pose {
  const step = gridSpacing
  const { pose, era } = s
  const edge = limit(era)
  if (walkable(pose, blocks, edge)) return pose
  const city = era === 'today'
  const fallback = city ? start : pastGate
  if (!walkable(pose, empty, edge)) return { ...fallback, heading: pose.heading }

  const span = city ? 112 : edge * 2
  const left = city ? Math.round(pose.x / step) * step - span / 2 : -edge
  const top = city ? Math.round(pose.z / step) * step - span / 2 : -edge
  const entries = city ? roads.flatMap(r => {
    const s = Math.max(0, Math.min(r.length, (pose.x - r.x) * r.sin + (pose.z - r.z) * r.cos))
    const { x, z } = offset(r, 0, s)
    const point = { x: Math.round(x / step) * step, z: Math.round(z / step) * step }
    return point.x >= left && point.z >= top && point.x <= left + span && point.z <= top + span ? [point] : []
  }) : [{ x: pastGate.x, z: Math.round(pastGate.z / step) * step }]
  if (!entries.length) entries.push({ x: left, z: top }, { x: left + span, z: top + span })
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

function marketPath(from: Point, to: Point, cells: Map<number, Block[]>) {
  if (clear(from, to, cells, cityLimit)) return [to]
  let length = Infinity, path: Point[] = []
  const start = local(market, from), end = local(market, to)
  for (const aisle of marketAisles) {
    const a = offset(market, aisle, start.z), b = offset(market, aisle, end.z)
    const cost = distance(from, a) + distance(a, b) + distance(b, to)
    if (cost >= length || !clear(from, a, cells, cityLimit) ||
        !clear(a, b, cells, cityLimit) || !clear(b, to, cells, cityLimit)) continue
    path = [a, b, to]
    length = cost
  }
  return path.length ? path : gridPath(from, to, cells, cityLimit, 9, .5)
}

export function routeTo(from: Point, to: Point, blocks: Block[], edge: number): Point[] {
  const cells = district(blocks)
  const leavingMarket = edge === cityLimit && distance(from, market) < 26
  const enteringMarket = edge === cityLimit && distance(to, market) < 26
  if (leavingMarket && enteringMarket) {
    const path = marketPath(from, to, cells)
    if (path.length) return path
  }
  if (edge === cityLimit && distance(from, to) > 26) {
    const lanes = bikeRoute(from, to)
    const path: Point[] = []
    for (const next of lanes) {
      const last = path.at(-1) ?? from
      if (clear(last, next, cells, edge)) path.push(next)
      else {
        // The two-metre street grid can skip an entire aisle on the way to a cycle lane.
        const atMarket = (last === from && leavingMarket) || (next === to && enteringMarket)
        const detour = atMarket ? marketPath(last, next, cells) : gridPath(last, next, cells, edge, 14)
        if (!detour.length) break
        path.push(...detour)
      }
    }
    if (path.at(-1) === to) return path
  }
  if (clear(from, to, cells, edge)) return [to]
  return gridPath(from, to, cells, edge, edge * 2)
}

function gridPath(from: Point, to: Point, cells: Map<number, Block[]>, edge: number, padding: number, step = gridSpacing): Point[] {
  if (!walkable(to, cells.get(cellKey(to.x, to.z)) ?? empty, edge, routeMargin)) return []
  const low = (a: number, b: number) => Math.max(-edge, Math.floor((Math.min(a, b) - padding) / step) * step)
  const left = low(from.x, to.x), top = low(from.z, to.z)
  const size = Math.floor((-low(-from.x, -to.x) - left) / step) + 1
  const rows = Math.floor((-low(-from.z, -to.z) - top) / step) + 1
  const point = (cell: number) => ({ x: cell % size * step + left, z: Math.floor(cell / size) * step + top })
  const origin = Math.round((from.z - top) / step) * size + Math.round((from.x - left) / step)
  const prior = new Int32Array(size * rows).fill(-1)
  const cost = new Float32Array(size * rows).fill(Infinity)
  const open = new Map<number, number>([[origin, 0]])
  const seen = new Uint8Array(size * rows)
  const deltas = [-size, size, 1, -1, size + 1, -size + 1, size - 1, -size - 1]
  prior[origin] = origin
  cost[origin] = 0
  while (open.size) {
    let key = -1
    let best = Infinity
    for (const [candidate, f] of open) if (f < best) { key = candidate; best = f }
    open.delete(key)
    seen[key] = 1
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
    for (const offset of deltas) {
      const next = key + offset
      if (next < 0 || next >= prior.length || seen[next]) continue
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
