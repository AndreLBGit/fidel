import { expect, it } from 'vitest'
import { arrows, directions, markerCount, nextTurn } from '../../src/app/addis/directions'
import { departure, meeting, cityLimit, localNames } from '../../src/app/addis/city-plan'
import { makeCity } from '../../src/app/addis/city'
import { routeTo, lanesBetweenCrossings } from '../../src/app/addis/navigation'
import { distance, type Point } from '../../src/app/addis/stories'

const city = makeCity()
const blocks = city.blocks.concat(lanesBetweenCrossings)
const route = (to: Point) => routeTo(departure, to, blocks, cityLimit)

it('follows the east side of Meskel Square and describes a single turn across the junction', () => {
  const list = directions(departure, route(meeting.saba))
  expect(list.steps.map(s => [s.road, s.instruction])).toEqual([
    ['Cameroon Street', 'Start'], ['Namibia Avenue', 'Continue'], ['Ghana Street', 'Continue'],
    ['Jomo Kenyatta Avenue', 'Turn left'], ['Menelik II Avenue', 'Turn right'],
  ])
  expect(list.steps.at(-1)?.start).toBeCloseTo(310.37, 1)
  expect(nextTurn(departure, route(meeting.almaz))?.instruction).toBe('Turn around')
  expect(nextTurn(departure, route(meeting.hana))).toBeUndefined()
  expect(directions(departure, route(meeting.lily)).steps.map(s => s.road)).toEqual(['Cameroon Street', 'Ring Road', 'Bole terminal road'])
})

function collect(from: Point, path: Point[]) {
  const out: number[][] = []
  arrows(from, path, (x, z, angle) => out.push([x, z, angle]))
  return out
}

it('keeps painted arrows fixed to the street while the player moves', () => {
  const path = [{ x: 0, z: -31 }, { x: 30, z: -31 }]
  const initial = collect({ x: 0, z: 0 }, path)
  expect(initial).toHaveLength(markerCount)
  expect(collect({ x: 0, z: -1 }, path)).toEqual(initial)
  expect(initial[0]).toEqual([0, -4, 0])
  expect(initial[5]).toEqual([0, -29, 0])
  expect(initial[6]).toEqual([3, -31, Math.PI / 2])
  expect(collect({ x: 25, z: -31 }, path.slice(1))).toEqual([])
})

it('accounts for the entire planned distance and bounds the overlay even on long winding rides', () => {
  for (const a of Object.values(meeting)) for (const b of Object.values(meeting)) {
    if (a === b) continue
    const path = routeTo(a, b, blocks, cityLimit)
    const { length, steps } = directions(a, path)
    expect(length).toBeCloseTo(path.reduce((sum, p, i) => sum + distance(path[i-1] ?? a, p), 0), 6)
    expect(steps.reduce((sum, s) => sum + s.length, 0)).toBeCloseTo(length, 6)
    expect(steps.every(s => !!s.am && s.am === localNames[s.road])).toBe(true)
    const signs = collect(a, path)
    expect(signs.length).toBeLessThanOrEqual(markerCount)
    expect(signs.flat().every(Number.isFinite)).toBe(true)
  }
})
