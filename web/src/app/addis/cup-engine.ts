import type { Journey } from './journey'

const gravity = 9.81

export const clubs = ['bole', 'legehar', 'merkato'] as const
export type Club = typeof clubs[number]
export const targets = ['High left', 'High centre', 'High right', 'Low left', 'Low centre', 'Low right'] as const
export type Corner = 0 | 1 | 2 | 3 | 4 | 5
export const corners: Corner[] = [0, 1, 2, 3, 4, 5]
export const styles = ['Place', 'Drive', 'Chip'] as const
export type Style = typeof styles[number]
export type Pick = { target: Corner; style: Style }
export type Verdict = 'goal' | 'save' | 'post' | 'bar' | 'wide' | 'over'
export interface Sheet { seed: number; picks: Pick[] }
export interface Sunday { wins: Club[]; sheets: Partial<Record<Club, Sheet>> }
export interface Vec { x: number; y: number; z: number }
export interface Shot {
  aim: Corner
  style: Style
  dive: Corner
  player: boolean
  lean: number
  rush: boolean
  duration: number
  bend: number
  x: number
  y: number
  verdict: Verdict
}
export type Result = 'win' | 'lose' | 'draw'
export const goal = { width: 7.32, height: 2.44, spot: 11, radius: .11 }
export const cupPrize = 14

const club = (key: string): key is Club => key === 'bole' || key === 'legehar' || key === 'merkato'
const side = (target: Corner) => target % 3 - 1
const rank = (id: Club) => clubs.indexOf(id)
const zone = (lane: number, high: boolean) => corners[lane + 1 + (high ? 0 : 3)]!

export function sunday(s: Journey): Sunday {
  return s.sunday ?? { wins: [], sheets: {} }
}

function random(seed: number) {
  let n = seed
  return () => {
    n = Math.imul(1664525, n) + 1013904223 >>> 0
    return n / 4294967296
  }
}

export function scout(id: Club, sheet: Sheet) {
  const index = sheet.picks.length
  const rng = random(sheet.seed ^ Math.imul(0x9e3779b9, index + 7))
  const level = rank(id)
  const player = index % 2 === 0
  const lane = Math.floor(rng() * 3) - 1
  const high = rng() < .48
  const lean = rng() < .5 ? -1 : 1
  const last = sheet.picks[index - 2]
  if (player) {
    const read = last && rng() < [.08, .37, .68][level]!
    const dive = read ? last.target : zone(rng() < .44 ? lean : lane, high)
    const feint = rng() < [.05, .26, .44][level]!
    const hint = feint ? lean : side(dive)
    const rush = rng() < .4
    const clue = (hint === 0 ? 'Keeper central' : 'Leaning ' + (hint < 0 ? 'left' : 'right')) +
      (rush ? ' · Weight forward' : ' · Heels down')
    return { player: true as const, dive, lean: hint, rush, clue, rng }
  }
  const target = zone(lane, high)
  const disguise = rng() < [.02, .13, .27][level]!
  const hint = disguise ? (lane ? -lane : lean) : lane
  const lift = rng() < [.94, .78, .63][level]! ? high : !high
  const clue = 'Plant foot points ' + (hint < 0 ? 'left' : hint > 0 ? 'right' : 'straight') +
    (lift ? ' · Leaning back' : ' · Head down')
  const style: Style = rng() < .11 + .08 * level ? 'Drive' : high && rng() < .35 ? 'Chip' : 'Place'
  return { player: false as const, target, style, clue, lean: hint, rng }
}

export function flight(shot: Shot, seconds: number): Vec {
  const f = seconds / shot.duration
  return {
    x: shot.x * f + 4 * shot.bend * f * (1 - f),
    y: goal.radius + (shot.y - goal.radius) * f + gravity / 2 * seconds * (shot.duration - seconds),
    z: goal.spot * (1 - f),
  }
}

export function reach(dive: Corner, duration: number, lean: number) {
  const dir = side(dive)
  const shift = Math.max(0, Math.min(1, (duration - .30) / .24))
  return {
    x: dir * (2.24 + .41 * shift) + lean * .19,
    y: dive < 3 ? 1.76 + .11 * shift : .48,
  }
}

export const intercept = (shot: Shot) => shot.duration * (1 - (shot.rush ? 1.85 : .3) / goal.spot)

function judge(shot: Shot): Verdict {
  const { x, y, dive, lean, duration } = shot
  const { radius, width, height } = goal
  const glove = reach(dive, duration, lean)
  const ball = flight(shot, intercept(shot))
  const overHands = shot.rush && ball.y > 2.32
  const dx = ball.x - glove.x, dy = ball.y - glove.y
  if (!overHands && ((dx / 1.08) ** 2 + (dy / .87) ** 2 <= 1 || (!side(dive) && Math.abs(ball.x) < .39 && ball.y < 1.55))) return 'save'
  if (Math.abs(x) > width / 2 + radius + .12) return 'wide'
  if (y > height + radius + .12) return 'over'
  if (Math.abs(x) >= width / 2 - radius) return 'post'
  if (y >= height - radius) return 'bar'
  return 'goal'
}

