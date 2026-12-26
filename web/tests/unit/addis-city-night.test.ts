import { Box3, Group, Light, Mesh, Raycaster, Triangle, Vector3, Vector4, type Intersection } from 'three'
import { expect, it } from 'vitest'
import { makeCity } from '../../src/app/addis/city'
import { uv, type Tile } from '../../src/app/addis/city-atlas'

const day = makeCity()
const evening = makeCity(true)

function tint(hit: Intersection<Mesh>) {
  const { a, b, c } = hit.face!
  const colors = hit.object.geometry.getAttribute('color')
  return Triangle.getInterpolatedAttribute(colors, a, b, c, hit.barycoord!, new Vector4())
}

it('preserves the seeded layout and collision boundaries after dark', () => {
  expect(evening.blocks).toEqual(day.blocks)
  expect(new Box3().setFromObject(evening.root)).toEqual(new Box3().setFromObject(day.root))
})

it('keeps the flower shop sign and display bright from the cycle lane as the asphalt cools', () => {
  function sample(root: Group, eye: Vector3, direction: Vector3, tile: Tile) {
    const hit = new Raycaster(eye, direction.normalize()).intersectObject<Mesh>(root)[0]!
    const [left, bottom, right, top] = uv(tile)
    const { x, y } = hit.uv!
    expect(x > left && x < right && y > bottom && y < top, tile).toBe(true)
    return tint(hit)
  }
  const road = (root: Group) => sample(root, new Vector3(2, 1, -27), new Vector3(0, -1, 0), 'asphalt')
  const dusk = road(evening.root)
  expect(dusk.x).toBeLessThan(road(day.root).x / 2)
  expect(dusk.z).toBeGreaterThan(dusk.x)
  const sign = sample(evening.root, new Vector3(21, 2, -6), new Vector3(0, 2, -8.5), 'flowers')
  const window = sample(evening.root, new Vector3(19, 1.7, -6), new Vector3(0, 0, -1), 'flowersWindow')
  expect(Math.min(sign.x, sign.y, sign.z)).toBeGreaterThan(0.95)
  expect(Math.min(window.x, window.y, window.z)).toBeGreaterThan(0.8)
})

it('fades warm lamplight from the crossing through the bike lane toward the road centre', () => {
  function lightAt(root: Group, x: number) {
    const ray = new Raycaster(new Vector3(x, 1, -10.59), new Vector3(0, -1, 0))
    let opacity = 0
    for (const hit of ray.intersectObject<Mesh>(root)) {
      const material = hit.object.material
      if (Array.isArray(material) || !material.transparent) break
      const light = tint(hit)
      if (light.x > light.y && light.y > light.z) opacity += (1 - opacity) * light.w
    }
    return opacity
  }
  expect(lightAt(day.root, 6.6)).toBe(0)
  const lane = lightAt(evening.root, 6.6)
  expect(lane).toBeGreaterThan(0.2)
  expect(lightAt(evening.root, 7.94)).toBeGreaterThan(lane)
  expect(lightAt(evening.root, 3.5)).toBeLessThan(lane)
  expect(lightAt(evening.root, 0.2)).toBe(0)
})

it('fits the city triangle budget with no extra batches or live lights', () => {
  let triangles = 0
  const materials = new Set()
  evening.root.traverse(object => {
    expect(object).not.toBeInstanceOf(Light)
    if (!(object instanceof Mesh)) return
    expect(Array.isArray(object.material)).toBe(false)
    if (object.material.transparent) expect(object.material.forceSinglePass).toBe(true)
    materials.add(object.material)
    triangles += object.geometry.index!.count / 3
  })
  expect(evening.root.children).toHaveLength(day.root.children.length)
  expect(materials.size).toBeLessThanOrEqual(3)
  expect(triangles).toBeLessThan(250_000)
})
