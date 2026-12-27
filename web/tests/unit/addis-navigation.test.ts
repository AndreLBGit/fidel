import { expect, it } from 'vitest'
import { cityScene } from '../../src/app/addis/atlas-city'
import { historyScene } from '../../src/app/addis/atlas-history'
import { makeCity } from '../../src/app/addis/city'
import { controls, createDrive } from '../../src/app/addis/drive'
import { begin, enter, type Journey } from '../../src/app/addis/journey'
import { dropOff, limit, markers, move, nearby, objective, routeTo, still, walkable, type Block } from '../../src/app/addis/navigation'
import { makePast } from '../../src/app/addis/past'
import { makeFleet } from '../../src/app/addis/traffic-engine'
import { contact, distance, pastGate, signOff, start } from '../../src/app/addis/stories'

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

const street = makeCity().blocks
const atlas = cityScene().blocks
const view = (blocks: Block[]) => ({ blocks, draw() {}, dispose() {} })

it.each([
  ['nahom', -11.7, 19.5],
  ['hana', 133.76, 189.61],
  ['dawit', -12.09, 39.62],
] as const)('keeps the conversation with %s in reach when switching to street view', (follow, x, z) => {
  const pose = { x, z, heading: 1.17 }
  const s: Journey = { ...begin(), pose, follow, invitations: { hana: 'friends', dawit: 'date' } }
  const sites = markers(s)
  expect(nearby(pose, sites)?.id).toBe(follow)
  expect(walkable(pose, atlas, 238)).toBe(true)
  expect(walkable(pose, street, 238)).toBe(false)
  const drive = createDrive({ ...view(street), vehicles: [] }, s, false)
  drive.tick(s, sites, controls(), 0)
  const dash = drive.snapshot(sites)
  expect(distance(drive.pose(), pose)).toBeLessThan(4)
  expect(dash.near?.id).toBe(follow)
  expect(dash.heading).toBe(pose.heading)
  expect(dash.path.at(-1)).toMatchObject({ id: follow })
})

it.each([
  ['today', [130, 238], [68, 130]],
  ['assembly', [-34, -30], [-24, 4]],
  ['adwa', [-26, -8], [-18, -28]],
  ['aksum', [-26, 4], [-16, -26]],
  ['gondar', [-22, -24], [-20, -16]],
] as const)('recovers beside reachable scenery in both views of %s', (era, intoStreet, intoAtlas) => {
  const today = { ...begin(), done: [signOff.id] }
  const s = era === 'today' ? today : enter(today, era)
  const sites = markers(s)
  const target = sites.find(p => p.kind === (era === 'today' ? 'tune' : 'clue'))!
  const edge = limit(era)
  const gate = era === 'today' ? start : pastGate
  const ground = era === 'today' ? street : makePast(era).blocks
  const overhead = era === 'today' ? atlas : historyScene(era).blocks
  for (const [from, to, [x, z]] of [[overhead, ground, intoStreet], [ground, overhead, intoAtlas]] as const) {
    const pose = { x, z, heading: -1.25 }
    expect(routeTo(gate, pose, from, edge).length).toBeGreaterThan(0)
    expect(walkable(pose, to, edge)).toBe(false)
    const saved = s.era === 'today' ? { ...s, pose, follow: target.id } : { ...s, pose, destination: target.id }
    const drive = createDrive(view(to), saved, false)
    drive.tick(saved, sites, controls(), 0)
    expect(drive.snapshot(sites).path.at(-1)).toEqual(target)
    const restored = drive.pose()
    expect(distance(restored, pose)).toBeLessThan(24)
    expect(restored.heading).toBe(pose.heading)
    expect(walkable(restored, to, edge)).toBe(true)
    expect(routeTo(restored, gate, to, edge).length).toBeGreaterThan(0)
    expect(createDrive(view(to), { ...s, pose: restored }, false).pose()).toEqual(restored)
  }
})

it('preserves a valid fractional pose and safely resets out-of-world saves', () => {
  const pose = { x: -9.27, z: 17.36, heading: 2.13 }
  for (const blocks of [atlas, street]) {
    expect(createDrive(view(blocks), { ...begin(), pose }, false).pose()).toEqual(pose)
  }
  const lost = { ...pose, x: Number.MAX_VALUE }
  expect(createDrive(view(street), { ...begin(), pose: lost }, false).pose()).toMatchObject({ x: start.x, z: start.z })
  const past = enter(begin(), 'assembly')
  expect(createDrive(view(makePast('assembly').blocks), { ...past, pose: lost }, false).pose()).toMatchObject(pastGate)
})

it('skips an obstructed intersection when searching for a way out', () => {
  const pose = { x: 0, z: 0, heading: 1.17 }
  const blocks = [{ ...pose, w: 3, d: 3 }]
  const restored = createDrive(view(blocks), { ...begin(), pose }, false).pose()
  expect(walkable(restored, blocks, 238)).toBe(true)
  expect(distance(restored, pose)).toBeLessThan(5)
  expect(routeTo(restored, start, blocks, 238).length).toBeGreaterThan(0)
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

it('guides the upgraded bicycle from Almaz past a yielding minibus to Lily', () => {
  const ride: Journey = { ...begin(), pose: dropOff(contact('almaz')), owned: ['gears'], follow: 'lily' }
  const sites = markers(ride)
  const fleet = makeFleet()
  // Leaving at this phase puts a westbound minibus in the crossing at (-100, 0).
  const departure = 73
  for (let second = 1; second <= departure; second++) fleet.advance(second, ride.pose)
  const drive = createDrive({
    blocks: makeCity().blocks,
    vehicles: fleet.cars.map(car => car.block),
    draw: (_, body, _sites, time) => fleet.advance(departure + time, body),
    dispose() {},
  }, ride, false)

  const input = controls()
  expect(drive.guide(sites.find(site => site.id === ride.follow)!)).toBe(true)
  for (let frame = 0; frame < 120 * 60; frame++) {
    const event = drive.tick(ride, sites, input, 1 / 60)
    drive.render(ride, sites)
    if (event) break
  }
  const { x, z } = drive.pose()
  expect(drive.snapshot(sites).near?.id, `Ride ended at (${x.toFixed(1)}, ${z.toFixed(1)})`).toBe('lily')
})
