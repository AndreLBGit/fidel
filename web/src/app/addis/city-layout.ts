import { bearing, cityLimit, corners, mapData, offset, rivers, roads, roundabouts, streetAt, tracks, type Frame, type Span } from './city-plan'
import { extent, overlaps, type Block } from './footprints'
import type { Point } from './stories'

type Facade = 'shop' | 'house' | 'tower' | 'market' | 'cafe' | 'hall' | 'radio' | 'records' | 'museum' | 'square' | 'station' | 'hotel'
export type Lot = Block & Frame & { kind: Facade; seed: number }
type Planting = Frame & { kind: 'green' | 'palm' | 'jacaranda'; detail: boolean }

export function home(lot: Lot) {
  const { seed, x, z } = lot
  const older = z < -108 || x < -182
  const floors = 1 + seed % (older ? 3 : 5)
  const pitched = floors <= 2 || (older && seed % 2 === 1)
  const roof = [0xb36551, 0x89a1ab, 0x718f86, 0xc88b65, 0x978379, 0x9a4d40][(seed >>> 6) % 6]!
  return { floors, pitched, roof, tank: !pitched && seed % 3 === 1 }
}

function plot(frame: Frame, x: number, z: number, w: number, d: number, kind: Facade, seed: number): Lot {
  const { sin, cos } = frame
  return { ...offset(frame, x, z), sin, cos, axis: { sin, cos }, w, d, kind, seed }
}

export const mall = plot(corners.edna, -30, 26, 32, 40, 'radio', 1)
export const ednaMain = { x: 0, z: 0, w: 28, d: 22 }
export const ednaCafe = { x: 2.45, z: 18.96, w: 24.3, d: 7.4 }
export const market = plot(corners.merkato, 30, 33, 35, 35, 'market', 7)
export const awnings = [0xd5592e, 0x3a8993, 0xf2a226, 0x874475, 0x399560]
export const stalls = Array.from({ length: 20 }, (_, index) => {
  const col = Math.floor(index / 4), row = index % 4
  const x = col * 7 - 14, z = row * 8.75 - 13.12, sign = row % 2 ? -1 : 1
  return {
    col, row, x, z, sign, w: 5.15, d: 2.22, color: awnings[(col * 3 + row) % awnings.length]!,
    approach: offset(market, x, z + sign * 2.7),
    seller: {
      ...offset(market, x - .65 * sign, z - 1.19 * sign),
      speed: 0, heading: Math.atan2(market.sin * sign, -market.cos * sign),
    },
  }
})

export const marketAisles = [-18.5, ...stalls.filter(s => s.row === 0 && s.col < 4).map(s => s.x + 3.5), 18.5]

export const marketPosts = [-1, 1].flatMap(side => [
  { x: side * 5.7, z: 16.64, w: .59, d: .59, height: 5.28 },
  ...[-8.75, 8.75].map(z => ({ x: side * 16.95, z, w: .15, d: .15, height: 5 })),
])

export function landmarkBlocks(lot: Lot): Block[] {
  const parts = lot === mall ? [ednaMain, ednaCafe] : lot === market ? [...stalls, ...marketPosts] : undefined
  if (!parts) return lot.kind === 'square' ? [] : [lot]
  return parts.map(({ x, z, w, d }) => ({ ...offset(lot, x, z), axis: lot.axis, w, d }))
}

export const nationalMuseum = plot(corners.museum, 29, 65, 33, 30, 'museum', 3)
export const landmarks = [
  mall,
  plot(corners.hall, 30, -3, 34, 29, 'hall', 2),
  nationalMuseum,
  plot(corners.station, -7, 29, 34, 20, 'station', 4),
  plot(corners.piazza, 31, 34, 35, 34, 'records', 5),
  plot(corners.skylight, 30, 31, 33, 32, 'hotel', 6),
  market,
  plot({ x: -26, z: 51, ...bearing() }, -15, 15, 30, 30, 'square', 8),
  plot(corners.skylight, 33, -15, 9, 6, 'cafe', 9),
]

