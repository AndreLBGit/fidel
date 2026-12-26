import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { makePast } from '../../src/app/addis/past'

const aisle = new THREE.Box3(new THREE.Vector3(-4, .08, -12), new THREE.Vector3(4, 2.1, 25))

function checkAisle(root: THREE.Group) {
  root.updateMatrixWorld()
  const triangle = new THREE.Triangle()
  root.traverseVisible(object => {
    if (!(object instanceof THREE.Mesh)) return
    const geometry: THREE.BufferGeometry = object.geometry
    const position = geometry.getAttribute('position')
    const vertices = [triangle.a, triangle.b, triangle.c]
    for (let i = 0; i < (geometry.index?.count ?? position.count); i++) {
      const p = vertices[i % 3]!.fromBufferAttribute(position, geometry.index?.getX(i) ?? i)
      p.applyMatrix4(object.matrixWorld)
      if (!Number.isFinite(p.x + p.y + p.z)) throw Error(`Invalid vertex on ${object.name}`)
      if (i % 3 === 2 && aisle.intersectsTriangle(triangle)) throw Error(`${object.name} crosses the aisle`)
    }
  })
}

// Frontmost surface when looking north from the interaction point.
function surface(root: THREE.Group, x: number, y: number) {
  root.updateMatrixWorld()
  const ray = new THREE.Raycaster(new THREE.Vector3(x, y, -7), new THREE.Vector3(0, 0, -1))
  return ray.intersectObject(root).find(hit => hit.object.visible)?.point.z ?? -Infinity
}

describe.each(['adwa', 'assembly', 'aksum'] as const)('%s', era => {
  it('leaves the full approach clear in the scenery and collision map', () => {
    const { root, blocks, animate } = makePast(era)
    for (const { x, z, w, d } of blocks) {
      expect(w).toBeGreaterThan(0)
      expect(d).toBeGreaterThan(0)
      expect(Math.abs(x) - w / 2 > 4 || z - d / 2 > 25 || z + d / 2 < -12).toBe(true)
    }
    checkAisle(root)
    animate(45, true)
    animate(50, true)
    checkAisle(root)
    expect(surface(root, 0, 1.6)).toBeGreaterThan(-35)
  })
})

it('hoists the Adwa pennants and keeps them overhead', () => {
  const { root, animate } = makePast('adwa')
  animate(25, false)
  expect(surface(root, -1.7, 2.58)).toBeGreaterThan(-16)
  expect(surface(root, -1.7, 5.41)).toBeLessThan(-16)
  animate(26, true)
  for (const time of [29, 100]) {
    animate(time, true)
    expect(surface(root, -1.7, 2.58)).toBeLessThan(-16)
    expect(surface(root, -1.7, 5.41)).toBeGreaterThan(-16)
  }
})

it('leaves a raised seal on the signed charter', () => {
  const { root, animate } = makePast('assembly')
  const paper = surface(root, 1.04, 2.01)
  expect(paper).toBeCloseTo(-14.4, 1)
  animate(8, true)
  for (const time of [11, 60]) {
    animate(time, true)
    expect(surface(root, 1.04, 2.01)).toBeGreaterThan(paper + .08)
  }
})

it('closes the gap under the last block gradually, then holds it on the stela', () => {
  const { root, animate } = makePast('aksum')
  animate(20, false)
  expect(surface(root, 0, 14)).toBeGreaterThan(-30)
  expect(surface(root, 0, 16)).toBeLessThan(-34)
  expect(surface(root, 0, 18)).toBeLessThan(-34)
  expect(surface(root, 0, 20)).toBeGreaterThan(-30)
  animate(23, true)
  animate(24.6, true)
  expect(surface(root, 0, 18)).toBeGreaterThan(-30)
  expect(surface(root, 0, 16)).toBeLessThan(-34)
  for (const time of [28, 200]) {
    animate(time, true)
    for (let h = 15; h < 24; h += .2) expect(surface(root, 0, h)).toBeGreaterThan(-30)
    expect(surface(root, 0, 24.4)).toBeLessThan(-34)
  }
  animate(201, false)
  expect(surface(root, 0, 16)).toBeLessThan(-34)
})
