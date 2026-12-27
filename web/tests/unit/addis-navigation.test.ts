import { expect, it } from 'vitest'
import { corners, cityLimit, offset, local, meeting, streetAt } from '../../src/app/addis/city-plan'
import { cityScene } from '../../src/app/addis/atlas-city'
import { historyScene } from '../../src/app/addis/atlas-history'
import { bikeRoute } from '../../src/app/addis/bike-route'
import { fieldStops } from '../../src/app/addis/field-guide'
import { makeCity } from '../../src/app/addis/city'
import { controls, createDrive } from '../../src/app/addis/drive'
import { begin, enter, type Journey } from '../../src/app/addis/journey'
import { dropOff, lanesBetweenCrossings, limit, markers, move, nearby, objective, routeTo, still, walkable, type Block } from '../../src/app/addis/navigation'
import { makePast } from '../../src/app/addis/past'
import { makeFleet } from '../../src/app/addis/traffic-engine'
import { contact, distance, pastGate, residents, signOff, start } from '../../src/app/addis/stories'

it('reaches Hana by following the southbound bike lane from the starting point', () => {
  const body = still(start)
  const spots = markers(begin())
  expect(nearby(body, spots)).toBeUndefined()
  const ahead = offset(corners.edna, -6.6, 28)
  expect(Math.sin(start.heading)).toBeCloseTo(corners.edna.sin)
  expect(-Math.cos(start.heading)).toBeCloseTo(corners.edna.cos)
  expect(distance(ahead, start)).toBeCloseTo(13)
  for (let i = 0; i < 115; i++) move(body, 'bike', [], 1, 0, false, 1 / 60, [], cityLimit)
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
  ['nahom', offset(corners.meskel, -11.46, 19.1)],
  ['hana', offset(corners.skylight, 33.76, -10.39)],
  ['dawit', offset(corners.meskel, -12.09, 39.62)],
] as const)('keeps the conversation with %s in reach when switching to street view', (follow, point) => {
  const pose = { ...point, heading: 1.17 }
  const s: Journey = { ...begin(), pose, follow, invitations: { hana: 'friends', dawit: 'date' } }
  const sites = markers(s)
  expect(nearby(pose, sites)?.id).toBe(follow)
  expect(walkable(pose, atlas, cityLimit)).toBe(true)
  expect(walkable(pose, street, cityLimit)).toBe(false)
  const drive = createDrive({ ...view(street), vehicles: [] }, s, false)
  drive.tick(s, sites, controls(), 0)
  const dash = drive.snapshot(sites)
  expect(distance(drive.pose(), pose)).toBeLessThan(4)
  expect(dash.near?.id).toBe(follow)
  expect(dash.heading).toBe(pose.heading)
  expect(dash.path.at(-1)).toMatchObject({ id: follow })
})

const rack = offset(corners.meskel, -11.72, 39.8)
it.each([
  ['today', [rack.x, rack.z], [-96, 14]],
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
  expect(walkable(restored, blocks, cityLimit)).toBe(true)
  expect(distance(restored, pose)).toBeLessThan(5)
  expect(routeTo(restored, start, blocks, cityLimit).length).toBeGreaterThan(0)
})

it('cycles through a detour, stops by the character and supports manual override', () => {
  const rider = begin()
  const sites = markers(rider)
  const target = sites[0]!
  const drive = createDrive({
    blocks: [{ ...offset(corners.edna, -6, 22), w: 5, d: 2, axis: corners.edna }], draw() {}, dispose() {},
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
    expect(local(corners.edna, drive.pose()).z).toBeGreaterThan(47)
  }
})

function rideAcross(blocks: Block[], from: string, to: string, departure: number, hz: number, seconds: number) {
  const ride: Journey = { ...begin(), pose: dropOff(contact(from)), owned: ['gears'], follow: to }
  const sites = markers(ride)
  const fleet = makeFleet()
  for (let second = 1; second <= departure; second++) fleet.advance(second, ride.pose)
  const drive = createDrive({
    blocks,
    vehicles: fleet.cars.map(car => car.block),
    draw: (_, body, _sites, time) => fleet.advance(departure + time, body),
    dispose() {},
  }, ride, false)

  const input = controls()
  expect(drive.guide(sites.find(site => site.id === ride.follow)!)).toBe(true)
  for (let frame = 0; frame < seconds * hz; frame++) {
    const event = drive.tick(ride, sites, input, 1 / hz)
    drive.render(ride, sites)
    if (!event) continue
    expect(event, `${from} to ${to}, departure ${departure}s at ${hz} Hz`).toBe('arrived')
    expect(drive.snapshot(sites).near?.id).toBe(to)
    return (frame + 1) / hz
  }
  const { x, z } = drive.pose()
  throw Error(`${from} to ${to} at ${hz} Hz, departure ${departure}s, stuck at (${x.toFixed(1)}, ${z.toFixed(1)})`)
}

it('guides the upgraded bicycle from Almaz past a yielding minibus to Lily', () => {
  rideAcross(makeCity().blocks, 'almaz', 'lily', 73, 60, 120)
})

if (process.env.FIDEL_ADDIS_SOAK === '1') {
  it('guides every ordered pair of residents at three frame rates with live traffic', () => {
    const { blocks } = makeCity()
    let n = 0
    for (const [hz, shift] of [[20, 0], [30, 17], [60, 41]] as const) {
      const times: number[] = []
      for (const from of residents) for (const to of residents) {
        if (from === to) continue
        const departure = (++n * 13 + shift) % 91
        times.push(rideAcross(blocks, from.id, to.id, departure, hz, 160))
      }
      expect(times).toHaveLength(residents.length * (residents.length - 1))
      console.info(`${times.length} trips at ${hz} Hz, longest ${Math.max(...times).toFixed(2)} s`)
    }
  }, 180_000)
}

it('rejoins the planned lanes after a stopped vehicle on the way to the African Union', () => {
  const from = dropOff(meeting.hana)
  const goal = fieldStops.find(stop => stop.key === 'union')!.point
  const open = bikeRoute(from, goal)
  const i = open.findIndex((p, i) => distance(open[i - 1] ?? from, p) > 32)
  const a = open[i - 1] ?? from, b = open[i]!
  const at = { x: a.x * .7 + b.x * .3, z: a.z * .7 + b.z * .3 }
  const van = { ...at, w: 2.4, d: 4.8, axis: streetAt(at).road }
  const barriers = makeCity().blocks.concat(lanesBetweenCrossings, van)
  const path = routeTo(from, goal, barriers, cityLimit)
  expect(path.at(-1)).toEqual(goal)
  expect(path.slice(-5)).toEqual(open.slice(-5))
  let last: { x: number; z: number } = from
  for (const next of path) {
    const n = Math.ceil(distance(last, next) * 10)
    for (let j = 1; j <= n; j++) {
      const p = { x: last.x + (next.x - last.x) * j / n, z: last.z + (next.z - last.z) * j / n }
      if (!walkable(p, barriers, cityLimit)) throw new Error('Blocked at ' + JSON.stringify(p))
    }
    last = next
  }
})
