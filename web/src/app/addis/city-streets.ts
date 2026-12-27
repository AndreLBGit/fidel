import { bikeLane, corridor, halfRoad, cycleRadius, islandRadius, isRoundabout, junctions, local, offset, railPoint, rivers, streetAt, streetEdges, tracks, type Road, type Track, type StreetEdge } from './city-plan'
import { platformSigns, type Sign } from './city-atlas'
import { platformBays } from './railway'
import { lamps, waterways } from './city-layout'
import type { City, Site } from './city-mesh'

const ivory = 0xffefd1
const metal = 0x354255

function crossing(s: Site) {
  for (let i = 0; i < 15; i++) s.floor(i - 7, 10, .51, 2.35, .009, ivory)
  s.floor(2.66, 12, 5.1, .29, .009, ivory)
}

function pavement(city: City, { road, start, end }: StreetEdge) {
  const base = city.facing(road)
  const l = road.length
  base.floor(0, l / 2, 24.6, l + 1, -.019, 0xc9b399, 'pavers')
  const count = Math.ceil(l / 18)
  for (let i = 0; i < count; i++) {
    const mid = l * (i + .5) / count
    for (const side of [-1, 1]) base.floor(side * halfRoad / 2, mid, halfRoad, l / count, -.004, 0xffffff, 'asphalt')
  }
  const near = start.paint, far = end.paint
  const length = l - near - far
  if (length < 1) return
  if (start.crossing) crossing(base.at(0, near - 12))
  if (end.crossing) crossing(base.at(0, l - far + 12, 2))
  const mid = near + length / 2
  for (const side of [-1, 1]) {
    const right = base.at(0, mid, side === 1 ? 0 : 2)
    const n = Math.ceil(length / 21)
    for (let i = 0; i < n; i++) {
      const z = length * ((i + .5) / n - .5)
      right.at(bikeLane.offset, z, 1).floor(0, 0, length / n, bikeLane.width, 0, 0xffffff, 'cycle')
      right.floor(10.19, z, 4.35, length / n, -.015, 0xffffff, 'pavers')
      if (length / n > 9) right.floor(bikeLane.offset, z, 1.38, 2.5, .004, 0xffffff, 'bikeLane')
    }
    right.floor(bikeLane.offset - bikeLane.width / 2 + .02, 0, .13, length, .004, ivory)
    right.floor(bikeLane.offset + bikeLane.width / 2 - .04, 0, .09, length, .004, 0xd9e0bd)
    right.floor(8.16, 0, .31, length, .021, 0xffffff, 'curb')
    right.floor(8.98, 0, .29, length, .021, 0xe9b768)
    right.floor(.13, 0, .105, length, .001, 0xeeb76c)
    for (let i = -length / 2 + 2; i < length / 2; i += 7.4) right.floor(5.07, i, .15, 3, .001, ivory)
  }
}

function circle(s: Site) {
  const n = 32
  const point = (i: number, radius: number, y: number) =>
    [Math.sin(i * 2 * Math.PI / n) * radius, y, Math.cos(i * 2 * Math.PI / n) * radius] as const
  for (let i = 0; i < n; i++) {
    const ring = (inner: number, outer: number, y: number, paint: number, texture: 'asphalt' | 'cycle' | 'white' = 'white') => {
      s.face([point(i, inner, y), point(i, outer, y), point(i + 1, outer, y), point(i + 1, inner, y)], paint, texture)
    }
    ring(islandRadius - .2, cycleRadius - 1.25, .002, 0xffffff, 'asphalt')
    ring(cycleRadius - 1.25, cycleRadius - 1.07, .007, ivory)
    ring(cycleRadius - 1.07, cycleRadius + 1.11, .005, 0xffffff, 'cycle')
    ring(cycleRadius + 1.11, cycleRadius + 1.24, .007, ivory)
    if (i % 2 === 0) ring(islandRadius + .61, islandRadius + .75, .009, ivory)
    const curb = i % 2 ? 0x333844 : ivory
    s.face([point(i, islandRadius, 0), point(i + 1, islandRadius, 0),
      point(i + 1, islandRadius, .24), point(i, islandRadius, .24)], curb)
    ring(islandRadius - .36, islandRadius, .24, curb)
    ring(1.98, islandRadius - .36, .22, i % 3 ? 0x609742 : 0x81a549)
  }
}

