import * as THREE from 'three'
import { expect, it } from 'vitest'
import { cityLimit, corners, local, mainLine, offset, roads, streetAt } from '../../src/app/addis/city-plan'
import { overlaps, type Block } from '../../src/app/addis/footprints'
import { groundAt } from '../../src/app/addis/terrain'
import { makeTraffic, makeTrain } from '../../src/app/addis/traffic'
import { signals, lightColors, signalAt, lightHeight } from '../../src/app/addis/signals'
import { makeFleet } from '../../src/app/addis/traffic-engine'
import { walkable } from '../../src/app/addis/navigation'
import { distance, start } from '../../src/app/addis/stories'

const bole = (p: Block) => local(corners.edna, p)
const startingBus = (p: Block) => Math.abs(bole(p).x - 3.5) < .01 && Math.abs(bole(p).z - 46) < .01

it('keeps the bike lane open while a minibus pulls away from Cameroon Street', () => {
  const { cars, advance } = makeFleet()
  const bus = cars.find(c => c.model === 'minibus' && startingBus(c.block))!
  const before = bole(bus.block).z
  advance(2, start)
  expect(bole(bus.block).z).toBeLessThan(before)
  const footprints = cars.map(c => c.block)
  for (let z = 57; z >= 15; z--) {
    expect(walkable(offset(corners.edna, 6.6, z), footprints, cityLimit)).toBe(true)
  }
})

it('leaves space for a saved ride that resumes inside a traffic lane', () => {
  const { cars, advance } = makeFleet()
  const saved = offset(corners.edna, 3.5, 46)
  const blocks = cars.map(c => c.block)
  expect(walkable(saved, blocks, cityLimit)).toBe(false)
  advance(0, saved)
  expect(walkable(saved, blocks, cityLimit)).toBe(true)
  advance(4, saved)
  expect(walkable(saved, blocks, cityLimit)).toBe(true)
})

it('brakes for a cyclist in the lane and resumes when the cyclist pulls aside', () => {
  const { cars, advance } = makeFleet()
  const rider = offset(corners.edna, 3.5, 30)
  const minibus = cars.find(c => startingBus(c.block))!
  const blocks = cars.map(c => c.block)
  for (let t = 0; t <= 20; t++) {
    advance(t, rider)
    expect(walkable(rider, blocks, cityLimit)).toBe(true)
  }
  expect(minibus.speed).toBeCloseTo(0)
  expect(bole(minibus.block).z - minibus.block.d / 2 - 30).toBeGreaterThan(1)
  const stopped = bole(minibus.block).z
  advance(23, start)
  expect(bole(minibus.block).z).toBeLessThan(stopped - 5)
  expect(minibus.speed).toBeGreaterThan(0)
  advance(24, start)
  expect(bole(minibus.block).z).toBeLessThan(30)
})

it('keeps right, yields to a rider and clears junctions without teleporting or colliding', () => {
  const { cars, advance } = makeFleet()
  const blocks = cars.map(c => c.block)
  const rider = offset(corners.edna, 3.5, 3.5)
  const crossed = new Set<string>()
  const queued = new Set<number>()
  const previous = blocks.map(b => ({ x: b.x, z: b.z }))
  let resumed = false
  for (let tick = 1; tick <= 1800; tick++) {
    const point = tick <= 400 ? rider : start
    advance(tick / 10, point)
    if (!walkable(point, blocks, cityLimit)) throw new Error('Traffic hit the cyclist')
    for (const [index, b] of blocks.entries()) {
      const car = cars[index]!
      const before = previous[index]!
      const step = distance(before, b)
      if (Math.abs(b.x) > cityLimit || Math.abs(b.z) > cityLimit) throw new Error('Traffic left the city')
      const segment = car.lane.segments[car.index]!
      if (step > .91 || ((b.x - before.x) * b.axis!.sin + (b.z - before.z) * b.axis!.cos) < -.001) {
        throw new Error('Vehicle jumped or travelled backwards')
      }
      if (tick % 15 === 0 && segment.length > 16) {
        const street = streetAt(b)
        if (street.along > 17 && street.along < street.road.length - 17) {
          const aligned = street.road.sin * b.axis!.sin + street.road.cos * b.axis!.cos
          if (Math.abs(aligned) > .999 && Math.abs(street.across + 3.5 * aligned) > .01) throw Error('Wrong lane')
          if (street.distance + b.w / 2 >= 6.6) throw Error('Blocked bike path')
          if (step === 0) queued.add(index)
          if (step > .1) crossed.add(street.road.streetName)
        }
      }
      if (tick > 400 && distance(b, rider) < 4 && step > .1) resumed = true
      before.x = b.x
      before.z = b.z
      for (let j = index + 1; j < blocks.length; j++) {
        if (overlaps(b, blocks[j]!)) throw new Error(`Vehicles overlapped at ${b.x}, ${b.z}`)
      }
    }
  }
  expect(queued.size).toBeGreaterThan(5)
  expect(resumed).toBe(true)
  expect(crossed.size).toBeGreaterThan(10)
  expect(cars.filter(c => c.speed > 1).length).toBeGreaterThan(cars.length / 3)
})

