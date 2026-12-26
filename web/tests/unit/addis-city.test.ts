import { describe, expect, it } from 'vitest'
import { Box3, Frustum, Matrix4, Mesh, PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { followCamera } from '../../src/app/addis/camera'
import { makeCity } from '../../src/app/addis/city'
import { uv, type Tile } from '../../src/app/addis/city-atlas'
import { shops } from '../../src/app/addis/city-windows'
import { begin } from '../../src/app/addis/journey'
import { angle, markers, still, walkable } from '../../src/app/addis/navigation'
import { memories, residents } from '../../src/app/addis/stories'

const { root, blocks } = makeCity()
root.updateMatrixWorld()
const meshes: Mesh[] = []
root.traverseVisible(object => {
  if (object instanceof Mesh) meshes.push(object)
})
const roads = [-200, -100, 0, 100, 200]
const hits = (from: Vector3, direction: Vector3) =>
  new Raycaster(from, direction.normalize()).intersectObjects(meshes, false)

describe('Addis Ababa', () => {
  it('keeps solid footprints inside the playable district and out of every 20 m corridor', () => {
    for (const { x, z, w, d } of blocks) {
      expect(Math.min(w, d)).toBeGreaterThan(0)
      expect(Math.max(Math.abs(x) + w / 2, Math.abs(z) + d / 2)).toBeLessThanOrEqual(250)
      for (const center of roads) {
        expect(Math.abs(x - center) - w / 2).toBeGreaterThanOrEqual(10)
        expect(Math.abs(z - center) - d / 2).toBeGreaterThanOrEqual(10)
      }
    }
  })

  it('lets a cyclist reach each forecourt and pass through the market and a midblock shortcut', () => {
    function route(x1: number, z1: number, x2: number, z2: number) {
      return blocks.filter(({ x, z, w, d }) =>
        Math.abs(x - (x1 + x2) / 2) < (w + Math.abs(x2 - x1)) / 2 + 0.55 &&
        Math.abs(z - (z1 + z2) / 2) < (d + Math.abs(z2 - z1)) / 2 + 0.55)
    }
    expect(route(106.6, 157, 106.6, 100)).toEqual([])
    expect(route(100, 123.8, 114.5, 123.8)).toEqual([])
    expect(route(100, 123.8, 130, 123.8)).not.toEqual([])
    expect(route(-25, 0, -25, 40)).toEqual([])
    expect(route(-25, 0, -25, 70)).not.toEqual([])
    expect(route(130, -100, 130, -122)).toEqual([])
    expect(route(-135, -100, -135, -116)).toEqual([])
    expect(route(-180.5, -100, -180.5, -148)).toEqual([])
    expect(route(30, -200, 30, -218)).toEqual([])
    expect(route(-130, 100, -130, 84)).toEqual([])
    expect(route(130, 200, 130, 218)).toEqual([])
    expect(route(150, 100, 150, 200)).toEqual([])
  })

  it('places the actual pavement within 4 cm of the rider and the railway above 6 m', () => {
    for (const [x, z] of [[106.6, 157], [0, 0], [-200, -100], [93.4, -249.9],
      [249.9, 6.6], [9, -200], [-25, 40], [29, 0], [-29, 0]] as const) {
      const hit = hits(new Vector3(x, 2, z), new Vector3(0, -1, 0))[0]!
      expect(Math.abs(hit.point.y)).toBeLessThan(0.04)
    }
    for (const x of [-29, 0, 29, 106.6]) {
      const hit = hits(new Vector3(x, 2, 0), new Vector3(0, 1, 0))[0]!
      expect(hit.point.y).toBeGreaterThanOrEqual(6)
      expect(hit.point.y).toBeLessThan(9)
    }
  })

  it('leaves a line of sight to the Edna Mall sign from behind the rider', () => {
    const eye = new Vector3(106.6, 3.6, 163)
    const sign = new Vector3(113.42, 5.78, 135.38)
    const first = hits(eye, sign.clone().sub(eye))[0]!
    expect(first.point.distanceTo(sign)).toBeLessThan(0.05)
  })

  it('shows the coffee shop from the bike lane and a separate mall entrance from the pavement', () => {
    function sees(eye: Vector3, target: Vector3, tile: Tile) {
      const first = hits(eye, target.sub(eye))[0]!
      const [left, bottom, right, top] = uv(tile)
      expect(first.uv?.x, tile).toBeGreaterThan(left)
      expect(first.uv?.x, tile).toBeLessThan(right)
      expect(first.uv?.y, tile).toBeGreaterThan(bottom)
      expect(first.uv?.y, tile).toBeLessThan(top)
    }
    const approach = new Vector3(106.6, 2.55, 162.2)
    sees(approach, new Vector3(114.14, 3.81, 147.98), 'jebena')
    sees(approach, new Vector3(115.35, 1.89, 144.96), 'coffeeWindow')
    sees(new Vector3(109, 1.7, 126), new Vector3(116, 2, 126), 'store')
  })

  it('keeps every shop sign and display separate from the street textures', () => {
    const tiles: Tile[] = [...shops, ...shops.map(name => `${name}Window` as const),
      'store', 'doors', 'jebena', 'woven', 'pavers', 'cycle', 'bikeLane', 'clock', 'asphalt',
      'bark', 'arch', 'windows', 'glass', 'curb', 'rustStripe', 'jadeStripe', 'goldStripe']
    for (const [i, tile] of tiles.entries()) {
      const [l, b, r, t] = uv(tile)
      expect(l >= 0 && l < r && r <= 1 && b >= 0 && b < t && t <= 1, tile).toBe(true)
      for (const other of tiles.slice(0, i)) {
        const [x, y, right, top] = uv(other)
        expect(l >= right || r <= x || b >= top || t <= y, `${tile} overlaps ${other}`).toBe(true)
      }
    }
  })

  it('keeps every contact and radio stop clear of shop displays', () => {
    for (const point of [...residents, ...memories]) {
      expect(walkable(point, blocks, 238, 0.66), point.id).toBe(true)
    }
  })

  it.each([
    { id: 'hana', prop: 'jebena', approach: { x: 131.25, z: 190.76 }, target: new Vector3(132.81, 1.08, 189.58) },
    { id: 'dawit', prop: 'record sleeve', approach: { x: -9.12, z: 36.25 }, target: new Vector3(-10.8, 1.35, 39.84) },
  ])('shows the $prop beside $id on the guided mobile approach', ({ id, approach, target }) => {
    const stops = markers({ ...begin(), invitations: { [id]: 'friends' } })
    const stop = stops.find(s => s.id === id)!
    const camera = new PerspectiveCamera(68, 412 / 839, .065, 700)
    const heading = angle(approach, stop)
    followCamera(camera, blocks, 'today', false)(still({ ...approach, heading }), heading, 'bike', stops, 0)
    camera.updateMatrixWorld()
    const eye = camera.position
    const face = new Vector3(stop.x, 1.6, stop.z)
    const prop = target.clone().project(camera)
    expect(Math.max(Math.abs(prop.x), Math.abs(prop.y))).toBeLessThan(.9)
    expect(Math.abs(face.clone().project(camera).x - prop.x)).toBeGreaterThan(.22)
    expect(hits(eye, target.clone().sub(eye))[0]!.point.distanceTo(target)).toBeLessThan(.26)
    expect(hits(eye, face.clone().sub(eye))[0]?.distance ?? Infinity).toBeGreaterThan(eye.distanceTo(face))
    expect(walkable(target, blocks, 238, 0)).toBe(false)
    for (const p of [approach, stop]) expect(walkable(p, blocks, 238, .66)).toBe(true)
  })

  it('keeps both stools and the parked bicycle solid off the sidewalk', () => {
    for (const [x, z, height] of [[131.15, 189.19, .49], [133.76, 189.61, .49], [-12.09, 39.62, 1]] as const) {
      const seat = hits(new Vector3(x, 2, z), new Vector3(0, -1, 0))[0]!
      expect(Math.abs(seat.point.y - height)).toBeLessThan(.07)
      expect(walkable({ x, z }, blocks, 238, 0)).toBe(false)
    }
  })

  it('has finite indexed geometry, with no low obstacles in the street mesh', () => {
    const district = new Box3().setFromObject(root)
    expect(district.max.y).toBeGreaterThan(35)
    expect(district.max.y).toBeLessThan(150)
    for (const mesh of meshes) {
      const geometry = mesh.geometry
      const position = geometry.getAttribute('position')
      for (const attribute of Object.values(geometry.attributes)) {
        expect(attribute.count).toBe(position.count)
        expect(attribute.array.every(Number.isFinite)).toBe(true)
      }
      expect(geometry.index!.count % 3).toBe(0)
      expect(geometry.index!.array.every(index => index < position.count)).toBe(true)
      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) <= 0.04 || position.getY(i) > 2.2) continue
        const x = position.getX(i), z = position.getZ(i)
        if (Math.abs(x) > 250 || Math.abs(z) > 250) continue
        if (roads.some(center => Math.abs(x - center) < 10 || Math.abs(z - center) < 10)) {
          throw new Error(`Low obstruction at ${x}, ${z}`)
        }
      }
    }
  })

  it('fits the draw budget even with all city batches in view', () => {
    let triangles = 0
    for (const mesh of meshes) {
      expect(Array.isArray(mesh.material)).toBe(false)
      if (!Array.isArray(mesh.material) && mesh.material.transparent) expect(mesh.material.forceSinglePass).toBe(true)
      triangles += mesh.geometry.index!.count / 3
    }
    expect(triangles).toBeLessThan(250_000)
    expect(meshes.length).toBeLessThan(150)
    const camera = new PerspectiveCamera(58, 16 / 9, 0.1, 700)
    camera.position.set(106.6, 3.6, 163)
    camera.lookAt(106.6, 1.3, 150)
    camera.updateMatrixWorld()
    const frustum = new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const visible = meshes.filter(mesh => frustum.intersectsObject(mesh))
    expect(visible.length).toBeGreaterThan(0)
    expect(visible.length).toBeLessThan(meshes.length)
  })
})
