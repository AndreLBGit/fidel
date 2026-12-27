import { expect, it } from 'vitest'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { makeCity } from '../../src/app/addis/city'
import { cityLimit, streetAt } from '../../src/app/addis/city-plan'
import { begin, fidelAward, type Journey } from '../../src/app/addis/journey'
import { angle, move, still, walkable, wrap } from '../../src/app/addis/navigation'
import { advanceTrial, courses, duration, gapAt, rating, recordTrial, startTrial } from '../../src/app/addis/time-trials'

const { blocks } = makeCity()

it.each(courses)('places $name along reachable cycle lanes and supports a full manual ride', course => {
  const original: Journey = { ...begin(), era: 'today', mode: 'moto', owned: ['gears', 'motor'] }
  const race = startTrial(original, course)
  expect(race.ride.mode).toBe('bike')
  expect(race.ride.owned).toEqual([])
  for (const p of course.points) {
    expect(streetAt(p).distance).toBeCloseTo(6.6)
    expect(walkable(p, blocks, cityLimit, .66)).toBe(true)
  }
  const bike = still(race.start)
  for (let i = 0; i < 60 * course.target * 2 && !race.finished; i++) {
    const turn = wrap(angle(bike, race.gate) - bike.heading)
    const throttle = Math.abs(turn) > .58 ? 0 : 1
    const steer = Math.max(-1, Math.min(1, turn * 2.5))
    move(bike, 'bike', [], throttle, steer, true, 1 / 60, blocks, cityLimit)
    advanceTrial(race, bike, 1 / 60)
  }
  expect(race.finished, course.name + ' stopped at ' + race.gate.name).toBe(true)
  expect(race.splits).toHaveLength(course.points.length - 1)
  expect(race.splits).toEqual([...race.splits].sort((a, b) => a - b))
  expect(rating(course, race.elapsed)).toBe('Gold')
  const won = recordTrial(original, race)
  expect(won).toMatchObject({ xp: original.xp + course.reward, earned: course.reward,
    mode: 'moto', pose: original.pose, follow: original.follow, owned: original.owned })
  expect(fidelAward(won.done.at(-1)!)).toBe(0)
  expect(recordTrial(won, race)).toBe(won)
  const faster = recordTrial(won, { ...race, elapsed: race.elapsed - 100 })
  expect(faster.bestTimes?.[course.id]).toBe(Math.round(race.elapsed - 100))
  expect(faster.earned).toBe(won.earned)
  expect(resumeRide({ state: faster, revision: 'first' }).ride).toEqual(faster)
})

it('starts the timer on movement and never pays for skipping gates or resuming a partial run', () => {
  const current = begin()
  const course = courses[0]!
  const run = startTrial(current, course)
  for (let i = 0; i < 120; i++) advanceTrial(run, run.start, .1)
  expect(run.started).toBe(false)
  expect(run.elapsed).toBe(0)
  advanceTrial(run, course.points.at(-1)!, 6)
  expect(run.splits).toHaveLength(0)
  expect(run.elapsed).toBe(100)
  expect(recordTrial(current, run)).toBe(current)
  expect(duration(69736)).toBe('1:09.73')
})

it('rejects corrupt best times without overwriting a rider’s saved progress', () => {
  for (const bad of [-1, 0, 12.5, '1', NaN]) {
    expect(resumeRide({ state: { ...begin(), bestTimes: { cameroon: bad } }, revision: 'a' }).failed).toBe(true)
  }
})

it.each(courses)('races three simulated opponents on $name without cutting through buildings or skipping a gate', course => {
  const starting = begin()
  expect(startTrial(starting, course).ghost).toBeUndefined()
  let previous = Infinity
  for (const pace of ['Silver', 'Gold', 'Sprint'] as const) {
    const run = startTrial(starting, course, pace)
    const ghost = run.ghost!
    expect(ghost.pace).toBe(pace)
    const finish = ghost.splits.at(-1)!
    expect(finish).toBeLessThan(previous)
    previous = finish
    expect(ghost.splits).toHaveLength(course.points.length - 1)
    const ghostRide = startTrial(starting, course)
    for (let ms = 0; ms <= finish + 20; ms += 20) {
      const at = ghost.at(ms)
      if (!walkable(at, blocks, cityLimit)) throw Error('Ghost entered a building at ' + JSON.stringify(at))
      advanceTrial(ghostRide, at, .02)
    }
    expect(ghostRide.finished).toBe(true)
    expect(ghost.at(finish + 5000)).toEqual(ghost.at(finish))
    expect(ghost.at(finish).speed).toBe(0)
    expect(recordTrial(starting, run)).toBe(starting)
  }
})

it('uses the rider clock for the opponent and gate gaps, including a restart', () => {
  const course = courses[0]!
  const ride = begin()
  const run = startTrial(ride, course, 'Gold')
  advanceTrial(run, run.start, 30)
  expect(run.gate.ghost).toBeUndefined()
  advanceTrial(run, course.points[1]!, 30)
  expect(run.elapsed).toBe(100)
  expect(run.gate.ghost).toEqual(run.ghost!.at(100))
  expect(gapAt(run, 0)).toContain('ahead')
  const retry = startTrial(ride, course, run.ghost!.pace)
  for (let i = 0; i < 75; i++) advanceTrial(retry, { x: run.start.x + .5, z: run.start.z }, .1)
  advanceTrial(retry, course.points[1]!, .1)
  expect(gapAt(retry, 0)).toContain('behind')
  expect(retry.ghost!.splits).toEqual(run.ghost!.splits)
  expect(ride.bestTimes).toBeUndefined()
})
