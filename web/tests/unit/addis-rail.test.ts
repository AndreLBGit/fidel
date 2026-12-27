import { describe, expect, it } from 'vitest'
import { recoverPending, resumeRide } from '../../src/app/addis/checkpoint'
import { makeCity } from '../../src/app/addis/city'
import { cityLimit } from '../../src/app/addis/city-plan'
import { begin } from '../../src/app/addis/journey'
import { dropOff, lanesBetweenCrossings, markers, pinStreet, routeTo, walkable } from '../../src/app/addis/navigation'
import { carriage, interchanges, platformBays, nearestStation, planTrip, punched, rail, services, serving, stations,
  stationTickets, trains, tripAt, tripLine } from '../../src/app/addis/railway'
import { distance } from '../../src/app/addis/stories'

describe('Addis Light Rail', () => {
  it('serves 24 different named stops and shares five downtown platforms in order', () => {
    expect(new Set(stations.map(s => s.name)).size).toBe(24)
    expect(interchanges.map(s => s.name)).toEqual(['St. Lideta', 'Tegbared', 'Mexico', 'Legehar', 'Stadium'])
    expect(stations.filter(stop => serving(stop).length === 2)).toEqual(interchanges)
    for (const stop of interchanges) {
      const [a, b] = services.map(k => rail[k].point(rail[k].platforms[rail[k].stops.indexOf(stop)]!))
      expect(distance(a!, b!), stop.name).toBeLessThan(.01)
      expect(platformBays.filter(bay => stations[bay.index] === stop && bay.sign), stop.name).toHaveLength(2)
    }
    for (const k of services) {
      const { stops, platforms, point } = rail[k]
      expect(stops.filter(stop => serving(stop).length === 2)).toEqual(interchanges)
      for (const [i, stop] of stops.entries()) {
        expect(stop.am).toMatch(/[\u1200-\u137f]/)
        expect(nearestStation(stop)).toBe(stop)
        if (i) expect(platforms[i]! - platforms[i - 1]!).toBeGreaterThan(34)
        expect(distance(point(platforms[i]!), stop), stop.name).toBeLessThanOrEqual(2.1)
      }
    }
  })

  it('plans every ordered pair with a direct ride or a single timed transfer', () => {
    let count = 0
    for (const origin of stations) for (const destination of stations) {
      const trip = planTrip(origin, destination)
      if (origin === destination) {
        expect(trip).toBeUndefined()
        continue
      }
      count++
      const direct = serving(origin).some(k => serving(destination).includes(k))
      const { sections, duration, change } = trip!
      expect(!!change).toBe(!direct)
      expect(sections.filter(s => s.transfer)).toHaveLength(direct ? 0 : 1)
      const line = tripLine(trip!)
      expect(distance(line[0]!, origin)).toBeLessThan(11)
      expect(distance(line.at(-1)!, destination)).toBeLessThan(11)
      expect(tripAt(trip!, 0).section.from).toBe(origin)
      expect(tripAt(trip!, 0).waiting).toBe(true)
      const last = tripAt(trip!, duration + 1)
      expect(last.section.to).toBe(destination)
      expect(last.at).toBeCloseTo(last.section.end)
      expect(last.finished).toBe(true)
      expect(last.visited).toBe(sections.length)
      let previous = origin
      for (const [i, s] of sections.entries()) {
        expect(s.from).toBe(previous)
        const stop = tripAt(trip!, s.depart - .2)
        expect(stop.waiting).toBe(true)
        expect(stop.at).toBeCloseTo(s.start)
        expect(stop.visited).toBe(i)
        const half = tripAt(trip!, (s.depart + s.arrive) / 2)
        expect(half.line).toBe(s.line)
        expect(half.direction).toBe(Math.sign(s.end - s.start))
        expect(half.at).toBeCloseTo((s.start + s.end) / 2)
        if (s.transfer) {
          expect(s.from).toBe(change)
          expect(s.depart - sections[i - 1]!.arrive).toBeGreaterThan(3)
        }
        previous = s.to
      }
    }
    expect(count).toBe(552)
    const west = rail.blue.stops[0]!, east = rail.green.stops.at(-1)!
    expect(planTrip(west, east)?.change).toBe(interchanges[0])
    expect(planTrip(east, west)?.change).toBe(interchanges.at(-1))
  })

  it('keeps coupled cars together on both bends in both directions', () => {
    for (const k of services) {
      const directions = new Set<number>()
      let min = Infinity, max = 0
      for (let tick = 0; tick < 4400; tick++) {
        const p = trains[k](tick / 20)
        const middle = carriage(p)
        directions.add(p.direction)
        for (const side of [-1, 1]) {
          const gap = distance(middle, carriage(p, side))
          min = Math.min(min, gap)
          max = Math.max(max, gap)
        }
      }
      expect(directions.size).toEqual(2)
      expect(min).toBeGreaterThan(10.58)
      expect(max).toBeLessThan(11.5)
    }
  })

  it('lands on a clear pavement beside every stop, with a route back to the opening block', () => {
    const { blocks } = makeCity()
    const ride = begin()
    const sites = markers(ride)
    const roads = blocks.concat(lanesBetweenCrossings)
    for (const station of stations) {
      const entry = pinStreet(station, sites, blocks)!
      const landing = dropOff(entry)
      expect(distance(landing, station), station.name).toBeLessThan(26)
      expect(walkable(landing, blocks, cityLimit)).toBe(true)
      expect(routeTo(landing, ride.pose, roads, cityLimit).length, station.name).toBeGreaterThan(0)
    }
  })

  it('keeps all visited stations through an interrupted save without awarding learner XP or consuming quests', () => {
    const origin = rail.blue.stops[0]!, destination = rail.green.stops.at(-1)!
    const trip = planTrip(origin, destination)!
    const two = stationTickets(undefined, trip, trip.sections[0]!.to)
    expect(punched(two)).toHaveLength(2)
    const all = stationTickets(two, trip, destination)
    expect(punched(all)).toHaveLength(19)
    expect(stationTickets(all, trip, destination)).toEqual(all)
    const state = { ...begin(), visitedStations: all }
    const pending = { profile: null, bases: [null], ride: { revision: 'train', state } }
    const recovered = recoverPending(null, undefined, pending)
    expect(recovered?.reward).toBe(0)
    expect(recovered?.ride.state).toEqual(state)
    expect(resumeRide({ revision: 'bad', state: { ...state, visitedStations: [false] } }).failed).toBe(true)
  })
})
