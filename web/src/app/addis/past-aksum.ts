import * as THREE from 'three'
import { Batch, Stage, ease, sides, type Point } from './past-geometry'

const stone = 0xb6a187, bevel = 0xe0c8a4, recess = 0x635454, cut = 0x8e7866
const steel = 0x24647a, rail = 0x62a2ad, orange = 0xf88722, dark = 0x273645, ivory = 0xffe8c1
const site = -29, joint = 15.4

function stela(stage: Stage) {
  const base = new Batch(), crown = new Batch()
  // Three stone sections. Carved lintels, recessed windows and projecting beam ends.
  for (const [section, y0, y1, w] of [[base, 0, 7.8, 3.14], [base, 7.8, joint, 2.96], [crown, joint, 22.6, 2.78]] as const) {
    section.box(stone, 0, (y0 + y1) / 2, 0, w, y1 - y0, 1.94)
    section.box(cut, 0, y0 + .034, 0, w + .03, .068, 2)
    for (const s of sides) {
      section.box(bevel, s * (w / 2 - .1), (y0 + y1) / 2, 0, .19, y1 - y0, 2.09)
      section.box(cut, s * (w / 2 - .26), (y0 + y1) / 2, 0, .095, y1 - y0, 2.02)
    }
  }
  for (let i = 0; i < 10; i++) {
    const section = i < 6 ? base : crown
    const y = 4.08 + 1.9 * i, w = 3.1 - .035 * i
    section.box(bevel, 0, y + .11, 0, w, .16, 2.22)
    for (const s of sides) {
      for (const j of [-1, 0, 1]) {
        section.box(cut, j * .68, y + .95, s * .994, .57, 1.12, .09)
        section.box(recess, j * .68, y + .93, s * 1.05, .41, .83, .048)
        section.box(stone, j * .68, y + 1.07, s * 1.1, .42, .085, .07)
        section.box(bevel, j * .68, y + 1.67, s * 1.075, .21, .21, .23)
      }
      const side = i < 2 ? 1.57 : i < 6 ? 1.48 : 1.39
      section.box(cut, s * side, y + .94, 0, .1, 1.11, 1.36)
      for (const t of sides) section.box(recess, s * (side + .056), y + .94, t * .32, .04, .82, .44)
    }
  }
  for (const s of sides) {
    base.box(cut, 0, 2, s * 1.02, 2.24, 3.83, .19)
    base.box(recess, 0, 1.91, s * 1.14, 1.6, 3.06, .12)
    for (const t of sides) {
      base.box(stone, t * .37, 1.91, s * 1.23, .67, 2.83, .08)
      base.box(bevel, t * .94, 2, s * 1.21, .13, 3.1, .13)
      for (const h of [.32, 3.61]) base.box(bevel, t * .94, h, s * 1.26, .31, .31, .27)
    }
    base.box(recess, 0, 1.97, s * 1.31, .5, .25, .16)
    const arch = (i: number): Point => [1.39 * Math.cos(i * Math.PI / 10), 22.6 + 1.4 * Math.sin(i * Math.PI / 10), s * .97]
    for (let i = 0; i < 10; i++) {
      crown.tri(stone, arch(i), arch(i + 1), [0, 22.6, s * .97])
      const [x, y] = arch(i), [u, v] = arch(i + 1)
      crown.quad(bevel, arch(i), arch(i + 1), [u, v, 0], [x, y, 0])
      crown.beam(cut, arch(i), arch(i + 1), .105)
    }
  }

  stage.scenery.place(base, 0, 0, site)
  stage.block(0, site, 3.8, 3.1)
  stage.shadow(0, site, 5.2, 4.1)
  stage.shade.quad(0x3d2b28, [-1.8, .026, site + .9], [1.8, .026, site + .9], [18, .026, site - 10], [15, .026, site - 10])
  return crown
}

function tower(stage: Stage) {
  const rig = stage.scenery
  for (const z of [site - 3, site + 3]) {
    rig.box(steel, 0, 32.29, z, 15, 1.42, .78)
    rig.box(orange, 0, 31.56, z, 15.3, .27, .94)
    for (let j = -6; j < 7; j++) rig.beam(rail, [j, 31.75, z + .43], [j + 1, 32.88, z + .43], .135)
  }
  for (const s of sides) {
    const x = s * 6.1
    stage.block(x, site + .2, 3, 9)
    for (const z of [site - 3, site + 3]) {
      stage.shadow(x, z, 3.6, 3)
      rig.box(cut, x, .25, z, 3, .5, 2.4)
      rig.box(orange, x, .6, z, 2.5, .22, 2)
      for (const t of sides) rig.box(steel, x + t * .86, 16.4, z, .31, 31.6, .42)
      for (let j = 0; j < 10; j++) {
        const y = .75 + j * 3.12
        rig.box(rail, x, y, z, 1.9, .18, .43)
        for (const t of sides) rig.beam(steel, [x + t * .86, y, z], [x - t * .86, y + 3.12, z], .13)
        if (z > site) {
          const u = x + (j % 2 ? .86 : -.86)
          rig.beam(rail, [u, y, z], [u, y + 3.12, z - 6], .23)
          rig.box(steel, x, y, z - 3, 1.96, .18, 6)
        }
      }
      const foot = [x + s * 7, .38, z + 7] as const
      rig.box(cut, foot[0], .34, foot[2], 1.5, .68, 1.28)
      rig.beam(dark, [...foot], [x, 30.9, z], .065)
      stage.block(foot[0], foot[2], 1.5, 1.28)
      stage.shadow(foot[0], foot[2], 2, 1.6)
    }
    rig.box(orange, s * 2, 32.29, site, .96, 1.4, 6.45)
  }
}

