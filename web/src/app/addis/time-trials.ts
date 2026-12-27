import { bikeLane, cityLimit, corridor, offset } from './city-plan'
import type { Journey } from './journey'
import { angle, move, simulationStep, still, wrap, type Motion, type Spot } from './navigation'
import { distance, type Point, type Pose } from './stories'

export interface Course {
  id: string
  name: string
  route: string
  tip: string
  points: Point[]
  target: number
  reward: number
}

function lane(name: string, segment: number, at: number, reverse = false) {
  const road = corridor(name)[segment]!
  return offset(road, reverse ? bikeLane.offset : -bikeLane.offset, road.length * at)
}

export const courses: Course[] = [
  {
    id: 'cameroon', name: 'Cameroon dash', route: 'Bole · 3 gates', target: 10, reward: 8,
    tip: 'Ride straight past Edna Mall. Hold boost once the bike gets moving.',
    points: [.86, .66, .42, .16].map(f => lane('Cameroon Street', 0, f, true)),
  },
  {
    id: 'churchill', name: 'Down Churchill', route: 'Piassa to Legehar · 5 gates', target: 28, reward: 12,
    tip: 'Stay right on the long descent. The last gate is just short of the tracks.',
    points: [lane('Churchill Avenue', 1, .14), lane('Churchill Avenue', 1, .72), lane('Churchill Avenue', 2, .16),
      lane('Churchill Avenue', 2, .76), lane('Churchill Avenue', 3, .25), lane('Churchill Avenue', 3, .84)],
  },
  {
    id: 'airport', name: 'Last flight', route: 'Meskel to Bole · 7 gates', target: 55, reward: 16,
    tip: 'Follow Africa Avenue. Swing left after Wollo Sefer, then bank right for the terminal.',
    points: [lane('Africa Avenue', 0, .17), lane('Africa Avenue', 0, .75), lane('Africa Avenue', 1, .49),
      lane('Africa Avenue', 2, .42), lane('Africa Avenue', 3, .57), lane('Africa Avenue', 5, .53),
      lane('Africa Avenue', 6, .14), lane('Africa Avenue', 6, .69)],
  },
  {
    id: 'tram', name: 'Chase the tram', route: 'Megenagna to Mexico Square · 9 gates', target: 68, reward: 20,
    tip: 'Head west under the light rail. Follow the bend after Urael and keep an eye on the minibus lanes.',
    points: [...[3, 2, 1, 0].map(i => lane('Haile Gebreselassie Avenue', i, i === 3 ? .52 : .8, true)),
      lane('Haile Gebreselassie Avenue', 0, .22, true), lane('Jomo Kenyatta Avenue', 1, .73, true),
      lane('Jomo Kenyatta Avenue', 0, .38, true), lane('Ras Mekonnen Avenue', 5, .52, true),
      lane('Ras Mekonnen Avenue', 4, .25, true), lane('Ras Mekonnen Avenue', 3, .23, true)],
  },
  {
    id: 'market', name: 'Market circuit', route: 'Merkato loop · 10 gates', target: 76, reward: 24,
    tip: 'Ride south, turn east at the viaduct and cut back through the market streets. Ease off before each turn.',
    points: [lane('Dejazmach Mekonnen Demisew', 0, .12), lane('Dejazmach Mekonnen Demisew', 0, .68),
      lane('Dejazmach Mekonnen Demisew', 1, .7), lane('Ras Mekonnen Avenue', 1, .27),
      lane('Ras Mekonnen Avenue', 1, .76), lane('Ras Mekonnen Avenue', 2, .37),
      lane('Tesema Aba Kemaw Street', 3, .42, true), lane('Tesema Aba Kemaw Street', 2, .33, true),
      lane('Tesema Aba Kemaw Street', 1, .28, true), lane('Tesema Aba Kemaw Street', 0, .28, true),
      lane('Fitawrari Habte Giorgis Street', 1, .22, true)],
  },
]

export const duration = (ms: number) => {
  const hundredths = Math.floor(ms / 10)
  return Math.floor(hundredths / 6000) + ':' + (Math.floor(hundredths / 100) % 60).toString().padStart(2, '0') +
    '.' + (hundredths % 100).toString().padStart(2, '0')
}

export function rating(course: Course, ms: number) {
  return ms <= course.target * 1000 ? 'Gold' : ms <= course.target * 1300 ? 'Silver' : 'Bronze'
}

