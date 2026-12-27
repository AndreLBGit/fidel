import { local, meeting, offset, roads, streetAt, type Road } from './city-plan'
import type { Spot } from './navigation'
import type { Point, Pose } from './stories'

export const walkerCount = 12
export const vendorSlots = [2, 6, 10]
type Walker = Pose & { speed: number }
type Stretch = Point & {
  road: Road
  lane: number
  low: number
  high: number
  pace: number
  phase: number
  score: number
  crossing: number
}

function leaveRoom(path: Stretch, place: Point) {
  const { x, z } = local(path.road, place)
  if (Math.abs(x - path.lane) > 2 || z < path.low - 2.4 || z > path.high + 2.4) return
  if (z < (path.low + path.high) / 2) path.low = Math.max(path.low, z + 2.4)
  else path.high = Math.min(path.high, z - 2.4)
}

function stretches() {
  const paths: Stretch[] = []
  for (const road of roads) {
    const count = Math.floor((road.length - 20) / 12)
    for (const side of [-1, 1]) for (let i = 0; i < count; i++) {
      const center = 10 + (i + .5) * (road.length - 20) / count
      const seed = paths.length
      const lane = side * (8.8 + seed * 3 % 7 * .07)
      const path: Stretch = {
        ...offset(road, lane, center), road, lane, low: center - 3.96, high: center + 3.96,
        pace: 1.1 + seed * 7 % 5 * .11, phase: seed * .618 % 1, score: 0, crossing: 0,
      }
      for (const place of Object.values(meeting)) leaveRoom(path, place)
      if (path.high - path.low < 1.3) continue
      if ([path.low, center, path.high].some(z => streetAt(offset(road, side * 9.6, z)).distance < 9.58)) continue
      paths.push(path)
    }
  }
  return paths
}

function walk(walker: Walker, path: Stretch, time: number, body: Point, previous: Point, places: Spot[]) {
  const { road, lane, pace } = path
  for (const place of places) leaveRoom(path, place)
  const duration = Math.max(0, path.high - path.low) / pace
  const leg = duration + 1
  const clock = (time + path.phase * 2 * leg) % (2 * leg)
  const forward = clock < leg
  const elapsed = clock % leg
  const travel = Math.min(duration, elapsed) * pace
  const turn = Math.max(0, elapsed - duration)
  let along = forward ? path.low + travel : path.high - travel
  walker.heading = Math.atan2(road.sin, -road.cos) + Math.PI * (forward ? turn : 1 - turn)
  walker.speed = time > 0 && !turn ? pace : 0

  const here = local(road, body)
  const gap = along - here.z
  const lateral = Math.abs(lane - here.x)
  // When the rider cuts across the pavement, hold the same side until they pass.
  if (lateral >= 1.5 || Math.abs(gap) >= 1.5) path.crossing = 0
  else if (Math.abs(local(road, previous).x - lane) >= 1.5) {
    path.crossing = Math.sign(gap) || Math.sign((path.low + path.high) / 2 - along) || 1
  }
  const approach = Math.max(0, Math.min(1, (4 - Math.abs(gap)) / 3))
  const side = Math.sign(lane)
  const rider = side * here.x, width = Math.abs(lane)
  const clear = rider > 8.8 ? Math.min(width, rider - .95) : Math.max(width, rider + .95)
  let across = lane + side * (Math.max(8.05, Math.min(9.55, clear)) - width) * approach
  if (path.crossing) {
    const passed = -gap * path.crossing
    const room = Math.min(.95, (1.5 - lateral) * 1.5)
    const shift = Math.max(0, Math.min(1, room * 2, 1.5 - passed, room + passed))
    along += path.crossing * shift
    across = lane + (across - lane) * Math.max(0, Math.min(1, passed * 2))
  }
  walker.x = road.x + across * road.cos + along * road.sin
  walker.z = road.z + along * road.cos - across * road.sin
}

export function makeSidewalks() {
  const paths = stretches()
  const nearest: Stretch[] = []
  const slots = new Array<Stretch | undefined>(walkerCount).fill(undefined)
  const walkers = Array.from({ length: walkerCount }, () => ({ x: 0, z: 0, heading: 0, speed: 0 }))
  const visible = new Array<Walker | undefined>(walkerCount).fill(undefined)
  const previous = { x: 0, z: 0 }

  return (time: number, body: Point, places: Spot[], camera: Point): readonly (Walker | undefined)[] => {
    if (Math.hypot(body.x - previous.x, body.z - previous.z) > 3) {
      slots.fill(undefined)
      previous.x = body.x
      previous.z = body.z
    }
    const dx = body.x - camera.x, dz = body.z - camera.z
    const span = Math.max(1, Math.hypot(dx, dz))
    nearest.length = 0
    for (const path of paths) {
      const x = path.x - body.x, z = path.z - body.z
      const squared = x * x + z * z
      if (squared > 66 * 66) continue
      const ahead = (x * dx + z * dz) / span
      const distance = Math.sqrt(squared)
      const lateral = Math.abs(x * dz - z * dx) / span
      // Favor the narrow phone view. Keep incumbents through small camera turns.
      const inView = ahead > 0 && lateral < (ahead + span) * .31
      path.score = distance * (inView ? .4 : 1) - (slots.includes(path) ? 4 : 0)
      let i = nearest.length
      while (i && nearest[i - 1]!.score > path.score) i--
      if (i === walkerCount) continue
      for (let j = Math.min(nearest.length, walkerCount - 1); j > i; j--) nearest[j] = nearest[j - 1]!
      nearest[i] = path
    }

    // A departing slot stays hidden for a frame before it can represent someone else.
    for (const path of nearest) {
      if (slots.includes(path)) continue
      const free = slots.indexOf(undefined)
      if (free < 0) break
      slots[free] = path
    }
    for (let i = 0; i < walkerCount; i++) {
      const path = slots[i]
      if (path && nearest.includes(path)) {
        walk(walkers[i]!, path, time, body, previous, places)
        visible[i] = walkers[i]
      } else {
        if (path) path.crossing = 0
        slots[i] = undefined
        visible[i] = undefined
      }
    }
    const vendors = places.find(p => p.vendors)?.vendors
    if (vendors) for (const [i, vendor] of vendors.entries()) {
      const gap = Math.hypot(vendor.x - body.x, vendor.z - body.z)
      if (gap < 32 && gap > .72) visible[vendorSlots[i]!] = vendor
    }
    previous.x = body.x
    previous.z = body.z
    return visible
  }
}