function worksite(stage: Stage) {
  const ground = stage.scenery
  for (const [x, z, h] of [[-14, -12, 11], [-9, 1, 5.1], [12, 5, 7.8], [18, -20, 16],
  [11, -13, 4.1], [-19, 18, 6.3], [16, 17, 4.8], [-25, 5, 12.7], [17, 27, 5.2]] as const) {
    const r = h * .046 + .45
    ground.round(stone, x, z, 0, h, r * 1.27, r, .79, 5)
    ground.round(bevel, x, z, h, h + r * .44, r, .43 * r, .79, 5)
    stage.shadow(x, z, r * 3.9, r * 3)
    const endX = x + .7 * h, endZ = z - .45 * h
    stage.shade.quad(0x533336, [x - r, .03, z - r], [x + r, .03, z + r], [endX + r, .03, endZ + r], [endX - r, .03, endZ - r])
    stage.block(x, z, r * 2.36, r * 1.98)
  }
  for (const s of sides) {
    for (let i = -39; i < 69; i++) {
      const z = i * .46
      const x = 1.3 * s + .17 * Math.sin(z * .22)
      ground.quad(0xd89e58, [x - .19, .019, z], [x + .19, .019, z + .09], [x + .19, .019, z + .24], [x - .19, .019, z + .15])
    }
    for (const z of [16, 9, 2, -5, -12, -19]) {
      const x = s * 5.45
      ground.box(dark, x, .065, z, .76, .13, .76)
      ground.round(orange, x, z, .13, .56, .32, .19)
      ground.round(ivory, x, z, .56, .77, .19, .13)
      ground.round(orange, x, z, .77, 1.06, .13, .055)
      stage.block(x, z, .74, .74)
      stage.shadow(x, z, .93, .83)
    }
    const x = s * 8, z = -8
    for (let i = 0; i < 4; i++) {
      ground.box(i % 2 ? 0xb7753e : 0xd49a50, x, .14 + i * .29, z, 3.62, .28, 1.46)
    }
    for (const t of sides) ground.box(dark, x + t * 1.14, .6, z, .13, 1.18, 1.5)
    stage.block(x, z, 3.65, 1.52)
    stage.shadow(x, z, 4, 1.96)
  }
  for (const z of [-22, -20]) {
    ground.box(steel, 0, .14, z, 10.8, .28, .42)
    for (let i = -6; i <= 6; i++) ground.box(rail, i * .8, .31, z, .38, .1, .5)
    stage.block(0, z, 10.8, .5)
  }

  const lamps = new Batch()
  for (const s of sides) {
    const x = s * 3.7
    ground.box(orange, x, .97, -18, 1.34, 1.94, 1.23)
    ground.box(dark, x, 1.21, -17.34, 1.17, 1.34, .2)
    for (let j = 0; j < 4; j++) ground.box(rail, x, .77 + .1 * j, -17.22, .83, .04, .06)
    lamps.box(0xffffff, x, 1.56, -17.22, .85, .29, .08)
    lamps.round(0xffffff, x, -18, 1.94, 2.35, .23, .19)
    stage.block(x, -18, 1.36, 1.5)
    stage.shadow(x, -18, 1.8, 1.56)
  }
  const signal = new THREE.MeshBasicMaterial()
  stage.root.add(lamps.mesh('Lift signals', signal))
  return signal
}

export function aksum(stage: Stage) {
  const crown = stela(stage)
  tower(stage)
  const signal = worksite(stage)
  const cables = new Batch(), weights = new Batch()
  crown.box(orange, 0, 25, 0, 5.24, .47, 2.5)
  for (const s of sides) {
    crown.box(orange, 0, 17.5 + s * 1.36, 0, 3.7, .31, 2.7)
    crown.box(steel, s * 1.69, 20.48, 0, .21, 8.66, 2.47)
    weights.box(orange, s * 6.1, 0, 0, 2.18, 2.74, 1.18)
    for (let i = -2; i <= 2; i++) weights.box(dark, s * 6.1, i * .51, 0, 2.22, .17, 1.22)
    for (const t of sides) {
      cables.box(dark, s * 2, -.5, t * .93, .081, 1, .081)
      stage.scenery.box(dark, s * 6.1 + t * .76, 16.36, site + 4, .085, 31.6, .085)
      stage.scenery.box(steel, s * 6.1 + t * .76, 32.21, site + 3.5, .28, .38, 1.64)
    }
  }
  const block = crown.mesh('Third block and lifting frame')
  const lines = cables.mesh('Suspension cables')
  const counterweights = weights.mesh('Counterweights')
  stage.root.add(block, lines, counterweights)
  lines.position.set(0, 31.65, site)
  return (time: number, elapsed: number) => {
    const progress = ease(elapsed / 3.1)
    const gap = (3.63 + .038 * Math.sin(time * 2.2)) * (1 - progress)
    block.position.set(0, gap, site)
    lines.scale.y = 31.65 - 25 - gap
    counterweights.position.set(0, 6.48 - gap, site + 4)
    signal.color.setHex(progress === 1 ? 0x58ff88 : Math.sin(time * 4) > 0 ? 0xffd238 : 0xff8b14)
  }
}
