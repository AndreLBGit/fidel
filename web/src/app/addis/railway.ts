import { crossLine, local, mainLine, mapData, offset, railPoint, span, tracks, type Track } from './city-plan'
import { distance, type Point } from './stories'

export type Station = Point & { name: string; am: string }
export type Line = 'green' | 'blue'

const { west, east, north, south, shared } = mapData.stations
export const stations: Station[] = [...west, ...shared, ...east, ...north, ...south]
export const interchanges: Station[] = shared

function line(track: Track[], stops: Station[], side: number) {
  let length = 0
  const segments = track.map(edge => {
    const start = length
    length += edge.length
    return { ...edge, start, end: length }
  })
  const platforms = stops.map(stop => {
    let at = 0, best = Infinity
    for (const edge of segments) {
      const p = local(edge, stop)
      const along = Math.min(edge.length, Math.max(0, p.z))
      const d = p.x ** 2 + (p.z - along) ** 2
      if (d < best) {
        best = d
        at = edge.start + along
      }
    }
    return at
  })
  function point(at: number, lateral = 0) {
    const edge = segments.find(s => s.end >= at) ?? segments.at(-1)!
    return railPoint(edge, lateral, at - edge.start)
  }
  return { length, stops, platforms, point, side, segments }
}

export const rail = {
  green: line(mainLine, [...west, ...shared, ...east], -1.55),
  blue: line(crossLine, [...north, ...shared, ...south], 1.55),
}
export const services = ['green', 'blue'] as const
export const lineNames: Record<Line, string> = { green: 'Green line', blue: 'Blue line' }
export const serving = (station: Station) => services.filter(k => rail[k].stops.includes(station))
export const platformBays = stations.flatMap((stop, index) => {
  const lines = serving(stop)
  const route = rail[lines[0]!]
  const at = route.platforms[route.stops.indexOf(stop)]!
  const blocked = (p: Point) => tracks.some(track => {
    const q = local(track, p)
    return q.x ** 2 + Math.max(0, -q.z, q.z - track.length) ** 2 < 4.54 ** 2
  })
  return [-1, 1].flatMap(side => [-10, 0, 10].flatMap(shift => {
    const a = route.point(at + shift - 5)
    const b = route.point(at + shift + 5)
    const chord = span(a, b)
    const mid = offset(chord, side * 5.08, chord.length / 2)
    const frame = { ...mid, sin: chord.sin * side, cos: chord.cos * side }
    if ([-5, 0, 5].some(z => blocked(offset(frame, 0, z)))) return []
    return [{ ...frame, index, sign: shift === 0, line: lines[0]!, shared: lines.length === 2 }]
  }))
})

const waiting = platformBays.map((bay, index) => ({
  ...offset(bay, -.56, (index * 11 % 13 - 6) * .39),
  heading: Math.atan2(-bay.cos, -bay.sin) + (index % 5 - 2) * .25,
  speed: 0,
}))

export function onPlatform(p: Point) {
  return waiting.filter(w => (p.x - w.x) ** 2 + (p.z - w.z) ** 2 < 45 ** 2)
}

export function nearestStation(p: Point) {
  const cost = (q: Point) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2
  return stations.reduce((a, b) => cost(a) < cost(b) ? a : b)
}

interface Section {
  from: Station
  to: Station
  line: Line
  start: number
  end: number
  depart: number
  arrive: number
  transfer: boolean
}
export interface Trip {
  origin: Station
  destination: Station
  change?: Station
  sections: Section[]
  duration: number
  distance: number
}

function stopCount(line: Line, from: Station, to: Station) {
  const { stops } = rail[line]
  return Math.abs(stops.indexOf(to) - stops.indexOf(from))
}

