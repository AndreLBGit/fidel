import data from './addis-map.json' with { type: 'json' }
import type { Point } from './stories'

export const cityLimit = 396
export const bikeLane = { offset: 6.6, width: 2.4 } as const
export const vehicleOffset = 3.5
export const visitingRadius = 4.4
export const mapExtent = 408
export const mapData = data
export const localNames: Readonly<Record<string, string>> = data.amharic
export type Bearing = { sin: number; cos: number }
export type Frame = Point & Bearing
export type Span = Frame & { length: number }
export type Junction = Point & { roads: Road[] }
export type Road = Span & { corridorName: string; streetName: string; a: Junction; b: Junction }

export function bearing(yaw = 0): Bearing {
  return { sin: Math.sin(yaw), cos: Math.cos(yaw) }
}

export function offset(origin: Frame, x: number, z: number): Point {
  return { x: origin.x + x * origin.cos + z * origin.sin, z: origin.z + z * origin.cos - x * origin.sin }
}

export function local(origin: Frame, p: Point) {
  const x = p.x - origin.x, z = p.z - origin.z
  return { x: x * origin.cos - z * origin.sin, z: z * origin.cos + x * origin.sin }
}

export function span(a: Point, b: Point): Span {
  const x = b.x - a.x, z = b.z - a.z
  const length = Math.hypot(x, z)
  return { x: a.x, z: a.z, sin: x / length, cos: z / length, length }
}

const nodes = new Map<string, Junction>()
function junction(pair: number[]) {
  const key = pair.join(',')
  let node = nodes.get(key)
  if (!node) {
    node = { x: pair[0]!, z: pair[1]!, roads: [] }
    nodes.set(key, node)
  }
  return node
}

export const roads = data.roads.flatMap(({ name, line, sections }) => line.slice(1).map((coords, i): Road => {
  const a = junction(line[i]!), b = junction(coords)
  const road = { ...span(a, b), a, b, corridorName: name, streetName: sections?.[i] ?? name }
  a.roads.push(road)
  b.roads.push(road)
  return road
}))
export const corridor = (name: string) => roads.filter(r => r.corridorName === name)
export const junctions = [...nodes.values()]

function square(key: 'victory' | 'martyrs') {
  const [x, z] = data.sites[key]
  const center = junctions.find(j => Math.hypot(j.x - x!, j.z - z!) <= 2)!
  return { x: center.x, z: center.z, kind: key, center, w: 6, d: 6 }
}

export const roundabouts = [square('victory'), square('martyrs')]
export const isRoundabout = (junction: Junction) => roundabouts.some(r => r.center === junction)
export const islandRadius = 4.35
export const trafficRadius = 7.35
export const cycleRadius = 10.85

function approach(road: Road, at: Junction) {
  let reach = 0, traffic = 12
  for (const other of at.roads) {
    if (road === other) continue
    const dot = (road.sin * other.sin + road.cos * other.cos) *
      (road.a === at ? 1 : -1) * (other.a === at ? 1 : -1)
    const sine = Math.sqrt(Math.max(1e-9, 1 - dot ** 2))
    reach = Math.max(reach, 8.35 * (1 + dot) / sine)
    if (dot > 0) traffic = Math.max(traffic, 1 + (vehicleOffset * 2 + bikeLane.offset * dot) / sine)
  }
  if (isRoundabout(at)) return { traffic: 15.4, crossing: road.length >= 38, paint: 16.3 }
  const paint = at.roads.length > 2 ? Math.max(8.4, reach) + 3.6 : Math.max(1, reach)
  const crossing = at.roads.length > 2 && road.length - paint >= 22
  return { traffic, crossing, paint }
}

export const streetEdges = roads.map(road => ({
  road, start: approach(road, road.a), end: approach(road, road.b),
}))
export type StreetEdge = typeof streetEdges[number]

function lineSegments(line: number[][]) {
  const points = line.map(p => ({ x: p[0]!, z: p[1]! }))
  return points.slice(1).map((p, i) => span(points[i]!, p))
}
export const rivers = data.rivers.flatMap(r => lineSegments(r.line))
function trackSegments(line: number[][]) {
  const pieces = lineSegments(line)
  return pieces.map((edge, i) => {
    const cut = (other?: Span) => other ? (edge.sin * other.cos - edge.cos * other.sin) /
      (1 + edge.sin * other.sin + edge.cos * other.cos) : 0
    return { ...edge, near: cut(pieces[i - 1]), far: cut(pieces[i + 1]) }
  })
}
export type Track = ReturnType<typeof trackSegments>[number]
export function railPoint(edge: Track, lateral: number, along: number) {
  const t = Math.max(0, Math.min(1, along / edge.length))
  return offset(edge, lateral, t * edge.length + lateral * (edge.near + t * (edge.far - edge.near)))
}

export const mainLine = trackSegments(data.rail.eastWest)
export const tracks = [...mainLine, ...trackSegments(data.rail.north), ...trackSegments(data.rail.south)]
export const crossLine = trackSegments([
  ...data.rail.north,
  ...data.rail.eastWest.filter(([x]) => x! > data.rail.north.at(-1)![0]! && x! < data.rail.south[0]![0]!),
  ...data.rail.south,
])

export const halfRoad = 8

