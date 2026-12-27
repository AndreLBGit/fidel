import * as T from 'three'
import { heightAt } from './terrain'
import { arrows, markerCount } from './directions'
import type { Point } from './stories'

export function makeTrace(scene: T.Scene) {
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(markerCount * 36), 3)
  const colors = new T.BufferAttribute(new Float32Array(markerCount * 36), 3)
  const dark = new T.Color('#203936'), gold = new T.Color('#ffdf70')
  const indices: number[] = []
  for (let i = 0; i < markerCount * 12; i += 6) {
    indices.push(i, i+1, i+4, i, i+4, i+5, i+1, i+2, i+3, i+1, i+3, i+4)
    const c = i % 12 ? gold : dark
    for (let j = i; j < i + 6; j++) colors.setXYZ(j, c.r, c.g, c.b)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions.setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('color', colors)
  const paint = new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  paint.frustumCulled = false
  paint.visible = false
  scene.add(paint)
  let n = 0
  function marker(x: number, z: number, heading: number) {
    const cos = Math.cos(heading), sin = Math.sin(heading)
    function point(side: number, along: number, h: number) {
      const a = x + side * cos + along * sin, b = z + side * sin - along * cos
      positions.setXYZ(n++, a, heightAt(a, b) + h, b)
    }
    point(-.7, -.06, .064)
    point(0, .58, .064)
    point(.7, -.06, .064)
    point(.7, -.57, .064)
    point(0, .05, .064)
    point(-.7, -.57, .064)
    point(-.62, -.095, .075)
    point(0, .46, .075)
    point(.62, -.095, .075)
    point(.62, -.38, .075)
    point(0, .17, .075)
    point(-.62, -.38, .075)
  }
  return (from: Point, path: readonly Point[]) => {
    n = 0
    arrows(from, path, marker)
    paint.visible = n > 0
    if (!n) return
    positions.needsUpdate = true
    geometry.setDrawRange(0, 2 * n)
  }
}