export function kick(id: Club, sheet: Sheet, pick: Pick): Shot {
  const rival = scout(id, sheet)
  const { player, rng } = rival
  const aim = rival.player ? pick.target : rival.target
  const style = rival.player ? pick.style : rival.style
  const rush = rival.player && rival.rush
  const level = rank(id)
  const react = style === 'Drive' ? 0 : style === 'Chip' ? .71 + level * .1 : [.17, .36, .57][level]!
  const dive = rival.player ? rng() < react ? aim : rival.dive : pick.target
  const dir = side(aim)
  const fast = style === 'Drive', loft = style === 'Chip'
  const spread = (n: number) => fast ? n * (.69 + .46 * (2 * n) ** 8) : n * .25
  const x = dir * (fast ? 2.98 : loft ? 2.05 : 2.57) + spread(rng() - .5) * 1.94
  const y = Math.max(.16, (aim < 3 ? fast ? 1.93 : loft ? 2.07 : 1.72 : .49) + spread(rng() - .5) * 1.46)
  const duration = (fast ? .42 : loft ? .98 : .585) + (rng() - .5) * .056
  const shot: Shot = {
    aim, style, dive, player, rush, lean: player ? rival.lean : 0, duration, x, y,
    bend: dir * (loft ? .26 : fast ? -.06 : -.32), verdict: 'goal',
  }
  shot.verdict = judge(shot)
  return shot
}

export function ballAt(shot: Shot, seconds: number): Vec {
  if (seconds < 0) return { x: 0, y: goal.radius, z: goal.spot }
  const impact = shot.verdict === 'save' ? intercept(shot) : shot.duration
  if (seconds <= impact) return flight(shot, seconds)
  const hit = flight(shot, impact)
  const t = seconds - impact
  const dir = Math.sign(hit.x)
  if (shot.verdict === 'wide' || shot.verdict === 'over') {
    const point = flight(shot, seconds)
    point.y = Math.max(goal.radius, point.y)
    return point
  }
  const net = shot.verdict === 'goal'
  const rebound = shot.verdict === 'bar' ? -3.8 : shot.verdict === 'post' ? 1.4 : 2.25
  let velocity = net ? -.9 : rebound
  let elapsed = t, up = hit.y - goal.radius
  for (let i = 0; i < 4; i++) {
    const ground = (velocity + Math.sqrt(velocity * velocity + 2 * gravity * up)) / gravity
    if (elapsed <= ground) break
    elapsed -= ground
    velocity = (gravity * ground - velocity) * (net ? .21 : .56)
    up = 0
  }
  const height = goal.radius + Math.max(0, up + velocity * elapsed - gravity / 2 * elapsed * elapsed)
  return {
    x: hit.x + (net ? .08 * dir : shot.verdict === 'post' ? -4.1 * dir : (dir || 1) * 2.5) * t,
    y: height,
    z: net ? -1.27 * (1 - Math.exp(-12 * t)) : hit.z + t * (shot.verdict === 'save' ? 5.4 : 9),
  }
}

export function fixture(id: Club, sheet: Sheet) {
  let home = 0, away = 0, result: Result | undefined
  const shots: Shot[] = []
  for (const pick of sheet.picks) {
    if (result) break
    const shot = kick(id, { seed: sheet.seed, picks: sheet.picks.slice(0, shots.length) }, pick)
    shots.push(shot)
    if (shot.verdict === 'goal') {
      if (shot.player) home++
      else away++
    }
    const n = shots.length
    const left = Math.max(0, 3 - Math.ceil(n / 2)), right = Math.max(0, 3 - Math.floor(n / 2))
    const decided = n < 6 ? home > away + right || away > home + left : n % 2 === 0 && home !== away
    if (decided || n === 10) result = home > away ? 'win' : home < away ? 'lose' : 'draw'
  }
  return { home, away, shots, result }
}

export function validSunday(value: unknown): value is Sunday {
  if (!value || typeof value !== 'object' || !('wins' in value) || !('sheets' in value)) return false
  const { wins, sheets } = value
  if (!Array.isArray(wins) || wins.length > 3 || !wins.every(id => typeof id === 'string' && club(id)) ||
    new Set(wins).size !== wins.length || !sheets || typeof sheets !== 'object' || Object.getPrototypeOf(sheets) !== Object.prototype) return false
  return Object.entries(sheets).every(([id, log]) => {
    if (!club(id) || !log || !Number.isInteger(log.seed) || log.seed < 0 || log.seed > 0xffffffff ||
      !Array.isArray(log.picks) || log.picks.length > 10 ||
      !log.picks.every((p: Pick) => p && corners.includes(p.target) && styles.includes(p.style))) return false
    const game = fixture(id, log)
    return game.shots.length === log.picks.length && (game.result !== 'win' || wins.includes(id))
  })
}

export function kickoff(s: Journey, id: Club, seed: number): Journey {
  const log = sunday(s)
  return { ...s, sunday: { ...log, sheets: { ...log.sheets, [id]: { seed: seed >>> 0, picks: [] } } } }
}

export function playKick(s: Journey, id: Club, pick: Pick): Journey {
  const log = sunday(s)
  const before = log.sheets[id]
  if (!before || fixture(id, before).result || !corners.includes(pick.target) || !styles.includes(pick.style)) return s
  const sheet = { ...before, picks: [...before.picks, pick] }
  const first = fixture(id, sheet).result === 'win' && !log.wins.includes(id)
  const credit = first ? cupPrize : 0
  return {
    ...s, xp: s.xp + credit, earned: s.earned + credit,
    sunday: { sheets: { ...log.sheets, [id]: sheet }, wins: first ? [...log.wins, id] : log.wins },
  }
}
