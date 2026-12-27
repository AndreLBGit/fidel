import { describe, expect, it } from 'vitest'
import { addresses, addressFor, matchName } from '../../src/app/addis/addresses'
import { bikeRoute } from '../../src/app/addis/bike-route'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { makeCity } from '../../src/app/addis/city'
import { landmarks, towers } from '../../src/app/addis/city-layout'
import { cityLimit, corners, departure, islandRadius, junctions, roundabouts, local, mapData, meeting, offset, roads, streetAt } from '../../src/app/addis/city-plan'
import { begin, enter } from '../../src/app/addis/journey'
import { frame, projection, streetLabels } from '../../src/app/addis/map-window'
import { angle, dropOff, lanesBetweenCrossings, locationAt, markers, nearby, objective, pinStreet, routeTo, walkable } from '../../src/app/addis/navigation'
import { distance, type Point } from '../../src/app/addis/stories'

function project(latitude: number, longitude: number) {
  const origin = mapData.projection
  return { x: (longitude - origin.longitude) / origin.degreesPerUnit, z: (origin.latitude - latitude) / origin.degreesPerUnit }
}

describe('the Addis street plan', () => {
  it('keeps the main junctions at their measured coordinates, east right and north up', () => {
    const places = [
      project(9.0329, 38.76338), // Victory Monument, Arat Kilo
      project(9.04384, 38.76123), // Yekatit 12, Sidist Kilo
      project(9.03584, 38.75241), // Menelik II
      project(9.01088, 38.75314), // Lion of Judah at Legehar
    ]
    for (const p of places) expect(Math.min(...junctions.map(j => distance(p, j)))).toBeLessThan(10)
    const square = landmarks.find(l => l.kind === 'square')!
    const hotel = landmarks.find(l => l.kind === 'hotel')!
    expect(distance(square, project(9.01024, 38.76126))).toBeLessThan(20)
    expect(distance(hotel, project(8.98732, 38.79017))).toBeLessThan(42)
    expect(meeting.almaz.x).toBeLessThan(meeting.dawit.x)
    expect(meeting.rahel.z).toBeLessThan(meeting.saba.z)
    expect(meeting.hana.x).toBeGreaterThan(meeting.nahom.x)
    expect(meeting.lily.z).toBeGreaterThan(meeting.hana.z)
  })

  it('puts the museum and Edna Mall on their surveyed sides of the road, with the rider beside Hana', () => {
    for (const [kind, road, resident, anchor] of [
      ['museum', corners.museum, meeting.rahel, project(9.038415, 38.761590)],
      ['radio', corners.edna, meeting.hana, project(8.997113, 38.786661)],
    ] as const) {
      const building = landmarks.find(l => l.kind === kind)!
      const side = Math.sign(local(road, anchor).x)
      expect(Math.sign(local(road, building).x)).toBe(side)
      expect(Math.sign(local(road, resident).x)).toBe(side)
      expect(distance(building, anchor)).toBeLessThan(36)
    }
    expect(local(corners.edna, departure).x).toBeCloseTo(-6.6)
    expect(local(corners.edna, meeting.hana).x).toBeLessThan(-8)
  })

  it('keeps the surveyed street connections in Bole and east of Arat Kilo', () => {
    const signsAt = (lat: number, lon: number) => {
      const p = project(lat, lon)
      const j = junctions.find(j => distance(j, p) < 6)!
      return new Set(j.roads.map(r => r.streetName))
    }
    expect(signsAt(9.0038, 38.7802)).toEqual(new Set(['Mike Leyland Street', 'Ghana Street', 'Namibia Avenue', 'Cape Verde Street']))
    expect(signsAt(8.99255, 38.7786)).toEqual(new Set(['Cape Verde Street', 'Rwanda Street', 'Africa Avenue']))
    expect(signsAt(9.02715, 38.7755)).toEqual(new Set(['Lorenzo Taezaz Street', 'Dejazmach Wolde Gebriel Street']))
    const church = towers.find(t => t.kind === 'trinity')!
    expect(distance(church, project(9.0308015, 38.7664909))).toBeLessThan(2)
    expect(church.w).toBeGreaterThan(church.d)
  })

  it('connects every road and models each intersection as a shared endpoint', () => {
    const seen = new Set([junctions[0]!])
    for (const j of seen) for (const r of j.roads) {
      seen.add(r.a)
      seen.add(r.b)
    }
    expect(seen.size).toBe(junctions.length)
    for (const r of roads) {
      expect(r.length).toBeGreaterThan(10)
      expect(distance(r.b, offset(r, 0, r.length))).toBeLessThan(1e-8)
      for (const other of roads) {
        if (other === r || other.a === r.a || other.a === r.b || other.b === r.a || other.b === r.b) continue
        const a = local(r, other.a), b = local(r, other.b)
        if (a.x * b.x > 0 || a.x === b.x) continue
        const z = a.z + (b.z - a.z) * a.x / (a.x - b.x)
        if (z >= 0 && z <= r.length) throw new Error(`Missing junction between ${r.streetName} and ${other.streetName}`)
      }
    }
  })

  it('keeps both cycle lanes and every approach outside the roundabout islands open', () => {
    const { blocks } = makeCity()
    for (const r of roads) for (let i = 0; i < r.length; i += .3) {
      for (const lane of [-6.6, -3.5, 0, 3.5, 6.6]) {
        const p = offset(r, lane, i)
        if (roundabouts.some(at => distance(at, p) <= islandRadius + .95)) continue
        if (!walkable(p, blocks, cityLimit, .66)) throw new Error(`Obstruction at ${r.streetName} +${i}`)
      }
    }
  })

  it('routes between every pair of stops without crossing traffic mid-block', () => {
    const { blocks } = makeCity()
    const restricted = [...blocks, ...lanesBetweenCrossings]
    for (const dest of Object.values(meeting)) {
      expect(streetAt(dest).distance).toBeCloseTo(9, 0)
      expect(walkable(dropOff(dest), restricted, cityLimit)).toBe(true)
      for (const from of [departure, ...Object.values(meeting)]) {
        if (from === dest) continue
        const path = bikeRoute(from, dest)
        expect(path.at(-1)).toEqual(dest)
        let a: Point = from
        for (const b of path) {
          const steps = Math.ceil(distance(a, b) / .5)
          for (let i = 1; i <= steps; i++) {
            const point = { x: a.x + (b.x - a.x) * i / steps, z: a.z + (b.z - a.z) * i / steps }
            if (!walkable(point, restricted, cityLimit, .66)) throw new Error(`Bad turn near ${JSON.stringify(point)}`)
          }
          a = b
        }
      }
    }
  })
})

