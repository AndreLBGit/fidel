import { bikeLane, cycleRadius, isRoundabout, junctions, offset, streetAt, type Junction, type Road } from './city-plan'
import type { Point } from './stories'

const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

interface Leg {
  road: Road
  start: number
  end: number
}

function approach(road: Road, j: Junction) {
  return road.a === j ? 0 : road.length
}

function legs(from: ReturnType<typeof streetAt>, to: ReturnType<typeof streetAt>) {
  if (from.road === to.road) {
    const road = from.road
    if (from.across * to.across >= 0) return [{ road, start: from.along, end: to.along }]
    const crossing = from.along + to.along < road.length ? 0 : road.length
    return [{ road, start: from.along, end: crossing }, { road, start: crossing, end: to.along }]
  }
  const costs = new Map<Junction, number>([[from.road.a, from.along], [from.road.b, from.road.length - from.along]])
  const prior = new Map<Junction, Road>()
  const open = new Set([from.road.a, from.road.b])
  while (open.size) {
    let next = from.road.a, best = Infinity
    for (const key of open) {
      const cost = costs.get(key)!
      if (cost < best) { next = key; best = cost }
    }
    open.delete(next)
    for (const road of next.roads) {
      const other = road.a === next ? road.b : road.a
      const cost = best + road.length
      if (cost >= (costs.get(other) ?? Infinity)) continue
      costs.set(other, cost)
      prior.set(other, road)
      open.add(other)
    }
  }
  const { road, along } = to
  let here = (costs.get(road.a) ?? Infinity) + along < (costs.get(road.b) ?? Infinity) + road.length - along ? road.a : road.b
  if (!costs.has(here)) return []
  const path: Leg[] = [{ road, start: approach(road, here), end: along }]
  while (prior.has(here)) {
    const via = prior.get(here)!
    const before = via.a === here ? via.b : via.a
    path.push({ road: via, start: approach(via, before), end: approach(via, here) })
    here = before
  }
  path.push({ road: from.road, start: from.along, end: approach(from.road, here) })
  return path.reverse()
}

const laneInset = Math.sqrt(cycleRadius ** 2 - bikeLane.offset ** 2)

function around(at: Junction, a: Point, b: Point, append: (p: Point) => void) {
  const start = Math.atan2(a.z - at.z, a.x - at.x)
  const end = Math.atan2(b.z - at.z, b.x - at.x)
  const arc = Math.atan2(Math.sin(end - start), Math.cos(end - start))
  const n = Math.ceil(Math.abs(arc) / .26)
  for (let i = 1; i < n; i++) {
    const angle = start + arc * i / n
    append({ x: at.x + cycleRadius * Math.cos(angle), z: at.z + cycleRadius * Math.sin(angle) })
  }
  append(b)
}

export function bikeRoute(from: Point, to: Point) {
  const entry = streetAt(from), exit = streetAt(to)
  const journey = legs(entry, exit)
  const points: Point[] = []
  let lastSide = 0
  function append(p: Point) {
    if (gap(points.at(-1) ?? from, p) > .32) points.push(p)
  }
  for (const [i, { road, start, end }] of journey.entries()) {
    if (Math.abs(end - start) < .01) continue
    const near = points.at(-1) ?? from
    const side = i === 0 ? Math.sign(entry.across) || 1 :
      i === journey.length - 1 ? Math.sign(exit.across) || 1 :
        gap(near, offset(road, bikeLane.offset, start)) < gap(near, offset(road, -bikeLane.offset, start)) ? 1 : -1
    const joint = start === 0 ? road.a : road.b
    const next = end === 0 ? road.a : road.b
    const enters = i > 0 && isRoundabout(joint)
    const leaves = i + 1 < journey.length && isRoundabout(next)
    const trim = Math.sign(end - start) * Math.min(laneInset, Math.abs(end - start))
    const first = offset(road, side * bikeLane.offset, enters ? start + trim : start)
    const direction = side * Math.sign(end - start)
    if (enters && gap(near, joint) <= cycleRadius + .4) {
      around(joint, near, first, append)
    } else if (points.length && lastSide === direction) {
      const ax = near.x - joint.x, az = near.z - joint.z
      const bx = first.x - joint.x, bz = first.z - joint.z
      const divisor = 1 + (ax * bx + az * bz) / (bikeLane.offset ** 2)
      if (divisor > .9) {
        points.pop()
        append({ x: joint.x + (ax + bx) / divisor, z: joint.z + (az + bz) / divisor })
      } else append(first)
    } else append(first)
    append(offset(road, side * bikeLane.offset, leaves ? end - trim : end))
    lastSide = direction
  }
  points.push(to)
  return points
}

export function nearCrossing(p: Point, margin = 16) {
  return junctions.some(j => j.roads.length >= 3 && Math.abs(j.x - p.x) < margin && Math.abs(j.z - p.z) < margin)
}
