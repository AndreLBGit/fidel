import { describe, expect, it } from 'vitest'
import { cityScene } from '../../src/app/addis/atlas-city'
import { resumeRide } from '../../src/app/addis/checkpoint'
import { makeCity } from '../../src/app/addis/city'
import { cityLimit } from '../../src/app/addis/city-plan'
import { controls, createDrive } from '../../src/app/addis/drive'
import { collected, collectNote, fieldMarker, fieldStops, remaining, trails } from '../../src/app/addis/field-guide'
import { begin, enter, fidelAward } from '../../src/app/addis/journey'
import { angle, dropOff, markers, nearby, objective, walkable, wrap } from '../../src/app/addis/navigation'
import { distance } from '../../src/app/addis/stories'

it('keeps ordinary map pins quiet until the player chooses a walk or free ride', () => {
  const rider = begin()
  const free = { ...rider, follow: 'free' }
  expect(markers(rider).every(p => p.kind !== 'place')).toBe(true)
  expect(markers(free).filter(p => p.kind === 'place')).toHaveLength(16)
  expect(objective(free, markers(free))).toBeUndefined()
  expect(markers(enter(free, 'assembly')).every(p => p.kind !== 'place')).toBe(true)
  for (const entry of fieldStops) {
    const site = fieldMarker(rider, entry)
    expect(nearby(dropOff(site), markers(free))?.id, entry.name).toBe(site.id)
    expect(new URL(entry.source).protocol).toBe('https:')
    expect(entry.am).toMatch(/[\u1200-\u137f]/)
    expect(new Set(entry.options).size).toBe(3)
  }
})

it('allows any order, pays once per stop and never awards course XP', () => {
  let rider = begin()
  for (const trail of trails) {
    const places = fieldStops.filter(p => p.trail === trail).reverse()
    expect(places).toHaveLength(4)
    for (const entry of places) {
      expect(collectNote(rider, entry, entry.answer)).toBe(rider)
      const here = { ...rider, follow: entry.id, pose: dropOff(fieldMarker(rider, entry)) }
      const past = enter(here, 'assembly')
      expect(collectNote({ ...past, pose: here.pose }, entry, entry.answer).done).toEqual(rider.done)
      expect(collectNote(here, entry, -1)).toBe(here)
      const next = collectNote(here, entry, entry.answer)
      expect(next.earned - here.earned).toBe(remaining(next, trail) ? 6 : 18)
      expect(fidelAward(entry.id)).toBe(0)
      rider = resumeRide({ revision: 'test', state: next }).ride
      expect(rider.done).toContain(entry.id)
      expect(collectNote(rider, entry, entry.answer)).toBe(rider)
      expect(objective(rider, markers(rider))?.done).toBe(true)
    }
    expect(remaining(rider, trail)).toBeUndefined()
  }
  expect(collected(rider)).toHaveLength(16)
  expect(rider.earned).toBe(144)
})

describe.each(['aerial', 'street'])('%s city walks', view => {
  const blocks = view === 'street' ? makeCity().blocks : cityScene().blocks
  for (const trail of trails) it('guides every leg of ' + trail + ' and faces the landmark', () => {
    const entries = fieldStops.filter(e => e.trail === trail)
    const input = controls()
    for (const direction of [1, -1]) {
      if (direction === -1) entries.reverse()
      for (const [i, entry] of entries.entries()) {
        const s = begin()
        s.mode = direction === 1 ? 'walk' : 'bike'
        s.follow = entry.id
        s.pose = dropOff(fieldMarker(s, entries.at(i - 1)!))
        const sites = markers(s)
        const goal = objective(s, sites)!
        const drive = createDrive({ blocks, draw() {}, dispose() {} }, s, true)
        expect(walkable(s.pose, blocks, cityLimit, .66)).toBe(true)
        expect(walkable(goal, blocks, cityLimit, .66)).toBe(true)
        expect(drive.guide(goal), entry.name).toBe(true)
        for (let n = 0; n < 4500; n++) if (drive.tick(s, sites, input, .08)) break
        const pose = drive.pose()
        expect(distance(goal, pose), entry.name).toBeLessThan(2.9)
        expect(nearby(pose, sites)?.id).toBe(goal.id)
        expect(wrap(pose.heading - angle(pose, entry.building))).toBeCloseTo(0)
        expect(collectNote({ ...s, pose }, entry, entry.answer).done).toContain(entry.id)
      }
    }
  })
})
