import { corridor, offset, type Road } from './city-plan'
import { angle, type Motion } from './navigation'
import type { Journey } from './journey'
import type { Point } from './stories'

export type Speed = 0 | 1 | 2
export type Loop = 'hill' | 'churchill' | 'bole'
export type Play = 'live' | 'steps'
export type Book = Partial<Record<Loop, Partial<Record<Play, number>>>>
export const pace = [1.65, 3.35, 5.25] as const
export const paceNames = ['Walk', 'Run', 'Sprint'] as const
export const runReward = 16
const course = (id: Loop, area: string, street: string, start: number, finish: number, calls: Speed[]) => {
  const path = corridor(street)
  const length = finish - start
  const seconds = length / calls.reduce<number>((sum, i) => sum + pace[i], 0)
  function locate(metres: number) {
    let position = start + metres
    let piece: Road = path[0]!
    for (const road of path) {
      piece = road
      if (position <= road.length) break
      position -= road.length
    }
    return offset(piece, 0, position)
  }
  function runner(metres: number, side: number, speed: number): Motion {
    const center = locate(metres)
    const heading = angle(locate(metres - 3), locate(metres + 3))
    return { x: center.x + Math.cos(heading) * side, z: center.z + Math.sin(heading) * side, heading, speed, turn: 0 }
  }
  const dots: Point[] = [locate(0)]
  let along = 0
  for (const call of calls) {
    along += pace[call] * seconds
    dots.push(locate(along))
  }
  const required = Math.ceil(calls.length * .7)
  return { id, area, calls, seconds, length, dots, runner, required }
}

export const circuits = [
  course('hill', 'Arat Kilo to Sidist Kilo', 'King George VI Avenue', 12, 98, [0, 1, 2, 1, 0]),
  course('churchill', 'Piassa toward Legehar', 'Churchill Avenue', 38, 208, [1, 2, 0, 1, 2, 1, 0]),
  course('bole', 'Meskel toward Wollo Sefer', 'Africa Avenue', 12, 198, [0, 2, 1, 0, 1, 2, 0, 2, 1]),
]
export type Circuit = typeof circuits[number]

export type ClubFrame = {
  time: number; player: Motion; runners: Motion[]; finish: Motion; start: Motion
}

export function groupRun(route: Circuit, play: Play) {
  return {
    route, play, pick: undefined as Speed | undefined, time: 0, covered: 0, player: 0, velocity: 0, matched: 0,
    elapsed: 0, results: [] as boolean[],
  }
}
export type Run = ReturnType<typeof groupRun>

export function advance(run: Run, dt: number) {
  const { play, route, results, pick } = run
  if (results.length >= route.calls.length || pick === undefined) return
  let left = play === 'steps' ? route.seconds : Math.max(0, dt)
  while (left > 1e-8 && results.length < route.calls.length) {
    const length = Math.min(left, route.seconds - run.elapsed)
    const target = route.calls[results.length]!
    run.covered += pace[target] * length
    run.matched += pick === target ? length : 0
    run.elapsed += length
    run.time += length
    if (play === 'steps') run.player = run.covered
    else {
      const lead = run.covered - run.player
      const aim = pace[pick] + Math.max(-1.4, Math.min(1.6, lead * .65))
      run.velocity += Math.max(-5 * length, Math.min(4 * length, aim - run.velocity))
      run.player = Math.max(run.covered - 5, Math.min(run.covered + 5, run.player + run.velocity * length))
    }
    left -= length
    if (run.elapsed + 1e-8 >= route.seconds) {
      results.push(run.matched >= route.seconds * .6)
      run.elapsed = run.matched = 0
      if (play === 'steps') { run.pick = undefined; break }
    }
  }
}

const formation = [[-1.3, 4], [1.2, 5], [2.85, 2.4], [-2.8, 1.8], [1.4, -.65], [-1.45, -.9]] as const

export function groupFrame(run: Run): ClubFrame {
  const { time, route, results, covered, pick } = run
  const call = route.calls[results.length]
  const moving = call !== undefined && pick !== undefined && run.play === 'live'
  const runners = formation.map(([x, z], i) => route.runner(covered + z + .18 * Math.sin(i + time * 1.6), x, moving ? pace[call] : 0))
  return { time, player: route.runner(run.player, 0, moving ? run.velocity : 0), runners,
    finish: route.runner(route.length, 0, 0), start: route.runner(0, 0, 0) }
}

export function bestClub(s: Journey, route: Circuit) {
  const best = s.club?.[route.id]
  return Math.max(best?.live ?? 0, best?.steps ?? 0)
}
export const clubWins = (s: Journey) => circuits.filter(c => bestClub(s, c) >= c.required).length
export const matched = (run: Run) => run.results.filter(Boolean).length

export function saveRun(s: Journey, run: Run): Journey {
  const { route, play, results } = run
  const n = matched(run)
  if (s.era !== 'today' || results.length !== route.calls.length || n <= (s.club?.[route.id]?.[play] ?? 0)) return s
  const prize = n >= route.required && bestClub(s, route) < route.required ? runReward : 0
  const club = { ...s.club, [route.id]: { ...s.club?.[route.id], [play]: n } }
  return { ...s, club, xp: s.xp + prize, earned: s.earned + prize }
}

export function validBook(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  return Object.entries(value).every(([id, scores]) => {
    const route = circuits.find(r => r.id === id)
    return !!route && scores && typeof scores === 'object' && !Array.isArray(scores) &&
      Object.entries(scores).every(([play, n]) => (play === 'steps' || play === 'live') &&
        typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= route.calls.length)
  })
}
