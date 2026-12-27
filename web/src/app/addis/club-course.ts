import * as T from 'three'
import type { ClubFrame } from './open-streets'
import { heightAt } from './terrain'

export function clubCourse() {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 180)
  const frame = new T.Object3D()
  const color = new T.Color()
  mesh.frustumCulled = false
  let previous: number | undefined
  const green = 0x1c7169, amber = 0xffbc3e, ink = 0x213246, ivory = 0xfff3ce
  function mark(pos: ClubFrame['start'], x: number, y: number, z: number, w: number, h: number, d: number, paint: number) {
    const a = pos.x + x * Math.cos(pos.heading) + z * Math.sin(pos.heading)
    const b = pos.z + x * Math.sin(pos.heading) - z * Math.cos(pos.heading)
    frame.position.set(a, heightAt(a, b) + y, b)
    frame.rotation.y = -pos.heading
    frame.scale.set(w, h, d)
    frame.updateMatrix()
    mesh.setColorAt(mesh.count, color.setHex(paint))
    mesh.setMatrixAt(mesh.count++, frame.matrix)
  }
  function show(club?: ClubFrame) {
    mesh.visible = !!club
    if (!club || previous === club.start.x) return
    previous = club.start.x
    mesh.count = 0
    for (const line of [club.start, club.finish]) {
      for (let i = -10; i < 10; i++) for (let j = 0; j < 2; j++)
        mark(line, (i + .5) * .54, .04, j * .54, .545, .022, .545, (i + j) % 2 ? ink : ivory)
      for (const side of [-1, 1]) {
        mark(line, side * 5.61, 1.85, 0, .36, 3.72, .36, green)
        mark(line, side * 5.61, .4, 0, .7, .8, .7, amber)
        for (let i = 0; i < 6; i++) mark(line, side * 5.61, 1.1 + i * .44, 0, .37, .15, .37, ivory)
      }
      mark(line, 0, 3.92, 0, 11.6, .56, .37, green)
      for (let i = 0; i < 21; i++) {
        const tall = i % 2 === 1
        const h = tall ? .54 : .37
        mark(line, (i - 10) * .53, 3.69 - h / 2, .18, .4, h, .075, [0xf76645, amber, ivory, 0x41c4cd][i % 4]!)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor!.needsUpdate = true
  }
  return { mesh, show }
}