const gateRadius = 5.6
export type Pace = 'Solo' | 'Silver' | 'Gold' | 'Sprint'

export interface Ghost {
  pace: Exclude<Pace, 'Solo'>
  splits: number[]
  at: (ms: number) => Motion
}

function referenceLap(course: Course, start: Pose, pace: Ghost['pace']): Ghost | undefined {
  const bike = still(start)
  const frames = [{ ...bike }]
  const gates: number[] = []
  for (const point of course.points.slice(1)) {
    while (distance(bike, point) > gateRadius) {
      if (frames.length > course.target * 120) return
      const turn = wrap(angle(bike, point) - bike.heading)
      const steer = Math.max(-1, Math.min(1, turn * 2.5))
      move(bike, 'bike', [], Math.abs(turn) > .58 ? 0 : 1, steer, true, 1 / 60, [], cityLimit)
      frames.push({ ...bike })
    }
    gates.push(frames.length - 1)
  }
  const last = frames.length - 1
  const finish = pace === 'Sprint' ? Math.ceil(last * 1000 / 60) : course.target * (pace === 'Silver' ? 1300 : 1000)
  const splits = gates.map(f => Math.round(f / last * finish))
  function at(ms: number): Motion {
    const frame = Math.min(last, Math.max(0, ms / finish * last))
    const i = Math.floor(frame), t = frame - i
    const a = frames[i]!, b = frames[i + 1] ?? a
    return {
      x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t,
      heading: a.heading + wrap(b.heading - a.heading) * t,
      turn: i === last ? 0 : a.turn + (b.turn - a.turn) * t,
      speed: i === last ? 0 : (a.speed + (b.speed - a.speed) * t) * last * 1000 / (60 * finish),
    }
  }
  return { pace, splits, at }
}

export function gapAt(run: Trial, i: number) {
  if (!run.ghost || i < 0 || i >= run.splits.length) return
  const delta = run.splits[i]! - run.ghost.splits[i]!
  if (Math.abs(delta) < 10) return 'Level'
  return (Math.abs(delta) / 1000).toFixed(2) + (delta < 0 ? ' s ahead' : ' s behind')
}

export interface Trial {
  course: Course
  ghost?: Ghost
  start: Pose
  ride: Journey
  gate: Spot
  splits: number[]
  elapsed: number
  started: boolean
  finished: boolean
}

function gateAt(course: Course, i: number): Spot {
  const name = i === course.points.length - 1 ? 'Finish' : 'Gate ' + i
  return { ...course.points[i]!, id: 'time-gate', name, label: name, kind: 'gate', done: false }
}

export function startTrial(s: Journey, course: Course, pace: Pace = 'Solo'): Trial {
  const [a, b] = course.points
  const start = { ...a!, heading: Math.atan2(b!.x - a!.x, a!.z - b!.z) }
  const ride: Journey = { ...s, era: 'today', mode: 'bike', pose: start, follow: 'time-gate', owned: [] }
  const ghost = pace === 'Solo' ? undefined : referenceLap(course, start, pace)
  return { course, start, ride, ghost, gate: gateAt(course, 1), splits: [], elapsed: 0, started: false, finished: false }
}

export function advanceTrial(run: Trial, pose: Point, deltaSeconds: number) {
  if (run.finished) return
  if (!run.started && distance(run.start, pose) < .05) return
  run.started = true
  run.elapsed += simulationStep(deltaSeconds) * 1000
  if (run.ghost) run.gate.ghost = run.ghost.at(run.elapsed)
  if (distance(pose, run.gate) > gateRadius) return
  run.splits.push(Math.round(run.elapsed))
  if (run.splits.length === run.course.points.length - 1) {
    run.finished = true
    return 'finish'
  }
  run.gate = { ...gateAt(run.course, run.splits.length + 1), ghost: run.gate.ghost }
  return 'split'
}

export function recordTrial(s: Journey, run: Trial): Journey {
  if (!run.finished || run.elapsed <= 0 || s.era !== 'today') return s
  const { id, reward } = run.course
  const time = Math.max(1, Math.round(run.elapsed))
  const best = s.bestTimes?.[id]
  if (best && best <= time) return s
  const flag = 'trial-' + id
  const paid = s.done.includes(flag)
  return {
    ...s, bestTimes: { ...s.bestTimes, [id]: time },
    done: paid ? s.done : [...s.done, flag],
    xp: paid ? s.xp : s.xp + reward, earned: paid ? s.earned : s.earned + reward,
  }
}
