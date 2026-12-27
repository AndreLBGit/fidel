import { PerspectiveCamera, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { followCamera } from '../../src/app/addis/camera'
import { begin } from '../../src/app/addis/journey'
import { markers, still } from '../../src/app/addis/navigation'
import { corners, local, offset, streetAt } from '../../src/app/addis/city-plan'
import { makeSidewalks, walkerCount } from '../../src/app/addis/sidewalks'
import { groundAt } from '../../src/app/addis/terrain'
import { distance, start } from '../../src/app/addis/stories'

const sites = markers(begin())
const { x: firstLane, z: firstMetre } = local(corners.edna, start)

it('keeps multiple walkers ahead on Bole even on a phone with reduced motion', () => {
  const sidewalks = makeSidewalks()
  const camera = new PerspectiveCamera(68, 390 / 844, .065, 700)
  const follow = followCamera(camera, [], 'today', true)
  for (const time of [0, 7, 19, 32]) {
    for (let z = firstMetre; z <= firstMetre + 67; z++) {
      const rider = still({ ...start, ...offset(corners.edna, firstLane, z) })
      follow(rider, rider.heading, 'bike', sites, time)
      camera.updateMatrixWorld()
      const pool = sidewalks(time, rider, sites, camera.position)
      const inFrame = pool.filter(w => {
        if (!w || local(corners.edna, w).z <= z) return false
        const p = new Vector3(w.x, 1.4 + groundAt(w), w.z).project(camera)
        return Math.abs(p.x) < 1 && Math.abs(p.y) < 1
      })
      expect(inFrame.length, `z=${z}, t=${time}`).toBeGreaterThanOrEqual(2)
      expect(pool.filter(Boolean).length).toBeGreaterThanOrEqual(8)
      expect(pool.length).toBe(walkerCount)
      if (!time) expect(pool.every(w => !w?.speed)).toBe(true)
    }
  }
})

it('keeps each visible person moving continuously as the rider passes a junction', () => {
  const sidewalks = makeSidewalks()
  const dt = 1 / 30
  let previous = structuredClone(sidewalks(0, start, sites, start))
  let steps = 0
  for (let frame = 1; frame <= 1200; frame++) {
    const z = firstMetre + frame * dt * 3
    const rider = offset(corners.edna, firstLane, z)
    const pool = sidewalks(frame * dt, rider, sites, offset(corners.edna, firstLane, z - 5))
    for (const [i, person] of pool.entries()) {
      const before = previous[i]
      if (!person || !before) continue
      if (distance(person, before) > 1.6 * dt) throw new Error('A visible walker jumped')
      if (!person.speed || !before.speed) continue
      const dx = person.x - before.x, dz = person.z - before.z
      const advance = dx * Math.sin(person.heading) - dz * Math.cos(person.heading)
      if (Math.abs(advance - person.speed * dt) > .001) throw new Error('Walker slid backwards')
      steps++
    }
    previous = structuredClone(pool)
  }
  expect(steps).toBeGreaterThan(8000)
})

it('lets a rider cross the pavement without a walker jumping across the bike', () => {
  const sidewalks = makeSidewalks()
  const pool = sidewalks(0, start, sites, start)
  const side = Math.sign(firstLane)
  const slot = pool.findIndex(w => w && local(corners.edna, w).x * side > 8 && local(corners.edna, w).x * side < 10 &&
    Math.abs(local(corners.edna, w).z - firstMetre) < 15)
  const { z } = local(corners.edna, pool[slot]!)
  let previous = { ...pool[slot]! }
  for (let x = Math.abs(firstLane); x <= 12; x += .05) {
    const rider = offset(corners.edna, x * side, z)
    const person = sidewalks(0, rider, sites, rider)[slot]!
    expect(distance(person, rider)).toBeGreaterThanOrEqual(.74)
    expect(distance(person, previous)).toBeLessThan(.15)
    previous = { ...person }
  }
})

it('leaves the junctions, street furniture, residents and other walkers clear', () => {
  const sidewalks = makeSidewalks()
  for (const site of sites) {
    const rider = { x: site.x, z: site.z + 5 }
    for (let time = 0; time < 30; time += .25) {
      const pool = sidewalks(time, rider, sites, site)
      for (const person of pool) {
        if (!person) continue
        const { road, distance: across, along } = streetAt(person)
        if (across < 8 || across > 9.6 || Math.min(along, road.length - along) < 12) throw new Error('Left the sidewalk')
        if (sites.some(p => distance(p, person) < 1.3)) throw new Error('Hit a resident or radio')
        if (distance(person, rider) < .75) throw new Error('Hit the rider')
        if (pool.some(p => p && p !== person && distance(person, p) < .9)) throw new Error('Crowd collision')
      }
    }
  }
})