describe('pre-map checkpoints', () => {
  const previous = { ...begin(), world: undefined, pose: { x: -190.9, z: -80, heading: 1.6 }, earned: 15, xp: 25,
    done: ['picture'], bonds: { eli: 2 }, follow: 'almaz' }
  it('moves old saves once, preserving the current task, awards and contacts', () => {
    const result = resumeRide({ state: previous, revision: 'old' })
    expect(result.ride).toEqual({ ...previous, world: 2, pose: dropOff(meeting.almaz) })
    expect(resumeRide({ state: result.ride, revision: 'new' }).ride).toEqual(result.ride)
    expect(previous.pose.x).toBe(-190.9)
  })

  it('moves the return point of a flashback without moving the visitor inside it', () => {
    const memory = enter(previous, 'adwa')
    const { ride } = resumeRide({ state: memory, revision: 'old' })
    expect(ride).toEqual({ ...memory, world: 2, origin: dropOff(meeting.almaz) })
  })

  it('leaves unrecognized future saves for a compatible build', () => {
    expect(resumeRide({ state: { ...previous, world: 3 }, revision: 'future' }).failed).toBe(true)
  })
})

describe('the pocket street map', () => {
  it('keeps the crop inside the city and projects back to the same point on every screen size', () => {
    for (const width of [256, 342, 382]) for (const zoom of [1, 2, 4, 8]) {
      const center = frame({ x: -408, z: 408 }, zoom)
      const { locate, world } = projection(center, width)
      expect(world(0, width)).toEqual({ x: -408, z: 408 })
      for (const p of Object.values(meeting)) {
        const pixel = locate(p), result = world(pixel.x, pixel.z)
        expect(distance(result, p)).toBeLessThan(1e-9)
      }
    }
    const labels = streetLabels(frame(departure, 8), 342, [])
    expect(labels.map(l => l.name)).toContain('Cameroon Street')
    expect(labels.every(l => Math.abs(l.angle) <= 90)).toBe(true)
  })

  it('indexes every street in both scripts and recognizes customary names', () => {
    const streets = [...new Set(roads.map(r => r.streetName))].sort()
    expect(Object.keys(mapData.amharic).sort()).toEqual(streets)
    expect(addresses.filter(a => a.kind === 'Street').map(a => a.name).sort()).toEqual(streets)
    expect(addresses.filter(a => a.kind === 'Station')).toHaveLength(24)
    expect(new Set(addresses.map(a => a.name)).size).toBe(addresses.length)
    for (const item of addresses) {
      expect(item.am).toMatch(/[\u1200-\u137f]/)
      expect(matchName(item.name, item.am, item.am)).toBe(5)
      expect(addressFor(item.name)).toBe(item)
    }
    expect(matchName('Africa Avenue', '', 'bole ROAD')).toBe(3)
    expect(matchName('Piassa', '', 'PIAZZA')).toBe(3)
    expect(matchName('Piassa', '', 'የካ')).toBe(0)
    expect(streetLabels(frame(departure, 8), 342, [], true).map(l => l.name)).toContain('ካሜሩን መንገድ')
  })

  it('gives every directory entry a usable approach, a saved name and a safe landing', () => {
    const { blocks } = makeCity()
    const streets = blocks.concat(lanesBetweenCrossings)
    const rider = begin()
    const sites = markers({ ...rider, follow: 'free' })
    for (const target of addresses) {
      const pin = pinStreet(target.at, sites, blocks, target)!
      expect(pin?.name, target.name).toBe(target.name)
      if (target.kind === 'Street') expect(streetAt(pin).road.streetName).toBe(target.name)
      if (target.name === 'National Museum') expect(streetAt(pin).road.streetName).toBe('King George VI Avenue')
      expect(distance(pin, target.at), target.name).toBeLessThan(30)
      const landing = dropOff(pin)
      expect(walkable(landing, blocks, cityLimit, .66)).toBe(true)
      expect(nearby(landing, [...sites, pin])).toBe(pin)
      expect(routeTo(rider.pose, pin, streets, cityLimit).at(-1)).toEqual(pin)
      const state = { ...rider, follow: pin.id, waypoint: { x: pin.x, z: pin.z, address: target.name } }
      const { ride } = resumeRide({ state, revision: 'map' })
      expect(markers(ride).find(p => p.kind === 'waypoint')).toEqual(pin)
    }
  })

  it('finds accessible sidewalks and safe minibus drop-offs from a grid of citywide taps', () => {
    const { blocks } = makeCity()
    const rider = begin()
    const all = markers({ ...rider, follow: 'free' })
    const clear = blocks.concat(lanesBetweenCrossings)
    for (let x = -408; x <= 408; x += 51) for (let z = -408; z <= 408; z += 51) {
      const site = pinStreet({ x, z }, all, blocks)!
      const landing = dropOff(site)
      expect(streetAt(site).distance).toBeGreaterThanOrEqual(9)
      expect(streetAt(landing).distance).toBeGreaterThanOrEqual(6)
      expect(nearby(landing, [...all, site])).toBe(site)
      expect(walkable(landing, blocks, cityLimit, .66)).toBe(true)
      expect(routeTo(rider.pose, site, clear, cityLimit).at(-1)).toEqual(site)
    }
  })

  it('restores a custom pin and rejects corrupt or out-of-world coordinates', () => {
    const waypoint = { x: 45, z: 50 }
    const state = { ...begin(), follow: 'waypoint', waypoint }
    const saved = resumeRide({ revision: 'street', state }).ride
    expect(objective(saved, markers(saved))).toMatchObject({ ...waypoint, kind: 'waypoint' })
    for (const invalid of [{ z: 20 }, { x: 401, z: 10 }, null, { z: '', x: 75 }]) {
      expect(resumeRide({ revision: 'bad', state: { ...state, waypoint: invalid } }).failed).toBe(true)
    }
  })
})

it('keeps the bilingual sign for the rider’s lane while crossing another road', () => {
  const edna = junctions.find(j => j.roads.some(r => r.streetName === 'Cameroon Street') &&
    j.roads.some(r => r.streetName === 'Namibia Avenue'))!
  for (const r of edna.roads) {
    const p = offset(r, -6.6, r.a === edna ? 0 : r.length)
    expect(streetAt(p).road.streetName).not.toBe(r.streetName)
    for (const heading of [angle(r.a, r.b), angle(r.b, r.a)]) {
      const label = locationAt('today', { ...p, heading })
      expect(label.place).toBe(r.streetName)
      expect(label.am).toMatch(/[\u1200-\u137f]/)
    }
  }
  expect(locationAt('today', { ...meeting.lily, heading: 0 }).place).toBe('Bole Skylight')
})
