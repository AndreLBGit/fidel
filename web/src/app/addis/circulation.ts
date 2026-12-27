import { corridor, isRoundabout, offset, span, trafficRadius, vehicleOffset, type Bearing, type Junction, type Span } from './city-plan'
import { signals } from './signals'
import type { Point } from './stories'

function street(name: string, start = 0, end?: number) {
  const selection = corridor(name).slice(start, end)
  return [selection[0]!.a, ...selection.map(r => r.b)]
}

function circuit(...stretches: Junction[][]) {
  const path = [stretches[0]![0]!]
  for (const part of stretches) {
    if (path.at(-1) !== part[0]) throw new Error('Disconnected bus route at ' + part[0]!.roads[0]!.streetName)
    path.push(...part.slice(1))
  }
  if (path.pop() !== path[0]) throw new Error('Open bus loop')
  return path
}

export type Segment = Span & {
  end: number
  crossing?: Junction
  release: number
  steps: number
  signal?: typeof signals[number]
  setback: number
  singleOccupancy: boolean
  conflicts: Set<Segment>
}
function bend(start: Point, control: Point, end: Point, steps: number): Point[] {
  return Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps, u = 1 - t
    return {
      x: u * u * start.x + 2 * u * t * control.x + t * t * end.x,
      z: u * u * start.z + 2 * u * t * control.z + t * t * end.z,
    }
  })
}

function circulate(at: Junction, incoming: Bearing, outgoing: Bearing, start: Point, end: Point, control: Point) {
  const turn = Math.atan2(incoming.cos * outgoing.sin - incoming.sin * outgoing.cos,
    incoming.sin * outgoing.sin + incoming.cos * outgoing.cos)
  const lead = .56
  const sweep = turn + 2 * lead
  if (sweep <= .05) return bend(start, control, end, 14)
  const reach = (trafficRadius - vehicleOffset * Math.cos(lead)) / Math.sin(lead)
  const entry = { x: at.x, z: at.z, sin: incoming.sin, cos: incoming.cos }
  const exit = { x: at.x, z: at.z, sin: outgoing.sin, cos: outgoing.cos }
  const onRing = (angle: number) => offset(entry, -trafficRadius * Math.cos(angle), trafficRadius * Math.sin(angle))
  const points = bend(start, offset(entry, -vehicleOffset, -reach), onRing(-lead), 5)
  const n = Math.ceil(sweep / .16)
  for (let i = 1; i <= n; i++) points.push(onRing(sweep * i / n - lead))
  return points.concat(bend(points.at(-1)!, offset(exit, -vehicleOffset, reach), end, 5))
}

function lane(stops: Junction[], board: number) {
  const segments: Segment[] = []
  let length = 0
  const bends = stops.map((at, i) => {
    const approach = span(stops.at(i - 1)!, at), departure = span(at, stops[(i + 1) % stops.length]!)
    const trim = isRoundabout(at) ? 12.8 : Math.min(10.5, approach.length / 3, departure.length / 3)
    const start = offset(approach, -vehicleOffset, approach.length - trim)
    const end = offset(departure, -vehicleOffset, trim)
    const dot = approach.sin * departure.sin + approach.cos * departure.cos
    const control = {
      x: at.x - vehicleOffset * (approach.cos + departure.cos) / (1 + dot),
      z: at.z + vehicleOffset * (approach.sin + departure.sin) / (1 + dot),
    }
    const arc = isRoundabout(at) ? circulate(at, approach, departure, start, end, control) : bend(start, control, end, 8)
    return { at, start, end, arc, trim }
  })
  function add(a: Point, b: Point, crossing?: Junction) {
    const piece = span(a, b)
    length += piece.length
    segments.push({ ...piece, end: length, crossing, release: 0, steps: 0, setback: 0, singleOccupancy: false, conflicts: new Set() })
  }
  for (const [i, { at, start, arc, trim }] of bends.entries()) {
    add(bends.at(i - 1)!.end, start, at.roads.length > 2 ? at : undefined)
    const entry = segments.at(-1)!
    const light = signals.find(signal => signal.at === at && signal.sin * entry.sin + signal.cos * entry.cos < -.9999)
    if (light) {
      entry.signal = light
      entry.setback = Math.max(0, light.line + .55 - trim)
    }
    entry.steps = arc.length
    let prior = start
    for (const point of arc) {
      add(prior, point)
      prior = point
    }
    entry.release = length - entry.end
  }
  return { segments, length, board }
}

