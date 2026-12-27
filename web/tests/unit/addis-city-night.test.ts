import {
  Box3, Color, Group, Light, Mesh, Raycaster, ShaderLib, Triangle, Vector3, Vector4,
  type Intersection, type MeshBasicMaterial, type WebGLProgramParametersWithUniforms, type WebGLRenderer,
} from 'three'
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

it.each([
  { time: 'day', root: day.root, haze: 0xd1e3ea },
  { time: 'dusk', root: evening.root, haze: 0xa47b93 },
])('keeps the Cameroon Street skyline distinct from the $time sky fog', ({ root, haze }) => {
  const eye = new Vector3(106.6, 2.55, 162.2)
  const sky = new Color(haze).convertLinearToSRGB()
  function materialAt(x: number, y: number, z: number) {
    const target = new Vector3(x, y, z)
    const ray = new Raycaster(eye, target.clone().sub(eye).normalize())
    const hit = ray.intersectObject<Mesh>(root)[0]!
    expect(hit.point.distanceTo(target)).toBeLessThan(1)
    return hit.object.material as MeshBasicMaterial
  }

  expect(materialAt(104, 44, -344).fog).toBe(false) // Foothill
  expect(materialAt(123, 55.5, -341).fog).toBe(false) // Village
  // Two playable blocks and the outer belt overlap the ridge in the arrival view.
  for (const tower of [materialAt(76, 28, -70), materialAt(84, 31, -215), materialAt(96, 27, -277)]) {
    expect(tower.fog).toBe(true)
    const shader = { ...ShaderLib.basic, uniforms: { ...ShaderLib.basic.uniforms } } as WebGLProgramParametersWithUniforms
    tower.onBeforeCompile(shader, {} as WebGLRenderer)
    const tint = shader.uniforms.skylineFog?.value
    expect(tint).toBeInstanceOf(Color)
    expect(tint.r).toBeLessThan(sky.r - .1)
    expect(tint.g).toBeLessThan(sky.g - .1)
    expect(shader.fragmentShader).toMatch(/gl_FragColor\.rgb\s*=[^;]*skylineFog/)
  }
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