export function streetAt(p: Point, heading?: number) {
  const xDir = heading === undefined ? 0 : Math.sin(heading)
  const zDir = heading === undefined ? 0 : -Math.cos(heading)
  let road = roads[0]!, along = 0, across = 0, best = Infinity, squaredDistance = Infinity
  for (const edge of roads) {
    const x = p.x - edge.x, z = p.z - edge.z
    const lateral = x * edge.cos - z * edge.sin
    if (lateral * lateral > best) continue
    const projection = x * edge.sin + z * edge.cos
    const s = Math.max(0, Math.min(edge.length, projection))
    const squared = lateral * lateral + (projection - s) ** 2
    if (squared >= best) continue
    const transverse = xDir * edge.cos - zDir * edge.sin
    const score = squared + (halfRoad * transverse) ** 2
    if (score < best) {
      road = edge
      best = score
      squaredDistance = squared
      along = s
      across = lateral
    }
  }
  return { road, along, across, distance: Math.sqrt(squaredDistance) }
}

function street(name: string, segment = 0) {
  return corridor(name)[segment]!
}

function frontage(edge: Road, start: number, side: 'x' | 'z' = 'z'): Frame {
  const { sin, cos } = edge
  return { ...offset(edge, 0, start), ...side === 'z' ? { sin, cos } : { sin: -cos, cos: sin } }
}

export const corners = {
  edna: frontage(street('Cameroon Street'), 0),
  meskel: frontage(street('Africa Avenue'), 0),
  hall: frontage(street('Menelik II Avenue'), 72),
  piazza: frontage(street('Dejazmach Belay Zeleke Street'), 0),
  merkato: frontage(street('Dejazmach Mekonnen Demisew'), 0),
  museum: frontage(street('King George VI Avenue'), 0),
  station: frontage(street('Ras Mekonnen Avenue', 4), 0, 'x'),
  skylight: frontage(street('Africa Avenue', 6), 0, 'x'),
} satisfies Record<string, Frame>

export const meeting = {
  hana: offset(corners.edna, -9.1, 28),
  nahom: offset(corners.meskel, -9.2, 17),
  saba: offset(corners.hall, 9.1, 7),
  dawit: offset(corners.piazza, -9.1, 24),
  almaz: offset(corners.merkato, 9.1, 32),
  rahel: offset(corners.museum, 9.1, 57),
  eli: offset(corners.station, 5, 9.1),
  lily: offset(corners.skylight, 18, -9.1),
  coffee: offset(corners.skylight, 34, -9.1),
  ride: offset(corners.meskel, -9.2, 39),
  assembly: offset(corners.hall, 9.1, -15),
  adwa: offset(corners.piazza, 9.1, 19),
  aksum: offset(corners.museum, 9.1, 73),
  gondar: offset(corners.station, 22, 9.1),
}

export const departure = {
  ...offset(corners.edna, -bikeLane.offset, 15),
  heading: Math.atan2(corners.edna.sin, -corners.edna.cos),
}

export const districts = [
  { x: -275, z: -163, place: 'Merkato', am: 'መርካቶ' },
  { x: -126, z: -208, place: 'Arada', am: 'አራዳ' },
  { x: -19, z: -179, place: 'Arat Kilo', am: 'አራት ኪሎ' },
  { x: -38, z: -288, place: 'Sidist Kilo', am: 'ስድስት ኪሎ' },
  { x: -155, z: -355, place: 'Gullele', am: 'ጉለሌ' },
  { x: -125, z: -51, place: 'Churchill Avenue', am: 'ቸርችል ጎዳና' },
  { x: -163, z: 42, place: 'Mexico Square', am: 'ሜክሲኮ አደባባይ' },
  { x: -292, z: 40, place: 'Lideta', am: 'ልደታ' },
  { x: -224, z: 174, place: 'African Union', am: 'የአፍሪካ ህብረት' },
  { x: -232, z: 283, place: 'Sar Bet', am: 'ሳር ቤት' },
  { x: -12, z: -59, place: 'Menelik II Avenue', am: 'ዳግማዊ ምኒልክ ጎዳና' },
  { x: -37, z: 48, place: 'Meskel Square', am: 'መስቀል አደባባይ' },
  { x: -55, z: -92, place: 'Friendship Square', am: 'ወዳጅነት አደባባይ' },
  { x: 43, z: -275, place: 'Jan Meda', am: 'ጃን ሜዳ' },
  { x: -70, z: 28, place: 'Stadium', am: 'ስታዲየም' },
  { x: 41, z: -14, place: 'Kazanchis', am: 'ካዛንቺስ' },
  { x: 98, z: 37, place: 'Urael', am: 'ኡራኤል' },
  { x: 215, z: 6, place: 'Hayahulet', am: 'ሃያ ሁለት' },
  { x: 377, z: -46, place: 'Megenagna', am: 'መገናኛ' },
  { x: 136, z: -199, place: 'Kebena', am: 'ቀበና' },
  { x: 284, z: -240, place: 'Yeka', am: 'የካ' },
  { x: 50, z: 147, place: 'Africa Avenue', am: 'አፍሪካ ጎዳና' },
  { x: -77, z: 159, place: 'Kirkos', am: 'ቂርቆስ' },
  { x: 95, z: 212, place: 'Wollo Sefer', am: 'ወሎ ሰፈር' },
  { x: 225, z: 179, place: 'Bole', am: 'ቦሌ' },
  { x: 305, z: 327, place: 'Bole Airport', am: 'ቦሌ አየር ማረፊያ' },
  { x: -64, z: 316, place: 'Gotera', am: 'ጎተራ' },
]
