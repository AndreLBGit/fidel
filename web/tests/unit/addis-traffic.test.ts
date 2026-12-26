import * as THREE from 'three'
import { expect, it } from 'vitest'
import { makeTraffic, makeTrain } from '../../src/app/addis/traffic'
import { makeFleet } from '../../src/app/addis/traffic-engine'
import { walkable, type Block } from '../../src/app/addis/navigation'
import { start } from '../../src/app/addis/stories'

function overlaps(a: Block, b: Block) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2
}

it('keeps the bike lane open while a minibus pulls away from Cameroon Street', () => {
  const { cars, advance } = makeFleet()
  const bus = cars.find(c => c.model === 'minibus' && c.block.x === 103.5 && c.block.z > 140 && c.block.z < 152)!
  const before = bus.block.z
  advance(2, start)
  expect(bus.block.z).toBeLessThan(before)
  const footprints = cars.map(c => c.block)
  for (let z = start.z; z >= 115; z--) {
    expect(walkable({ x: start.x, z }, footprints, 238)).toBe(true)
  }
})

it('leaves space for a saved ride that resumes inside a traffic lane', () => {
  const { cars, advance } = makeFleet()
  const saved = { x: 103.5, z: 146 }
  const blocks = cars.map(c => c.block)
  advance(0, saved)
  expect(walkable(saved, blocks, 238)).toBe(true)
  advance(4, saved)
  expect(walkable(saved, blocks, 238)).toBe(true)
})

it('brakes for a cyclist in the lane and resumes when the cyclist pulls aside', () => {
  const { cars, advance } = makeFleet()
  const rider = { x: 103.5, z: 130 }
  const minibus = cars.find(c => c.block.x === rider.x && c.block.z > 140 && c.block.z < 152)!
  const blocks = cars.map(c => c.block)
  for (let t = 0; t <= 20; t++) {
    advance(t, rider)
    expect(walkable(rider, blocks, 238)).toBe(true)
  }
  expect(minibus.speed).toBe(0)
  expect(minibus.block.z - minibus.block.d / 2 - rider.z).toBeGreaterThan(1)
  advance(23, start)
  expect(minibus.block.z).toBeLessThan(rider.z)
})

it('keeps right, stops for cross traffic and clears the junction even after a rider holds it up', () => {
  const { cars, advance } = makeFleet()
  const blocks = cars.map(c => c.block)
  const rider = { x: 103.5, z: 103.5 }
  const crossed = new Set<string>()
  const queued = new Set<string>()
  let wrapped = false
  for (let tick = 1; tick <= 1800; tick++) {
    const point = tick <= 400 ? rider : start
    const previous = blocks.map(b => b.w > b.d ? b.x : b.z)
    advance(tick / 10, point)
    if (!walkable(point, blocks, 238)) throw new Error('Traffic hit the cyclist')
    for (const [index, b] of blocks.entries()) {
      if (Math.abs(b.x) > 250 || Math.abs(b.z) > 250) throw new Error('Traffic left the city')
      const eastWest = b.w > b.d
      const road = eastWest ? b.z : b.x
      const offset = road - Math.round(road / 100) * 100
      if (Math.abs(offset) !== 3.5 || Math.min(b.w, b.d) / 2 + 3.5 >= 6.6) throw new Error('Blocked bike lane')
      const position = eastWest ? b.x : b.z
      const delta = (position - previous[index]!) * Math.sign(eastWest ? offset : -offset)
      if (delta < -499) wrapped = true
      else if (delta < 0 || delta > 1) throw new Error('Vehicle went the wrong way')
      const axis = eastWest ? 'x' : 'z'
      if (delta === 0 && Math.abs(position) < 17) queued.add(axis)
      if (tick > 400 && Math.abs(position - 100) < 1 && road === 103.5 && delta > 0) crossed.add(axis)
      for (let j = index + 1; j < blocks.length; j++) {
        if (overlaps(b, blocks[j]!)) throw new Error(`Vehicles overlapped at ${b.x}, ${b.z}`)
      }
    }
  }
  expect(wrapped).toBe(true)
  expect(queued).toEqual(new Set(['x', 'z']))
  expect(crossed).toEqual(new Set(['x', 'z']))
})

it('updates the same nearby collision list with the visible vehicles', () => {
  const scene = makeTraffic()
  const { vehicles } = scene
  const van = vehicles.find(b => b.x === 103.5 && b.z > 140 && b.z < 152)!
  const before = van.z
  scene.animate(1, start)
  expect(van.z).toBeLessThan(before)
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
    expect(centers.some(p => p.y === 0 && Math.abs(p.x - b.x) < 0.001 && Math.abs(p.z - b.z) < 0.001)).toBe(true)
  }
  scene.animate(1, { x: -155, z: -103.5 })
  expect(scene.vehicles).toBe(vehicles)
  expect(vehicles).not.toContain(van)
  expect(vehicles.length).toBeGreaterThan(0)
  expect(vehicles.every(b => Math.hypot(b.x + 155, b.z + 103.5) < 50)).toBe(true)
})

it('runs the train east and west on the parent’s rail height and within the map', () => {
  const { root, animate } = makeTrain()
  root.position.y = 6.5
  const bounds = new THREE.Box3()
  const positions = []
  for (let time = 0; time <= 120; time += 5) {
    animate(time)
    bounds.setFromObject(root, true)
    expect(bounds.min.y).toBeCloseTo(6.5)
    expect(bounds.max.y).toBeGreaterThan(9)
    expect(bounds.min.z).toBeCloseTo(-bounds.max.z)
    expect(bounds.max.z).toBeLessThan(1.6)
    expect(bounds.min.x).toBeGreaterThan(-250)
    expect(bounds.max.x).toBeLessThan(250)
    positions.push(bounds.getCenter(new THREE.Vector3()).x)
  }
  expect(Math.max(...positions)).toBeGreaterThan(200)
  expect(Math.min(...positions)).toBeLessThan(-200)
})