it('keeps traffic flowing for ten simulated minutes at the busiest crossing', () => {
  const { cars, advance } = makeFleet()
  for (let time = 0; time <= 600; time += 5) advance(time, start)
  const moving = cars.filter(c => c.speed > 1)
  expect(moving.length).toBeGreaterThan(cars.length / 3)
  expect(cars.every(c => -c.roll > 180)).toBe(true)
  expect(roads.some(r => r.streetName === 'Churchill Avenue' && moving.some(c => streetAt(c.block).road === r))).toBe(true)
})

it.each([-6.6, 6.6])('allows traffic past riders waiting in either bike lane at uneven frame intervals (%s)', x => {
  const { cars, advance } = makeFleet()
  const point = offset(corners.edna, x, x < 0 ? 11 : 18)
  const blocks = cars.map(c => c.block)
  const passing = new Set()
  const intervals = [.022, .017, .055, .034, .09]
  let time = 0
  for (let i = 0; i < 1800; i++) {
    time += intervals[i % intervals.length]!
    advance(time, point)
    if (!walkable(point, blocks, cityLimit)) throw Error('Traffic entered the bicycle lane')
    for (const car of cars) if (distance(car.block, corners.edna) < 6) passing.add(car)
  }
  expect(passing.size).toBeGreaterThan(5)
})

it('updates the same nearby collision list with the visible vehicles', () => {
  const scene = makeTraffic()
  const { vehicles } = scene
  const van = vehicles.find(startingBus)!
  const before = bole(van).z
  scene.animate(1, start)
  expect(bole(van).z).toBeLessThan(before)
  expect(vehicles).toContain(van)
  const centers: THREE.Vector3[] = []
  scene.root.traverse(mesh => {
    if (!(mesh instanceof THREE.InstancedMesh)) return
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new THREE.Matrix4()
      mesh.getMatrixAt(i, matrix)
      centers.push(new THREE.Vector3().setFromMatrixPosition(matrix))
    }
  })
  for (const b of vehicles) {
    expect(centers.some(p => Math.abs(p.y - groundAt(b)) < .001 && Math.abs(p.x - b.x) < 0.001 && Math.abs(p.z - b.z) < 0.001)).toBe(true)
  }
  scene.animate(1, { x: -318, z: -103.5 })
  expect(scene.vehicles).toBe(vehicles)
  expect(vehicles).not.toContain(van)
  expect(vehicles.length).toBeGreaterThan(0)
  expect(vehicles.every(b => Math.hypot(b.x + 318, b.z + 103.5) < 50)).toBe(true)
})

it('keeps each carriage on the bending east–west viaduct above its local terrain', () => {
  const { root, animate } = makeTrain()
  root.position.y = 6.5
  const bounds = new THREE.Box3()
  const positions = []
  for (let time = 0; time <= 210; time += 2) {
    animate(time)
    bounds.setFromObject(root, true)
    expect(bounds.max.y - bounds.min.y).toBeGreaterThan(2.5)
    expect(bounds.min.x).toBeGreaterThan(-403)
    expect(bounds.max.x).toBeLessThan(403)
    expect(root.children).toHaveLength(3)
    for (const [i, car] of root.children.entries()) {
      expect(car.getWorldPosition(new THREE.Vector3()).y - groundAt(car.position)).toBeCloseTo(6.5, 5)
      const near = mainLine.some(track => {
        const p = local(track, car.position)
        return p.z >= -1 && p.z <= track.length + 1 && Math.abs(p.x + 1.55) < 1.8
      })
      expect(near, 'Off the track at ' + time).toBe(true)
      if (i) expect(car.position.distanceTo(root.children[i - 1]!.position)).toBeLessThan(12)
    }
    positions.push(bounds.getCenter(new THREE.Vector3()).x)
  }
  expect(Math.max(...positions)).toBeGreaterThan(350)
  expect(Math.min(...positions)).toBeLessThan(-350)
})