function lamp(s: Site) {
  s.block(0, 0, .21, .21)
  for (let i = 0; i < 4; i++) {
    s.at(0, 0, i).face([[-.17, 0, .17], [.17, 0, .17], [.078, 7.5, .078], [-.078, 7.5, .078]], metal, 'white', .54)
  }
  s.front(-1.46, 7.34, 0, 3.12, .16, metal)
  s.floor(-1.46, 0, 3.12, .17, 7.43, metal)
  s.floor(-3.41, 0, 1.37, .47, 7.53, 0x263143)
  for (const side of [-1, 1]) {
    s.front(-3.41, 7.31, side * .235, 1.37, .22, 0x263143)
    s.at(-3.41 + side * .685, 0, 1).front(0, 7.31, 0, .47, .22, 0x263143)
  }
  s.floor(-3.41, 0, 1.37, .47, 7.31, s.city.evening ? 0xffefac : 0xffcf75, 'light')
  if (s.city.evening) {
    s.halo(-3.41, 7.26, 0)
    s.glow(-3.41, 0, 7.6, 7.6, .37)
    s.glow(-3.41, 0, 3.8, 3.8, .22)
  }
}

function viaduct(city: City, track: Track) {
  const s = city.facing(track)
  const d = track.length, mid = d / 2
  s.box(0, 7.14, mid, 6.5, 1.32, d + 1.55, 0xb7aa99)
  function strip(x: number, y: number, w: number, h: number) {
    const a = x * track.near, b = d + x * track.far
    s.box(x, y, (a + b) / 2, w, h, b - a + .035, metal)
  }
  for (const side of [-1, 1]) {
    for (const dx of [-.69, .69]) strip(side * 1.55 + dx, 8.45, .14, .14)
    strip(side * 1.55, 13.4, .05, .09)
    const count = Math.ceil(d)
    let start = 0
    for (let i = 0; i <= count; i++) {
      const p = railPoint(track, side * 3.25, (i + .5) * d / count)
      if (i < count && !tracks.some(other => {
        if (other === track) return false
        const q = local(other, p)
        return q.x ** 2 + Math.max(-q.z, q.z - other.length, 0) ** 2 < 3.17 ** 2
      })) continue
      if (i > start) {
        const a = start === 0 ? side * 3.25 * track.near : start * d / count
        const b = i === count ? d + side * 3.25 * track.far : i * d / count
        s.box(side * 3.25, 8.15, (a + b) / 2, .25, .86, b - a, 0xeee1c4)
        s.box(side * 3.39, 8.31, (a + b) / 2, .13, .25, b - a, 0x44776c)
      }
      start = i + 1
    }
  }
  for (let at = 18; at < d - 10; at += 39) {
    s.box(0, 8.46, at, .14, 5.18, .14, metal)
    s.box(0, 13.5, at, 4.9, .13, .14, metal)
    for (const dx of [-11.38, 11.38]) {
      const p = offset(track, dx, at)
      if (streetAt(p).distance < 11 || lamps.some(l => Math.hypot(l.x - p.x, l.z - p.z) < 2)) continue
      s.solid(dx, at, 1.36, 1.45, 6.29, 0xb7ab95)
      s.box(dx, 5.29, at, 1.96, .99, 1.96, 0xd0bfa7)
      s.box(dx * .5, 6.13, at, 13, 1.07, 2, 0x968d83)
      s.shade(dx * .5, at, 13, 2, 6)
    }
  }
}