export type Lane = ReturnType<typeof lane>

const twoVehicleQueue = 20

function resolveTurns(lanes: Lane[]) {
  const turns = lanes.flatMap(({ segments }) => segments.flatMap((entry, i) => {
    if (!entry.crossing) return []
    const outlet = segments[(i + entry.steps + 1) % segments.length]!
    entry.singleOccupancy = outlet.length - outlet.setback < twoVehicleQueue
    return [{ entry, arc: [...segments.slice(i + 1, i + 1 + entry.steps), outlet] }]
  }))
  for (const { entry, arc } of turns) for (const other of turns) {
    if (entry === other.entry || entry.crossing !== other.entry.crossing) continue
    if (arc.some(a => other.arc.some(b => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < 5.5 ** 2)))
      entry.conflicts.add(other.entry)
  }
  return lanes
}

export function routes() {
  const bole = circuit(street('Cameroon Street').reverse(), street('Namibia Avenue').reverse(),
    street('Kazanchis').reverse(), street('Menelik II Avenue'), street('Africa Avenue', 0, 6))
  const center = circuit(street('Menelik II Avenue'), street('Ras Mekonnen Avenue', 4).reverse(),
    street('Churchill Avenue').reverse(), street('Adwa Street'), street('Niger Street'))
  const merkato = circuit(street('Dejazmach Mekonnen Demisew'), street('Ras Mekonnen Avenue', 1, 3),
    street('Tesema Aba Kemaw Street').reverse(), street('Fitawrari Habte Giorgis Street', 1, 2).reverse())
  const east = circuit(street('Haile Gebreselassie Avenue'), street('Ring Road', 0, 4),
    street('Cameroon Street', 0, 1).reverse(), street('Namibia Avenue').reverse())
  const north = circuit(street('King George VI Avenue', 0, 1), street('Sidist Kilo connector', 1),
    street('Queen Elizabeth Street', 0, 2).reverse())
  const south = circuit(street('Roosevelt Street', 0, 2), street('Alexander Pushkin Avenue'), street('Dejazmach Beyene Merid Street'),
    street('Debre Zeit Road', 0, 4).reverse(), street('Ras Mekonnen Avenue', 2, 5).reverse())
  const airport = circuit(street('Africa Avenue', 4, 6), street('Ring Road', 4, 6), street('Rwanda Street').reverse())
  const wollo = circuit(street('Africa Avenue', 0, 3), street('Ethio-Chinese Friendship Road').reverse(),
    street('Debre Zeit Road', 0, 4).reverse(), street('Ras Mekonnen Avenue', 5))
  const yeka = circuit(street('Queen Elizabeth Street'), street('Haile Gebreselassie Avenue').reverse(),
    street('Kazanchis').reverse(), street('Niger Street').reverse())
  const campus = circuit(street('King George VI Avenue', 0, 1), street('Sidist Kilo connector', 0, 1).reverse(),
    street('Dejazmach Belay Zeleke Street', 0, 1).reverse(), street('Adwa Street'))
  return resolveTurns([lane(bole, 2), lane(bole.reverse(), 2), lane(center, 0), lane(center.reverse(), 0),
    lane(merkato, 1), lane(merkato.reverse(), 1), lane(east, 2), lane(north, 0),
    lane(south, 1), lane(south.reverse(), 1), lane(airport, 2), lane(yeka, 0), lane(wollo, 2),
    lane(campus, 0), lane(campus.reverse(), 1)])
}

export function locate(lane: Lane, along: number, index: number) {
  const path = lane.segments
  if (along < path[index]!.end - path[index]!.length) index = 0
  while (index < path.length - 1 && path[index]!.end <= along) index++
  const segment = path[index]!
  const dist = along - segment.end + segment.length
  return { ...offset(segment, 0, dist), sin: segment.sin, cos: segment.cos, index }
}