function strip(edge: Span, width: number): Block {
  return { ...offset(edge, 0, edge.length / 2), w: width, d: edge.length, axis: { sin: edge.sin, cos: edge.cos } }
}

export const waterways: Block[] = []
for (const r of rivers) {
  const n = Math.ceil(r.length / 3)
  for (let i = 0; i < n; i++) {
    const mid = offset(r, 0, (i + .5) * r.length / n)
    if (Math.max(Math.abs(mid.x), Math.abs(mid.z)) > cityLimit || streetAt(mid).distance < 16) continue
    waterways.push({ ...mid, axis: { sin: r.sin, cos: r.cos }, w: 5, d: r.length / n + .6 })
  }
}

export const parks = mapData.greenSpaces.map(({ ring, ...place }) => {
  const points = ring.map(([x, z]) => ({ x: x!, z: z! }))
  const xs = points.map(p => p.x), zs = points.map(p => p.z)
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs)
  return { ...place, points, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 }
})

export function inPark(p: Point, area: typeof parks[number]) {
  if (Math.abs(p.x - area.x) > area.w / 2 || Math.abs(p.z - area.z) > area.d / 2) return false
  let inside = false, a = area.points.at(-1)!
  for (const b of area.points) {
    if ((a.z > p.z) !== (b.z > p.z) && p.x < a.x + (b.x - a.x) * (p.z - a.z) / (b.z - a.z)) inside = !inside
    a = b
  }
  return inside
}

export const lake = { x: -55, z: -92, w: 18, d: 12 }
export const palace = { x: -67, z: -319, w: 22, d: 13 }
export const pitch = { x: 313, z: 132, w: 30, d: 18, ...bearing(-.49) }

export const towers = [
  { x: -98, z: -5, w: 15, d: 20, kind: 'bank' },
  { x: -209, z: 140, w: 30, d: 37, kind: 'union' },
  { x: -45, z: -63, w: 26, d: 25, kind: 'science' },
  { x: 15, z: -159, w: 24, d: 12, kind: 'trinity' },
  { x: 319, z: 366, w: 87, d: 20, kind: 'airport' },
  { x: -96, z: 14, w: 24, d: 10, kind: 'stadium' },
] as const

export const heritage = [
  { ...offset(corners.edna, 24, 62.4), w: 19, d: 20, axis: corners.edna, kind: 'medhane' },
  { x: -255, z: -143, w: 21, d: 19, kind: 'anwar' },
  { x: -167, z: -218, w: 22, d: 22, kind: 'stGeorge' },
  ...roundabouts.map(({ x, z, w, d, kind }) => ({ x, z, w, d, kind })),
  { x: -106, z: 48, w: 5, d: 6, kind: 'lion' },
  { x: -109, z: -152, w: 18, d: 24, kind: 'taitu' },
  { x: 4, z: 114, w: 18, d: 18, kind: 'dembel' },
] as const

