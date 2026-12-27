import { expect, it } from 'vitest'
import { begin } from '../../src/app/addis/journey'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { hiwot } from '../../src/app/addis/cup-story'
import { keeper, project, projection, striker } from '../../src/app/addis/cup-player'
import {
  ballAt, clubs, corners, cupPrize, fixture, flight, goal, intercept, kick, kickoff, playKick, scout, styles,
  sunday, validSunday, type Pick, type Sheet, type Verdict,
} from '../../src/app/addis/cup-engine'

it('aligns the six phone targets with the posts and keeps the taking foot beside the spot', () => {
  const [left, top] = project({ x: -goal.width / 2, y: goal.height, z: 0 })
  expect(left / projection.w).toBeCloseTo(.155, 2)
  expect(top / projection.h).toBeCloseTo(.105, 2)
  const boot = striker(0).feet[1]!
  expect(Math.hypot(boot.x, boot.y - goal.radius, boot.z - goal.spot)).toBeLessThan(.14)
})

it('makes every save with a glove, follows a physical arc and can hit either part of the frame', () => {
  const results = new Set<Verdict>()
  let saves = 0
  for (const id of clubs) for (let seed = 1; seed <= 500; seed++) for (const target of corners) for (const style of styles) {
    const shot = kick(id, { seed, picks: [] }, { target, style })
    results.add(shot.verdict)
    const t = shot.duration, end = flight(shot, t)
    if (end.z !== 0 || Math.abs(end.y - shot.y) > 1e-9 || end.x !== shot.x) throw Error('Missed goal plane')
    if (flight(shot, t / 2).y <= (goal.radius + end.y) / 2) throw Error('Ball did not arc')
    if (ballAt(shot, t + .48).y < goal.radius) throw Error('Ball under turf')
    if (shot.verdict !== 'save') continue
    const at = intercept(shot), b = ballAt(shot, at)
    const hands = keeper(shot, shot.lean, at).hands
    if (!hands.some(p => Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z) < goal.radius)) throw Error('Save without contact')
    saves++
  }
  expect(saves).toBeGreaterThan(4000)
  expect([...results].sort()).toEqual(['bar', 'goal', 'over', 'post', 'save', 'wide'])
})

it('decides over three kicks per side, finishes a tie-break pair and never plays an eleventh kick', () => {
  const results = new Set()
  const lengths = new Set<number>()
  for (const id of clubs) for (let seed = 1; seed < 160; seed++) {
    const sheet: Sheet = { seed, picks: [] }
    let game = fixture(id, sheet)
    while (!game.result && game.shots.length < 10) {
      const pick: Pick = { target: corners[(sheet.picks.length * 7 + seed) % 6]!, style: 'Place' }
      const before = scout(id, sheet)
      const shot = kick(id, sheet, pick)
      if (!before.player) expect(shot.dive).toBe(pick.target)
      sheet.picks.push(pick)
      game = fixture(id, sheet)
    }
    expect(game.result).toBeDefined()
    const n = game.shots.length
    if (n > 6) expect(n % 2).toBe(0)
    if (game.result === 'draw') expect(n).toBe(10)
    results.add(game.result)
    lengths.add(n)
  }
  expect([...results].sort()).toEqual(['draw', 'lose', 'win'])
  expect([...lengths].sort((a, b) => a - b)).toEqual([4, 5, 6, 8, 10])
})

it('retains three score sheets and never awards the same team twice, even on a fresh run', () => {
  let s = begin()
  for (const id of [...clubs, ...clubs]) {
    s = kickoff(s, id, 3)
    for (const target of [0, 1, 2, 4] as const) s = playKick(s, id, { target, style: 'Place' })
    expect(fixture(id, sunday(s).sheets[id]!).result).toBe('win')
    expect(playKick(s, id, { target: 4, style: 'Drive' })).toBe(s)
    const restored = resumeRide({ revision: 'cup', state: JSON.parse(JSON.stringify(s)) })
    expect(restored.failed).toBeUndefined()
    s = restored.ride
  }
  expect(s).toMatchObject({ xp: 10 + 3 * cupPrize, earned: 3 * cupPrize, done: [], follow: 'hana', sunday: { wins: clubs } })
  expect(hiwot(['you-had-hands', 'left-is-left', 'not-a-derby'])).toContain('Hana’s sign')
  expect(hiwot([])).toContain('rests her voice')
})

it('rejects bad clubs, targets, seeds and extra moves beyond full time', () => {
  const invalid = (sheet: unknown) => expect(validSunday({ wins: ['bole'], sheets: { bole: sheet } })).toBe(false)
  invalid({ seed: 0, picks: [{ target: 6, style: 'Place' }] })
  invalid({ seed: 0, picks: [{ target: 0, style: 'Other' }] })
  invalid({ seed: -1, picks: [] })
  invalid({ seed: 3, picks: [0, 1, 2, 4, 1].map(target => ({ target, style: 'Place' })) })
  expect(validSunday({ wins: ['constructor'], sheets: {} })).toBe(false)
  expect(validSunday({ wins: ['bole', 'bole'], sheets: {} })).toBe(false)
})
