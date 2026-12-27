import { expect, it } from 'vitest'
import { advance, bestClub, circuits, clubWins, groupFrame, groupRun, matched, pace, runReward, saveRun, validBook, type Circuit, type Play } from '../../src/app/addis/open-streets'
import { cityLimit, streetAt } from '../../src/app/addis/city-plan'
import { groundAt } from '../../src/app/addis/terrain'
import { makeCity } from '../../src/app/addis/city'
import { clubCourse } from '../../src/app/addis/club-course'
import { begin } from '../../src/app/addis/journey'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { distance, gameClips } from '../../src/app/addis/stories'
import { cues } from '../../src/app/addis/street-language'
import { walkable } from '../../src/app/addis/navigation'

function perfect(route: Circuit, play: Play) {
  const run = groupRun(route, play)
  for (const speed of route.calls) {
    run.pick = speed
    advance(run, route.seconds)
  }
  return run
}

it('keeps all seven runners on the actual grade of three car-free roads at irregular frame rates', () => {
  const city = makeCity()
  const course = clubCourse()
  for (const route of circuits) {
    const run = groupRun(route, 'live')
    const { start, finish } = groupFrame(run)
    expect(groundAt(finish) > groundAt(start)).toBe(route.id === 'hill')
    course.show(groupFrame(run))
    expect(course.mesh.count).toBeLessThanOrEqual(course.mesh.instanceMatrix.count)
    let prev = groupFrame(run)
    for (let i = 0; i < 6000 && run.results.length < route.calls.length; i++) {
      const dt = [.012, .028, .067, .05, .12][i % 5]!
      run.pick = route.calls[run.results.length]
      advance(run, dt)
      const frame = groupFrame(run)
      if (distance(prev.player, frame.player) > 7.1 * dt) throw Error('Runner jumped')
      for (const pos of [frame.player, ...frame.runners]) {
        if (streetAt(pos).distance > 3 || !walkable(pos, city.blocks, cityLimit)) throw Error('Off the street in ' + route.id)
      }
      prev = frame
    }
    expect(matched(run)).toBe(route.calls.length)
    expect(run.time).toBeCloseTo(route.calls.length * route.seconds)
    expect(distance(groupFrame(run).player, finish)).toBeLessThan(1)
  }
  course.show(undefined)
  expect(course.mesh.visible).toBe(false)
  course.mesh.geometry.dispose()
  course.mesh.material.dispose()
  course.mesh.dispose()
})

it('waits for the first input, advances by wall clock or exactly one call and stops at the finish', () => {
  for (const c of circuits) for (const speed of [0, 1, 2] as const) {
    const run = groupRun(c, 'live')
    advance(run, 20)
    expect(run.elapsed).toBe(0)
    run.pick = speed
    advance(run, 100)
    expect(run.results.length).toBe(c.calls.length)
    expect(matched(run)).toBeLessThan(c.required)
    expect(run.covered).toBeCloseTo(c.length)
    const done = structuredClone(run.results)
    advance(run, 2)
    expect(run.results).toEqual(done)
    const still = groupRun(c, 'steps')
    still.pick = speed
    advance(still, 100)
    advance(still, 100)
    expect(still.results).toEqual([speed === c.calls[0]])
    expect(still.covered).toBeCloseTo(pace[c.calls[0]!] * c.seconds)
  }
})

it('counts majority time per call, not a last-moment switch to the right answer', () => {
  const route = circuits[0]!
  const run = groupRun(route, 'live')
  run.pick = 1
  advance(run, .79 * route.seconds)
  run.pick = 0
  advance(run, .31 * route.seconds)
  expect(run.results).toEqual([false])
  run.pick = 1
  advance(run, .9 * route.seconds)
  expect(run.results).toEqual([false, true])
})

it('keeps route, location, progress and independent club scores across both controls', () => {
  let s = begin()
  const first = structuredClone(s)
  for (const play of ['steps', 'live'] as const) for (const route of circuits) {
    expect(saveRun(s, groupRun(route, play))).toBe(s)
    const good = perfect(route, play)
    s = saveRun(s, good)
    const saved = resumeRide({ revision: 'race', state: JSON.parse(JSON.stringify(s)) })
    expect(saved.failed).toBeUndefined()
    s = saved.ride
    expect(s.club?.[route.id]?.[play]).toBe(route.calls.length)
    expect(bestClub(s, route)).toBe(route.calls.length)
    expect(saveRun(s, good)).toBe(s)
  }
  expect(clubWins(s)).toBe(3)
  expect(s).toMatchObject({ xp: 10 + 3 * runReward, earned: 3 * runReward, done: [], pose: first.pose, follow: first.follow })
  for (const bad of [[], null, { hill: 5 }, { race: {} }, { hill: { steps: -4 } }, { bole: { live: 10 } }, { bole: { timer: 'yes' } }])
    expect(validBook(bad)).toBe(false)
})

it('packages every Amharic cue just once with the offline game', () => {
  for (const cue of cues) expect(gameClips.filter(a => a.kind === cue.kind && a.id === cue.id)).toHaveLength(1)
})