function layout() {
  let seed = 1963
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const reserved: Block[] = [
    ...landmarks, ...towers, ...heritage, lake, palace, ...roads.map(r => strip(r, 24)),
    ...rivers.map(r => strip(r, 13)), ...tracks.map(r => strip(r, 9)),
    { x: 320, z: 347, w: 118, d: 79 },
  ]
  const buildings: Lot[] = []
  const trees: Planting[] = []
  const lamps: Frame[] = []
  const free = (b: Block, gap: number) => {
    const { w, d } = extent(b)
    return Math.abs(b.x) + w / 2 < cityLimit && Math.abs(b.z) + d / 2 < cityLimit &&
      !reserved.some(other => overlaps(b, other, gap)) &&
      !parks.some(park => inPark(b, park) || (overlaps(b, park) && park.points.some(p =>
        Math.abs(b.x - p.x) < w / 2 && Math.abs(b.z - p.z) < d / 2)))
  }

  for (const road of roads) {
    const n = Math.floor((road.length - 23) / 15)
    const interval = (road.length - 23) / Math.max(n, 1)
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      const s = 11.5 + (i + .5) * interval
      const d = 10.5 + random() * 5
      const w = Math.min(interval - 1.65, 18.3)
      const point = offset(road, side * (14.5 + d / 2), s)
      const near = landmarks.some(l => (l.x - point.x) ** 2 + (l.z - point.z) ** 2 < 78 ** 2)
      const modern = road.corridorName === 'Africa Avenue' || road.streetName === 'Cameroon Street' ||
        point.x > 150 || (point.x > -176 && point.z > -97 && point.z < 80)
      const style = near || random() < .36 ? 'shop' : modern && random() < .52 ? 'tower' : 'house'
      const facing = { ...point, sin: -side * road.cos, cos: side * road.sin }
      const lot = plot(facing, 0, 0, w, d, style, seed)
      if (!free(lot, .82)) continue
      reserved.push(lot)
      buildings.push(lot)
    }
  }
  for (let x = -380; x < 390; x += 20) for (let z = -380; z < 390; z += 21) {
    const p = { x: x + random() * 6, z: z + random() * 6 }
    const { road, distance } = streetAt(p)
    const w = 9 + random() * 6, d = 8 + random() * 5
    if (distance < 23 || random() > (distance < 90 ? .9 : .64)) continue
    const lot = plot({ ...road, ...p }, 0, 0, w, d, 'house', seed)
    if (!free(lot, 1.1)) continue
    reserved.push(lot)
    buildings.push(lot)
  }

  const furnishings: Block[] = [...landmarks, ...towers, ...heritage,
    { ...offset(corners.merkato, 19.5, 10), w: 2, d: 14 },
    { ...offset(corners.skylight, 30, 12), w: 2, d: 4 },
  ]
  for (const road of roads) {
    const count = Math.max(0, Math.floor((road.length - 22) / 13))
    for (const side of [1, -1]) for (let i = 0; i < count; i++) {
      const s = 11 + (i + .5) * (road.length - 22) / count
      const point = offset(road, side * 11.46, s)
      const space = { ...point, w: 2, d: 2 }
      if (streetAt(point).distance < 11.3 || furnishings.some(b => overlaps(b, space, 1.4))) continue
      const near = landmarks.some(l => (l.x - point.x) ** 2 + (l.z - point.z) ** 2 < 76 ** 2)
      const frame = { ...point, sin: road.sin * side, cos: road.cos * side }
      if (i % 3 === 0) lamps.push(frame)
      else {
        const color = random()
        const kind = color > .73 ? 'jacaranda' : color > .4 && point.z > 52 ? 'palm' : 'green'
        trees.push({ ...frame, kind, detail: near && (color < .35 || road.streetName === 'Cameroon Street' || road.corridorName === 'Africa Avenue') })
      }
      furnishings.push(space)
    }
  }
  return { buildings, trees, lamps }
}

export const { buildings, trees, lamps } = layout()

function woodland() {
  const groves: (Point & { h: number; size: number; hue: number })[] = []
  const avoid: Block[] = [lake, palace, ...buildings, ...heritage, ...landmarks, ...towers,
    ...waterways, ...tracks.map(t => strip(t, 10))]
  for (const park of parks) {
    if (park.kind === 'field') continue
    let seed = park.way
    const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
    const grove = park.kind === 'grove'
    const step = grove ? 9.4 : 11
    for (let dx = -park.w / 2; dx < park.w / 2; dx += step) for (let dz = -park.d / 2; dz < park.d / 2; dz += step) {
      const x = park.x + dx + step * (.14 + .72 * random())
      const z = park.z + dz + step * (.14 + .72 * random())
      const p = { x, z, w: 1, d: 1 }
      if (Math.max(Math.abs(x), Math.abs(z)) > cityLimit - 2 || !inPark(p, park) ||
        streetAt(p).distance < 14 || avoid.some(b => overlaps(b, p, 2))) continue
      groves.push({ x, z, h: (grove ? 8 : 4.7) + random() * 6, size: 2.4 + random() * 1.5, hue: Math.floor(random() * 4) })
      avoid.push(p)
    }
  }
  return groves
}

export const groves = woodland()