it('holds bumpers behind signal lines and opens each crossing on the displayed green', () => {
  const { cars, advance } = makeFleet()
  const seen = new Set()
  const seconds = process.env.FIDEL_ADDIS_SOAK === '1' ? 3600 : 90
  let stopped = 0, entries = 0
  for (let step = 0; step <= seconds * 20; step++) {
    const prior = cars.map(c => c.junction)
    advance(step / 20, start)
    for (const [i, c] of cars.entries()) {
      const entry = c.entry?.signal
      if (prior[i] !== c.junction && c.junction && entry) {
        expect(signalAt((step - 1) / 20, entry.at, entry)).toBe('go')
        seen.add(entry)
        entries++
      }
      const s = c.lane.segments[c.index]!
      if (c.junction === s.crossing || !s.signal || c.speed > .001 || signalAt(step / 20, s.signal.at, s.signal) !== 'stop') continue
      const gap = local(s.signal, c.block).z - c.block.d / 2 - .23
      if (gap < -.001) throw Error('Vehicle beyond red light on ' + s.signal.road.streetName)
      if (gap < 1) stopped++
    }
  }
  expect(stopped).toBeGreaterThan(500)
  expect(seen.size).toBeGreaterThan(45)
  if (seconds > 90) console.info(`${entries} green entries at ${seen.size} approaches in ${seconds} simulated seconds`)
}, 90_000)

it('renders the red, amber and green lamps on both heads of an approaching signal', () => {
  const scene = makeTraffic()
  const light = signals.find(s => s.road === corners.edna) ?? signals[0]!
  const batch = scene.root.getObjectByName('Crossing lights') as THREE.InstancedMesh
  const arms = scene.root.getObjectByName('Signals') as THREE.InstancedMesh
  const matrix = new THREE.Matrix4()
  const position = new THREE.Vector3()
  for (const t of [0, 5, 9, 10, 19]) {
    scene.animate(t, light)
    expect(batch.count).toBe(arms.count * 2)
    const expected = signals.filter(s => (s.x - light.x) ** 2 + (s.z - light.z) ** 2 <= 92 ** 2)
    expect(arms.count).toBe(expected.length)
    for (const [i, s] of expected.entries()) {
      const active = signalAt(t, s.at, s)
      for (const head of [0, 1]) {
        const tint = new THREE.Color()
        batch.getColorAt(2 * i + head, tint)
        expect(tint.getHexString()).toBe(lightColors[active].slice(1))
        batch.getMatrixAt(2 * i + head, matrix)
        position.setFromMatrixPosition(matrix)
        expect(position.y).toBeCloseTo(groundAt(s) + lightHeight[active] - head * 2.47, 4)
      }
    }
  }
})

it('culls offscreen vehicle instances without removing the matching collision bodies', () => {
  const t = makeTraffic()
  const camera = new THREE.PerspectiveCamera(68, 390 / 844, .065, 700)
  const x = Math.sin(start.heading), z = -Math.cos(start.heading)
  camera.position.set(start.x - x * 5, groundAt(start) + 2.1, start.z - z * 5)
  camera.lookAt(start.x + x * 12, groundAt(start) + 1, start.z + z * 12)
  function count() {
    let n = 0
    t.root.traverse(mesh => {
      if (!(mesh instanceof THREE.InstancedMesh)) return
      n += (mesh.geometry.index?.count ?? mesh.geometry.getAttribute('position').count) * mesh.count / 3
    })
    return n
  }
  t.animate(1, start, camera.position)
  const full = count()
  const vehicles = [...t.vehicles]
  t.animate(1, start, camera.position, camera)
  expect(t.vehicles).toEqual(vehicles)
  expect(count()).toBeLessThan(full * .6)
  expect(count()).toBeGreaterThan(0)
  const forward = count()
  camera.rotateY(Math.PI)
  t.animate(1, start, camera.position, camera)
  expect(count()).not.toEqual(forward)
  expect(t.vehicles).toEqual(vehicles)
})
