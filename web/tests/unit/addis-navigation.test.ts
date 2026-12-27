import { expect, it } from 'vitest'
import { controls, createDrive } from '../../src/app/addis/drive'
import { begin, enter } from '../../src/app/addis/journey'
import { markers, move, nearby, objective, routeTo, still, walkable } from '../../src/app/addis/navigation'
import { distance, start } from '../../src/app/addis/stories'

it('reaches Hana by following the bike lane north from the starting point', () => {
  const body = still(start)
  const spots = markers(begin())
  expect(nearby(body, spots)).toBeUndefined()
  for (let i = 0; i < 115; i++) move(body, 'bike', [], 1, 0, false, 1 / 60, [], 238)
  expect(nearby(body, spots)?.name).toBe('Hana')
})

it('cannot ride through a thin wall or past the edge of the world', () => {
  const body = still({ x: 0, z: 10, heading: 0 })
  const wall = { x: 0, z: 0, w: 10, d: 0.05 }
  for (let i = 0; i < 80; i++) move(body, 'moto', [], 1, 0, true, 0.25, [wall], 12)
  expect(body.z).toBeGreaterThan(0.5)
  expect(body.z).toBeLessThan(1)
  for (let i = 0; i < 80; i++) move(body, 'moto', [], -1, 0, true, 0.25, [wall], 12)
  expect(body.z).toBeLessThanOrEqual(12)
  expect(body.z).toBeGreaterThan(11)
})

it('plans a walkable detour, and gives up if the destination is enclosed', () => {
  const blocks = [{ x: 0, z: 0, w: 6, d: 5 }]
  const goal = { x: 0, z: -9 }
  let prev = { x: 0, z: 10 }
  const path = routeTo(prev, goal, blocks, 16)
  expect(path.length).toBeGreaterThan(1)
  for (const next of path) {
    const n = Math.ceil(distance(prev, next) * 5)
    for (let i = 1; i <= n; i++) {
      const p = { x: prev.x + (next.x - prev.x) * i / n, z: prev.z + (next.z - prev.z) * i / n }
      expect(walkable(p, blocks, 16)).toBe(true)
    }
    prev = next
  }
  expect(prev).toEqual(goal)
  expect(routeTo(goal, { x: 0, z: 0 }, blocks, 16)).toEqual([])
})

it('guides visitors to a person in the past before offering the event', () => {
  const s = enter(begin(), 'assembly')
  expect(objective(s, markers(s))?.name).toBe('Mekdes')
  expect(markers(s).some(p => p.kind === 'witness')).toBe(false)
})

it('cycles through a detour, stops by the character and supports manual override', () => {
  const rider = begin()
  const sites = markers(rider)
  const target = sites[0]!
  const drive = createDrive({
    blocks: [{ x: 106, z: 150, w: 5, d: 2 }], draw() {}, dispose() {},
  }, rider, false)
  const input = controls()
  expect(drive.guide(target)).toBe(true)
  input.keys.add('s')
  drive.tick(rider, sites, input, .04)
  expect(drive.snapshot(sites).guiding).toBe(false)
  input.keys.clear()
  expect(drive.guide(target)).toBe(true)
  for (let i = 0; i < 300; i++) drive.tick(rider, sites, input, 1 / 30)
  expect(drive.snapshot(sites).near?.name).toBe('Hana')
  expect(drive.snapshot(sites).guiding).toBe(false)
})

it.each([10, 30, 60])('allows time to notice Hana and release the controls on the first ride at %i Hz', hz => {
  for (const boost of [false, true]) {
    const s = begin()
    const sites = markers(s)
    const drive = createDrive({ blocks: [], draw() {}, dispose() {} }, s, false)
    const input = controls()
    input.stick.y = -1
    input.boost = boost
    for (let i = 0; i < hz * 5 && !nearby(drive.pose(), sites); i++) drive.tick(s, sites, input, 1 / hz)
    expect(nearby(drive.pose(), sites)?.id).toBe('hana')
    for (let i = 0; i < hz * 1.5; i++) drive.tick(s, sites, input, 1 / hz)
    input.stick.y = 0
    for (let i = 0; i < hz; i++) drive.tick(s, sites, input, 1 / hz)
    expect(nearby(drive.pose(), sites)?.id).toBe('hana')
    input.stick.y = -1
    for (let i = 0; i < hz * 5; i++) drive.tick(s, sites, input, 1 / hz)
    expect(drive.pose().z).toBeLessThan(125)
  }
})
