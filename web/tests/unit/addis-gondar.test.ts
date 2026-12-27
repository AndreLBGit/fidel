import { Mesh, PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { gondar, gondarCamera } from '../../src/app/addis/past-gondar'
import { Stage } from '../../src/app/addis/past-geometry'

const stage = new Stage()
const animate = gondar(stage)
stage.finish()
const witnesses = [[-5, 6], [5, 6], [-4, -10], [4, -10]] as const

it('keeps the courtyard, field desk and witnesses clear', () => {
  for (const { x, z, w, d } of stage.blocks) {
    expect(Math.abs(x) - w / 2 > 4 || z + d / 2 < -12).toBe(true)
    for (const [u, v] of [...witnesses, [-10, 7], [-11.68, 7]] as const) {
      expect(Math.abs(x - u) > w / 2 + .8 || Math.abs(z - v) > d / 2 + .8).toBe(true)
    }
  }
  const meshes = stage.root.children.filter(child => child instanceof Mesh)
  expect(meshes.length).toBeLessThanOrEqual(4)
  for (const mesh of meshes) expect(mesh.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
})

it('builds the gallery, towers and keep in stages, then holds and rewinds', () => {
  function hits(seconds: number) {
    animate(20, seconds)
    stage.root.updateMatrixWorld()
    return [[0, 1.6], [0, 8], [8, 12], [-2, 18]].map(([x, y]) => {
      const ray = new Raycaster(new Vector3(x, y, -7), new Vector3(0, 0, -1), 0, 22)
      return ray.intersectObject(stage.root).some(hit => hit.object.visible)
    })
  }
  expect(hits(0)).toEqual([true, false, false, false])
  expect(hits(1.4)).toEqual([true, true, false, false])
  expect(hits(2.6)).toEqual([true, true, true, false])
  expect(hits(4)).toEqual([true, true, true, true])
  expect(hits(20)).toEqual(hits(4))
  expect(hits(0)).toEqual([true, false, false, false])
})

it.each([[360, 800], [390, 740], [1280, 720]])('frames the witnesses and skyline at %i × %i', (w, h) => {
  const camera = new PerspectiveCamera(w < h ? 68 : 55, w / h, .065, 700)
  for (const t of [0, 2.5, 3.8, 4.5]) {
    gondarCamera(camera, t)
    camera.updateMatrixWorld()
    for (const [x, z] of witnesses) {
      const head = new Vector3(x, 1.6, z).project(camera)
      expect(Math.abs(head.x)).toBeLessThan(.95)
      expect(Math.abs(head.y)).toBeLessThan(.6)
    }
    if (t < 3.8) continue
    const top = new Vector3(-2, 19.6, -20.7).project(camera)
    expect(top.y).toBeGreaterThan(.5)
    expect(top.y).toBeLessThan(.8)
    for (const x of [-10.68, 10.68]) expect(Math.abs(new Vector3(x, 0, -17).project(camera).x)).toBeLessThan(.94)
  }
  const last = camera.matrixWorld.clone()
  gondarCamera(camera, 30)
  camera.updateMatrixWorld()
  expect(camera.matrixWorld).toEqual(last)
})
