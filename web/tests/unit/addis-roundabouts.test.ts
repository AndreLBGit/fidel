import { describe, expect, it } from 'vitest'
import { bikeRoute } from '../../src/app/addis/bike-route'
import { makeCity } from '../../src/app/addis/city'
import { bikeLane, corridor, cycleRadius, islandRadius, local, mapData, offset, roundabouts, streetAt } from '../../src/app/addis/city-plan'
import { locate, routes } from '../../src/app/addis/circulation'
import { fieldStops } from '../../src/app/addis/field-guide'
import { controls, createDrive } from '../../src/app/addis/drive'
import { begin, type Journey } from '../../src/app/addis/journey'
import { angle, markers } from '../../src/app/addis/navigation'
import { signals } from '../../src/app/addis/signals'
import { distance } from '../../src/app/addis/stories'
import { models } from '../../src/app/addis/traffic-engine'

const lines = routes()
const blocks = makeCity().blocks

for (const circle of roundabouts) describe(circle.kind, () => {
  const { center, kind } = circle
  it('puts the monument inside the island and the spectator beside the avenue', () => {
    const [x, z] = mapData.sites[kind]
    const entry = fieldStops.find(e => e.key === kind)!
    expect(distance(center, { x: x!, z: z! })).toBeLessThan(2)
    expect(distance(entry.building, center)).toBe(0)
    expect(blocks.some(b => b.x === center.x && b.z === center.z && b.d === circle.d)).toBe(true)
    expect(streetAt(entry.point).road.streetName).toBe('King George VI Avenue')
    expect(distance(entry.point, center)).toBeGreaterThan(cycleRadius + 5)
    expect(signals.some(s => s.at === center)).toBe(false)
  })

  it('keeps the largest bus outside the kerb and circulates counterclockwise', () => {
    let nearest = Infinity, circulating = 0
    for (const lane of lines) {
      let cursor = 0
      for (let at = 0; at < lane.length; at += .16) {
        const bus = locate(lane, at, cursor)
        cursor = bus.index
        if (distance(bus, center) > 15) continue
        const p = local(bus, center)
        const side = Math.max(0, Math.abs(p.x) - models.bus.width / 2)
        const end = Math.max(0, Math.abs(p.z) - models.bus.length / 2)
        nearest = Math.min(nearest, Math.hypot(side, end))
        if (distance(bus, center) < 8) {
          if (p.x <= 0) throw new Error('The island should be on the left')
          circulating++
        }
      }
    }
    expect(nearest).toBeGreaterThan(islandRadius + .3)
    expect(circulating).toBeGreaterThan(40)
  })

  it('uses the outer path from either side of every approach and can start partway around', () => {
    const ends = (meters: number) => center.roads.flatMap(r => [-bikeLane.offset, bikeLane.offset].map(side =>
      offset(r, side, r.a === center ? meters : r.length - meters)))
    for (const along of [19, 8, 3, 0]) {
      let nearest = Infinity
      for (const start of ends(along)) for (const goal of ends(19)) {
        if (distance(start, goal) < 7) continue
        let previous = start
        for (const p of bikeRoute(start, goal)) {
          const x = p.x - previous.x, z = p.z - previous.z
          const projection = ((center.x - previous.x) * x + (center.z - previous.z) * z) / (x * x + z * z || 1)
          const t = Math.min(1, Math.max(0, projection))
          nearest = Math.min(nearest, Math.hypot(center.x - previous.x - x * t, center.z - previous.z - z * t))
          previous = p
        }
        expect(previous).toEqual(goal)
      }
      expect(nearest).toBeGreaterThan(along === 19 ? cycleRadius - .12 : 6.5)
    }
  })
})

it.each([10, 20, 30, 60, 120])('guides a rider around Sidist Kilo without braking to a stop at %i Hz', hz => {
  const avenue = corridor('King George VI Avenue')
  const circle = roundabouts.find(c => c.kind === 'martyrs')!
  const p = offset(avenue[0]!, -bikeLane.offset, 50)
  const waypoint = offset(avenue[1]!, -bikeLane.offset, 62)
  const ride: Journey = { ...begin(), pose: { ...p, heading: angle(p, circle) }, follow: 'waypoint', waypoint }
  const sites = markers(ride)
  const drive = createDrive({ blocks, draw() {}, dispose() {} }, ride, false)
  const input = controls()
  expect(drive.guide(sites.find(s => s.id === 'waypoint')!)).toBe(true)
  let slowest = Infinity, reached = false
  for (let tick = 0; tick < 70 * hz; tick++) {
    const event = drive.tick(ride, sites, input, 1 / hz)
    const { body } = drive.snapshot(sites)
    if (distance(body, circle) < 16) slowest = Math.min(slowest, body.speed)
    if (event) {
      reached = event === 'arrived'
      break
    }
  }
  expect(reached).toBe(true)
  expect(slowest).toBeLessThan(Infinity)
  expect(slowest).toBeGreaterThan(.1)
})