function platforms(city: City) {
  for (const bay of platformBays) {
    const s = city.facing(bay)
    const accent = bay.line === 'green' ? 0x16846d : 0x28568e
    s.box(0, 7.66, 0, 3.6, 1.34, 10.17, 0xc4c2b5)
    s.floor(-1.38, 0, .26, 10.1, 9.03, 0xffc952)
    s.box(1.67, 8.93, 0, .16, 1.07, 10, metal)
    for (const z of [-3.58, 3.58]) s.box(.89, 9, z, .17, 3.45, .17, 0x35605f)
    s.box(.15, 12.35, 0, 3.92, .25, 10.16, accent)
    s.floor(.12, 0, 3.64, 9.99, 12.62, 0x9dc6c4)
    s.floor(-1.25, 0, .14, 10, 12.64, bay.shared ? 0x336cc7 : ivory)
    if (city.evening) s.box(-.81, 12.25, 0, .17, .12, 7.5, 0xffe1a2, 1, 'light')
    if (bay.sign) {
      const board = s.at(.85, 0, -1)
      board.box(0, 10.69, 0, 3.96, 1.45, .12, metal)
      const label = platformSigns[bay.index]!
      board.front(0, 10.72, .068, 3.9, 1.39, 0xffffff, label)
      board.at(0, 0, 2).front(0, 10.72, .068, 3.9, 1.39, 0xffffff, label)
      s.box(.41, 9.45, 0, .57, .18, 3.5, 0xe68339)
      for (const z of [-1.31, 1.31]) s.box(.41, 9, z, .38, .45, .2, metal)
    }
    s.shade(0, 0, 3.58, 10, 8, .22)
  }
}

function streetSigns(city: City) {
  function post(road: Road, at: number, label: Sign, back: Sign = label, side = 1) {
    const s = city.facing(road).at(side * 10.64, at, side === 1 ? 0 : 2)
    s.solid(0, 0, .16, .16, 5.6, metal)
    s.box(1.52, 5.16, 0, 3.21, .89, .11, ivory)
    s.front(1.52, 5.2, .061, 3.1, .8, 0xffffff, label)
    s.at(1.52, 0, 2).front(0, 5.2, .061, 3.1, .8, 0xffffff, back)
  }
  const street = corridor('Cameroon Street')[0]!
  for (const at of [14, street.length - 23]) post(street, at, 'cameroon', 'bole')
  const avenue = corridor('Africa Avenue')
  post(avenue[0]!, 26, 'meskel', 'africa', -1)
  post(avenue[1]!, 28, 'africa', 'bole')
  post(avenue[5]!, 61, 'africa', 'airport', -1)
  post(corridor('Churchill Avenue')[1]!, 30, 'piazza', 'churchill')
  post(corridor('Churchill Avenue')[2]!, 63, 'churchill', 'stadium', -1)
  const king = corridor('King George VI Avenue')[0]!
  post(king, 25, 'sidist', 'arat')
  post(king, 83, 'arat', 'sidist', -1)
  post(corridor('Haile Gebreselassie Avenue')[3]!, 26, 'megenagna', 'rail')
}

export function layStreets(city: City) {
  const base = city.ground()
  for (let x = -420; x <= 420; x += 40) for (let z = -420; z <= 420; z += 40) {
    base.floor(x, z, 40, 40, -.046, 0xd4c2a8, 'yard')
  }
  for (const r of rivers) {
    const s = city.facing(r)
    s.floor(0, r.length / 2, 12, r.length + 2, -.039, 0x789459)
    s.floor(0, r.length / 2, 6, r.length + 1.5, -.036, 0x609499)
    for (const x of [-3.14, 3.14]) s.floor(x, r.length / 2, .37, r.length, -.033, 0xc1b99b)
  }
  city.blocks.push(...waterways)
  for (const edge of streetEdges) pavement(city, edge)
  for (const at of junctions) {
    const s = city.site(at.x, at.z)
    if (isRoundabout(at)) { circle(s); continue }
    const count = 14
    s.face(Array.from({ length: count }, (_, i) => {
      const angle = i * 2 * Math.PI / count
      return [8.18 * Math.sin(angle), -.006, 8.18 * Math.cos(angle)] as const
    }), 0x646570)
  }
  for (const frame of lamps) lamp(city.facing(frame))
  for (const line of tracks) viaduct(city, line)
  platforms(city)
  streetSigns(city)
}