export function planTrip(origin: Station, destination: Station): Trip | undefined {
  if (origin === destination) return
  const source = serving(origin), target = serving(destination)
  if (!source.length || !target.length) return
  const direct = source.find(k => target.includes(k))
  const sections: Section[] = []
  let duration = 0, distance = 0
  function add(line: Line, a: Station, b: Station) {
    const { stops, platforms } = rail[line]
    const first = stops.indexOf(a), goal = stops.indexOf(b), direction = Math.sign(goal - first)
    for (let i = first; i !== goal; i += direction) {
      const start = platforms[i]!, end = platforms[i + direction]!
      const previous = sections.at(-1)
      const transfer = !!previous && previous.line !== line
      const depart = duration + (transfer ? 3.5 : previous ? 1.1 : .6)
      const d = Math.abs(end - start)
      const arrive = depart + 1.4 + d / 16
      sections.push({ from: stops[i]!, to: stops[i + direction]!, line, start, end, depart, arrive, transfer })
      distance += d
      duration = arrive
    }
  }
  let change: Station | undefined
  if (direct) add(direct, origin, destination)
  else {
    const a = source[0]!, b = target[0]!
    const cost = (via: Station) => (stopCount(a, origin, via) + stopCount(b, via, destination)) * stations.length +
      stopCount(a, origin, via)
    change = interchanges.reduce((best, next) => cost(best) < cost(next) ? best : next)
    add(a, origin, change)
    add(b, change, destination)
  }
  return { origin, destination, sections, change, distance, duration }
}

export interface TrainPosition { line: Line; at: number; direction: number }
export type CarriageView = 'follow' | 'cab' | 'above'
export type TrainView = TrainPosition & { view: CarriageView; time: number }

export function tripAt(trip: Trip, seconds: number) {
  const time = Math.max(0, seconds)
  const index = trip.sections.findIndex(section => time < section.arrive)
  const section = trip.sections[index < 0 ? trip.sections.length - 1 : index]!
  const { start, end, depart, arrive, line } = section
  const duration = arrive - depart
  const t = Math.max(0, Math.min(duration, time - depart))
  const ramp = Math.min(1.4, duration / 2)
  const rate = (end - start) / (duration - ramp)
  const at = t < ramp ? start + rate * t * t / (2 * ramp)
    : t > duration - ramp ? end - rate * (duration - t) ** 2 / (2 * ramp)
    : start + rate * (t - ramp / 2)
  return { line, at, direction: Math.sign(end - start), section, waiting: time < depart, finished: index < 0,
    visited: index < 0 ? trip.sections.length : index }
}

export function carriage({ line, at, direction }: TrainPosition, car = 0) {
  const track = rail[line]
  const centre = (d: number) => {
    const a = track.point(d - 5 * direction, track.side)
    const b = track.point(d + 5 * direction, track.side)
    return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: Math.atan2(b.x - a.x, b.z - a.z) }
  }
  const body = centre(at)
  if (!car) return body
  let d = at + direction * car * 11
  let part = centre(d)
  for (let i = 0; i < 3; i++) {
    const gap = 11 - Math.hypot(part.x - body.x, part.z - body.z)
    if (Math.abs(gap) < .08) break
    d += direction * car * gap
    part = centre(d)
  }
  return part
}

function shuttle(line: Line) {
  const stops = rail[line].stops
  const from = stops[0]!, to = stops.at(-1)!
  const out = planTrip(from, to)!, back = planTrip(to, from)!
  const length = out.duration + back.duration + 4
  return (time: number) => {
    const t = (time + length) % length
    return t < out.duration + 2 ? tripAt(out, t) : tripAt(back, t - out.duration - 2)
  }
}

export const trains = { green: shuttle('green'), blue: shuttle('blue') }

export const punched = (visited?: string[]) => stations.filter(station => visited?.includes(station.name))

export const needsBus = (here: Point, trip: Trip) => distance(here, trip.origin) > 20

export function stationTickets(prior: string[] | undefined, trip: Trip, exit: Station) {
  const visited = new Set(prior)
  visited.add(trip.origin.name)
  for (const { to } of trip.sections) {
    visited.add(to.name)
    if (to === exit) break
  }
  return [...visited]
}

export function tripLine(trip: Trip) {
  const points: Point[] = []
  for (const section of trip.sections) {
    const track = rail[section.line]
    const vertices = track.segments.filter(edge => edge.start > Math.min(section.start, section.end) &&
      edge.start < Math.max(section.start, section.end))
    points.push(track.point(section.start), ...section.start < section.end ? vertices : vertices.reverse())
  }
  const last = trip.sections.at(-1)!
  points.push(rail[last.line].point(last.end))
  return points
}
