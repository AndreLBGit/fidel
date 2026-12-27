import { describe, expect, it } from 'vitest'
import { Box3, Frustum, Matrix4, Mesh, PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { followCamera } from '../../src/app/addis/camera'
import { cityLimit, corners, departure, islandRadius, mainLine, offset, roads, roundabouts, streetAt, type Frame } from '../../src/app/addis/city-plan'
import { extent, overlaps } from '../../src/app/addis/footprints'
import { groundAt, heightAt } from '../../src/app/addis/terrain'
import { makeCity } from '../../src/app/addis/city'
import { platformSigns, uv, type Tile } from '../../src/app/addis/city-atlas'
import { buildings, home } from '../../src/app/addis/city-layout'
import { shops } from '../../src/app/addis/city-windows'
import { begin } from '../../src/app/addis/journey'
import { angle, markers, still, walkable } from '../../src/app/addis/navigation'
import { memories, residents } from '../../src/app/addis/stories'

const city = makeCity()
const { root, blocks } = city
root.updateMatrixWorld()
const meshes: Mesh[] = []
root.traverseVisible(object => {
  if (object instanceof Mesh) meshes.push(object)
})
function world(frame: Frame, x: number, y: number, z: number) {
  const pos = offset(frame, x, z)
  return new Vector3(pos.x, y + groundAt(pos), pos.z)
}
const hits = (from: Vector3, direction: Vector3) =>
  new Raycaster(from, direction.normalize()).intersectObjects<Mesh>(meshes, false)

describe('Addis Ababa', () => {
  it('keeps 20 m corridors clear except for the two surveyed traffic islands', () => {
    const corridors = roads.map(r => ({ ...offset(r, 0, r.length / 2), w: 20, d: r.length, axis: r }))
    for (const b of blocks) {
      const { w, d } = extent(b)
      expect(Math.min(b.w, b.d)).toBeGreaterThan(0)
      expect(Math.max(Math.abs(b.x) + w / 2, Math.abs(b.z) + d / 2)).toBeLessThanOrEqual(cityLimit + 4)
      if (roundabouts.some(circle => circle.x === b.x && circle.z === b.z &&
        Math.hypot(w, d) / 2 <= islandRadius)) continue
      if (corridors.some(r => overlaps(r, b))) throw Error(`Blocked corridor at ${b.x}, ${b.z}`)
    }
  })

  it('lets a cyclist reach each forecourt and pass through the market and a midblock shortcut', () => {
    const { edna, hall, museum, station, piazza, skylight, merkato } = corners
    function route(frame: Frame, x1: number, z1: number, x2: number, z2: number) {
      const run = { ...offset(frame, (x1 + x2) / 2, (z1 + z2) / 2), w: Math.abs(x2 - x1), d: Math.abs(z2 - z1), axis: frame }
      return blocks.filter(b => overlaps(run, b, .55))
    }
    expect(route(edna, -6.6, 57, -6.6, 0)).toEqual([])
    expect(route(edna, 0, 23.8, -14.5, 23.8)).toEqual([])
    expect(route(edna, 0, 23.8, -30, 23.8)).not.toEqual([])
    expect(route(hall, 0, 0, 13, 0)).toEqual([])
    expect(route(piazza, 0, 24, 13, 24)).toEqual([])
    expect(route(merkato, 19.5, 3, 19.5, 51)).toEqual([])
    expect(route(museum, 0, 65, 13, 65)).toEqual([])
    expect(route(station, -7, 0, -7, 17)).toEqual([])
    expect(route(skylight, 30, 0, 30, 16)).toEqual([])
    expect(route(edna, -14.9, 19, -14.9, 35)).toEqual([])
  })

  it('places actual pavement within 4 cm of the rider and the railway above 6 m', () => {
    for (const road of roads) {
      const point = world(road, 6.6, 2, road.length / 2)
      const hit = hits(point, new Vector3(0, -1, 0))[0]!
      expect(Math.abs(hit.point.y - groundAt(point)), road.streetName).toBeLessThan(.04)
    }
    for (const track of mainLine) {
      const hit = hits(world(track, 0, 2, track.length / 2), new Vector3(0, 1, 0))[0]!
      expect(hit.point.y - groundAt(hit.point)).toBeGreaterThanOrEqual(6)
      expect(hit.point.y - groundAt(hit.point)).toBeLessThan(9)
    }
  })

  it('leaves a line of sight to the Edna Mall sign from behind the rider', () => {
    const eye = world(corners.edna, -6.60, 3.6, 63.00)
    const sign = world(corners.edna, -11.30, 5.78, 35.38)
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
    const opening = world(corners.edna, -6.6, 2.55, 9.8)
    for (const x of [-13.5, -11.3, -9.1]) sees(opening, world(corners.edna, x, 5.78, 35.12), 'edna')
    const approach = world(corners.edna, -6.60, 2.55, 62.20)
    sees(approach, world(corners.edna, -14.14, 3.81, 47.98), 'jebena')
    sees(approach, world(corners.edna, -15.35, 1.89, 44.96), 'coffeeWindow')
    sees(world(corners.edna, -9.00, 1.7, 26.00), world(corners.edna, -16.00, 2, 26.00), 'store')
  })

  it('keeps every shop sign and display separate from the street textures', () => {
    const tiles: Tile[] = [...platformSigns, 'arat', 'sidist', 'churchill', 'megenagna', 'africa', ...shops, ...shops.map(name => `${name}Window` as const),
      'store', 'doors', 'jebena', 'woven', 'pavers', 'cycle', 'bikeLane', 'clock', 'asphalt',
      'yard', 'porch', 'tin', 'bark', 'arch', 'windows', 'glass', 'curb', 'rustStripe', 'jadeStripe', 'goldStripe']
    for (const [i, tile] of tiles.entries()) {
      const [l, b, r, t] = uv(tile)
      expect(l >= 0 && l < r && r <= 1 && b >= 0 && b < t && t <= 1, tile).toBe(true)
      for (const other of tiles.slice(0, i)) {
        const [x, y, right, top] = uv(other)
        expect(l >= right || r <= x || b >= top || t <= y, `${tile} overlaps ${other}`).toBe(true)
      }
    }
  })

  it('sets roof pitches and skyline haze relative to the ground at each home', () => {
    const homes = buildings.filter(lot => lot.kind === 'house' && home(lot).pitched)
    const line = homes.sort((a, b) => groundAt(a) - groundAt(b))
    expect(groundAt(line.at(-1)!) - groundAt(line[0]!)).toBeGreaterThan(20)
    for (const lot of [line[0]!, line.at(-1)!]) {
      const ridge = hits(world(lot, 0, 42, 0), new Vector3(0, -1, 0))[0]!
      const edge = hits(world(lot, 0, 42, lot.d / 2), new Vector3(0, -1, 0))[0]!
      const rise = (hit: typeof ridge) => hit.point.y - groundAt(hit.point)
      expect(rise(ridge)).toBeGreaterThan(rise(edge) + 1)
      const geo = ridge.object.geometry
      const h = geo.getAttribute('aboveGround')
      const pos = geo.getAttribute('position')
      for (const i of [ridge.face!.a, ridge.face!.b, ridge.face!.c]) {
        const local = pos.getY(i) - heightAt(pos.getX(i), pos.getZ(i))
        expect(Math.abs(h.getX(i) - local)).toBeLessThan(.51)
      }
    }
  })

  it('keeps every contact and radio stop clear of shop displays', () => {
    for (const point of [...residents, ...memories]) {
      expect(walkable(point, blocks, cityLimit, 0.66), point.id).toBe(true)
    }
  })

  it.each([
    { id: 'hana', prop: 'jebena', approach: offset(corners.skylight, 31.25, -9.24), target: world(corners.skylight, 32.81, 1.08, -10.42) },
    { id: 'dawit', prop: 'record sleeve', approach: offset(corners.meskel, -9.12, 36.25), target: world(corners.meskel, -10.8, 1.35, 39.84) },
  ])('shows the $prop beside $id on the guided mobile approach', ({ id, approach, target }) => {
    const stops = markers({ ...begin(), invitations: { [id]: 'friends' } })
    const stop = stops.find(s => s.id === id)!
    const camera = new PerspectiveCamera(68, 412 / 839, .065, 700)
    const heading = angle(approach, stop)
    followCamera(camera, blocks, 'today', false)(still({ ...approach, heading }), heading, 'bike', stops, 0)
    camera.updateMatrixWorld()
    const eye = camera.position
    const face = new Vector3(stop.x, 1.6 + groundAt(stop), stop.z)
    const prop = target.clone().project(camera)
    expect(Math.max(Math.abs(prop.x), Math.abs(prop.y))).toBeLessThan(.9)
    expect(Math.abs(face.clone().project(camera).x - prop.x)).toBeGreaterThan(.22)
    expect(hits(eye, target.clone().sub(eye))[0]!.point.distanceTo(target)).toBeLessThan(.26)
    expect(hits(eye, face.clone().sub(eye))[0]?.distance ?? Infinity).toBeGreaterThan(eye.distanceTo(face))
    expect(walkable(target, blocks, cityLimit, 0)).toBe(false)
    for (const p of [approach, stop]) expect(walkable(p, blocks, cityLimit, .66)).toBe(true)
  })

  it('keeps both stools and the parked bicycle solid off the sidewalk', () => {
    for (const [{ x, z }, height] of [
      [offset(corners.skylight, 31.15, -10.81), .49], [offset(corners.skylight, 33.76, -10.39), .49],
      [offset(corners.meskel, -12.09, 39.62), 1],
    ] as const) {
      const seat = hits(new Vector3(x, heightAt(x, z) + 2, z), new Vector3(0, -1, 0))[0]!
      expect(Math.abs(seat.point.y - heightAt(x, z) - height)).toBeLessThan(.07)
      expect(walkable({ x, z }, blocks, cityLimit, 0)).toBe(false)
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
        const x = position.getX(i), z = position.getZ(i)
        const y = position.getY(i) - heightAt(x, z)
        if (mesh === city.ridge || y <= .04001 || y > 2.20001) continue
        if (Math.abs(x) > cityLimit || Math.abs(z) > cityLimit) continue
        if (roundabouts.some(at => Math.hypot(at.x - x, at.z - z) <= islandRadius + .0001)) continue
        if (streetAt({ x, z }).distance < 10) {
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
    camera.position.copy(world(corners.edna, -6.6, 3.6, 9))
    camera.lookAt(departure.x, 1.3 + groundAt(departure), departure.z)
    camera.updateMatrixWorld()
    const frustum = new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const visible = meshes.filter(mesh => frustum.intersectsObject(mesh))
    expect(visible.length).toBeGreaterThan(0)
    expect(visible.length).toBeLessThan(meshes.length)
  })
})
