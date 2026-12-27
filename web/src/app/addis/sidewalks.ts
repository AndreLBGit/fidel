import { streets, type Spot } from './navigation'
import { residents, type Point, type Pose } from './stories'

export const walkerCount = 12
type Walker = Pose & { speed: number }
type Stretch = Point & {
  along: keyof Point
  across: keyof Point
  low: number
  high: number
  pace: number
  phase: number
  score: number
  crossing: number
}

function leaveRoom(path: Stretch, place: Point) {
  if (Math.abs(place[path.across] - path[path.across]) > 2) return
  const at = place[path.along]
  if (at < (path.low + path.high) / 2) path.low = Math.max(path.low, at + 2.4)
  else path.high = Math.min(path.high, at - 2.4)
}

function stretches() {
  const paths: Stretch[] = []
  const centers = [-232, -218]
  for (const block of streets.slice(0, -1)) {
    for (let offset = 20; offset <= 80; offset += 15) centers.push(block + offset)
  }
  centers.push(218, 232)
  for (const along of ['x', 'z'] as const) {
    const across = along === 'x' ? 'z' : 'x'
    for (const road of streets) for (const side of [-1, 1]) {
      for (const center of centers) {
        const seed = paths.length
        const path: Stretch = {
          x: 0, z: 0, along, across, low: center - 5, high: center + 5,
          pace: 1.1 + seed * 7 % 5 * .11, phase: seed * .618 % 1, score: 0, crossing: 0,
        }
        path[along] = center
        path[across] = road + side * (8.8 + seed * 3 % 7 * .07)
        // Keep the route unchanged when a resident moves to an outing.
        for (const person of residents) if (person.outing) {
          leaveRoom(path, person)
          leaveRoom(path, person.outing)
        }
        paths.push(path)
      }
    }
  }
  return paths
}

function walk(walker: Walker, path: Stretch, time: number, body: Point, previous: Point, places: Spot[]) {
  const { along, across, pace } = path
  for (const place of places) leaveRoom(path, place)
  const duration = (path.high - path.low) / pace
  const leg = duration + 1
  const clock = (time + path.phase * 2 * leg) % (2 * leg)
  const forward = clock < leg
  const elapsed = clock % leg
  const travel = Math.min(duration, elapsed) * pace
  const turn = Math.max(0, elapsed - duration)
  walker[along] = forward ? path.low + travel : path.high - travel
  walker.heading = (along === 'x' ? Math.PI / 2 : Math.PI) + Math.PI * (forward ? turn : 1 - turn)
  walker.speed = time > 0 && !turn ? pace : 0

  const lane = path[across]
  const gap = walker[along] - body[along]
  const lateral = Math.abs(lane - body[across])
  // When the rider cuts across the pavement, hold the same side until they pass.
  if (lateral >= 1.5 || Math.abs(gap) >= 1.5) path.crossing = 0
  else if (Math.abs(previous[across] - lane) >= 1.5) {
    path.crossing = Math.sign(gap) || Math.sign((path.low + path.high) / 2 - walker[along]) || 1
  }
  // Step aside before the rider reaches us, staying inside the clear 8–10 m strip.
  const approach = Math.max(0, Math.min(1, (4 - Math.abs(gap)) / 3))
  const road = Math.round(lane / 100) * 100
  const side = Math.sign(lane - road)
  const rider = side * (body[across] - road)
  const offset = side * (lane - road)
  const clear = rider > 8.8 ? Math.min(offset, rider - .95) : Math.max(offset, rider + .95)
  walker[across] = lane + side * (Math.max(8.05, Math.min(9.55, clear)) - offset) * approach
  if (path.crossing) {
    const passed = -gap * path.crossing
    const room = Math.min(.95, (1.5 - lateral) * 1.5)
    const shift = Math.max(0, Math.min(1, room * 2, 1.5 - passed, room + passed))
    walker[along] += path.crossing * shift
    walker[across] = lane + (walker[across] - lane) * Math.max(0, Math.min(1, passed * 2))
  }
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
    previous.x = body.x
    previous.z = body.z
    return visible
  }
}
