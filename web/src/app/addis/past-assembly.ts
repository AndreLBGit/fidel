import * as THREE from 'three'
import { Batch, Stage, ease, sides, tau, type Point } from './past-geometry'

const walnut = 0x79422d, veneer = 0xb96a3b, brass = 0xedb257, cream = 0xffe1af
const teal = 0x116263, deep = 0x163643, ink = 0x33232a, claret = 0x9e3035

function chamber(stage: Stage) {
  const hall = stage.scenery, light = new Batch()
  hall.box(0xc99863, 0, -.2, 5, 72, .4, 72)
  hall.box(claret, 0, .009, 6.5, 7, .018, 40)
  for (const s of sides) {
    for (const x of [2.95, 3.3]) hall.box(brass, s * x, .02, 6.5, .055, .003, 40)
    for (let i = -12; i < 26; i++) {
      hall.quad(0xdc7544, [s * 3.13, .022, i - .27], [s * 3.26, .022, i], [s * 3.13, .022, i + .27], [s * 3, .022, i])
    }
  }

  const bay = new Batch(), glass = new Batch()
  const width = 58 * Math.tan(Math.PI / 32)
  bay.box(walnut, 0, 7, 0, width + .06, 14, .5)
  for (let i = -3; i <= 3; i++) bay.box(veneer, .8 * i, 1.5, -.29, .75, 3, .1)
  bay.box(deep, 0, 7, -.29, 4.86, 7.7, .16)
  for (const x of sides) {
    bay.box(brass, x * 2.51, 7, -.44, .1, 8.3, .12)
    bay.box(cream, x * 2.76, 6.38, -.51, .25, 12.76, .6)
  }
  bay.box(cream, 0, 11.48, -1, width, 1.2, 2.1)
  bay.box(brass, 0, 10.83, -2.02, width, .14, .21)
  bay.box(deep, 0, 12.75, -.34, width, 1.24, .07)

  for (const s of sides) {
    for (let j = 0; j < 2; j++) {
      const x = 1.17 * s, y = 5.18 + j * 3.64
      const p = (u: number, v: number): Point => [x + s * u, y + v, -.39]
      glass.tri(0x2a7b9f, p(-1.1, 1.74), p(1.1, 1.74), p(0, 0))
      glass.tri(0x183e78, p(-1.1, -1.74), p(-1.1, 1.74), p(0, 0))
      glass.tri(0xe45835, p(-1.1, -1.74), p(1.1, -1.74), p(0, 0))
      glass.tri(0x20b1a2, p(1.1, 1.74), p(1.1, -1.74), p(0, 0))
      glass.quad(0xffc347, [x - .51, y, -.4], [x, y + 1.4, -.4], [x + .51, y, -.4], [x, y - 1.4, -.4])
      glass.quad(0xffeda3, [x - .34, y, -.41], [x, y + .65, -.41], [x + .34, y, -.41], [x, y - .65, -.41])
    }
  }
  const ring = (i: number, radius: number, y: number): Point =>
    [Math.sin(tau * i / 32) * radius, y, 5 + Math.cos(tau * i / 32) * radius]
  for (let i = 0; i < 32; i++) {
    for (const radius of [7.5, 12.5, 17.5, 22.5, 26]) {
      hall.quad(0xa3714c, ring(i, radius, .004), ring(i + 1, radius, .004),
        ring(i + 1, radius + .12, .004), ring(i, radius + .12, .004))
    }
    const [x, , z] = ring(i, 29, 0)
    hall.place(bay, x, 0, z, tau * i / 32)
    light.place(glass, x, 0, z, tau * i / 32)
    hall.tri(i % 2 ? 0xe4ba87 : 0xf4d4a6, ring(i, 30, 13), ring(i + 1, 30, 13), [0, 16.5, 5])
    hall.beam(walnut, ring(i, 29, 13), ring(i, 0, 16.43), .16)
    for (const r of [6, 12, 21]) {
      const y = 16 - r * .12
      light.beam(0xffeab5, ring(i, r, y), ring(i + 1, r, y), .28)
      hall.beam(brass, ring(i, r + .28, y), ring(i + 1, r + .28, y), .32)
    }
    if (i % 4 === 0) hall.beam(brass, ring(i, 6, 15.8), ring(i, 4, 10.8), .055)
    light.beam(0xffeab5, ring(i, 4, 10.8), ring(i + 1, 4, 10.8), .59)
    hall.beam(brass, ring(i, 4, 10.41), ring(i + 1, 4, 10.41), .19)
  }
  for (let x = -28; x <= 28; x += 2) {
    const edge = Math.sqrt(28.5 ** 2 - x * x)
    for (const s of sides) stage.block(x, 5 + s * (edge + 36) / 2, 2, 36 - edge)
  }
  for (const s of sides) stage.block(32 * s, 5, 7, 72)
  stage.root.add(light.mesh('Glass and chandelier', new THREE.MeshBasicMaterial()))
}

function delegations(stage: Stage) {
  const desk = new Batch()
  desk.box(walnut, 0, .44, 0, 2.55, .88, .65)
  desk.box(veneer, 0, .92, 0, 2.74, .09, .97)
  desk.box(brass, 0, .81, .331, 2.54, .032, .025)
  for (const s of sides) {
    const x = s * .65
    desk.box(cream, x, .971, .02, .48, .012, .62)
    desk.box(brass, x, .998, -.29, .46, .08, .05)
    desk.beam(ink, [x + .29, .94, .04], [x + .29, 1.28, .19], .036)
    desk.box(deep, x + .29, 1.29, .2, .09, .084, .16)
    desk.box(ink, x, .25, .99, .16, .5, .16)
    desk.box(ink, x, .04, .99, .61, .08, .57)
    desk.box(teal, x, .51, .99, .81, .16, .73)
    desk.box(teal, x, .88, 1.32, .81, .72, .16)
    desk.box(brass, x, 1.25, 1.32, .81, .04, .17)
  }
  for (const s of sides) {
    for (const radius of [10, 15, 20]) {
      const count = radius / 5 * 2 + 1
      for (let i = 0; i < count; i++) {
        const a = s * (.68 + i * 3 / radius)
        const x = Math.sin(a) * radius, z = 2 + Math.cos(a) * radius
        stage.scenery.place(desk, x, 0, z, a)
        stage.block(x + .46 * Math.sin(a), z + .46 * Math.cos(a),
          Math.abs(Math.cos(a)) * 2.74 + Math.abs(Math.sin(a)) * 1.9,
          Math.abs(Math.sin(a)) * 2.74 + Math.abs(Math.cos(a)) * 1.9)
        stage.shadow(x + .46 * Math.sin(a), z + .46 * Math.cos(a), 3.4, 2.6)
      }
    }
  }
}

function dais(stage: Stage) {
  const hall = stage.scenery
  for (let i = 0; i < 3; i++) {
    hall.box(i === 2 ? 0xb87544 : walnut, 0, .1 + .2 * i, -17.45, 19 - i, .2, 8.2 - .8 * i)
    hall.box(brass, 0, .16 + .2 * i, -13.35 - .4 * i, 19 - i, .036, .026)
  }
  stage.block(0, -17.45, 19, 8.2)
  stage.shade.quad(0x572e25, [-9.5, .032, -13.35], [9.5, .032, -13.35], [10, .032, -13.03], [-9, .032, -13.03])
  hall.box(walnut, 0, 5.6, -20.8, 15, 10, .4)
  for (let i = -17; i <= 17; i++) hall.box(veneer, i * .42, 5.58, -20.54, .29, 9.96, .17)
  hall.box(deep, 0, 5.7, -20.39, 7.7, 9.8, .16)
  for (const s of sides) hall.box(brass, 3.81 * s, 5.7, -20.27, .075, 9.8, .09)

  const ring = new Batch()
  const point = (i: number, r: number): Point => [Math.sin(i * tau / 32) * r, Math.cos(i * tau / 32) * r, 0]
  for (let i = 0; i < 32; i++) {
    const [x, y] = point(i, 3.25)
    hall.beam(brass, [x, y + 6, -20.17], [point(i + 1, 3.25)[0], point(i + 1, 3.25)[1] + 6, -20.17], .07)
    ring.quad(0xffda73, point(i, 2.68), point(i + .35, 2.93), point(i, 3.18), point(i - .35, 2.93))
  }
  const africa = [[-2.04, 1.13], [-1.27, 1.95], [-.43, 2.04], [-.21, 1.78], [.97, 1.68],
  [1.59, .63], [2.13, .79], [1.77, .13], [1.25, -.29], [1.3, -.87], [.95, -1.14], [.93, -1.54],
  [.43, -2.14], [.04, -2.21], [-.41, -.94], [-.34, -.54], [-.7, -.21], [-1.59, -.33], [-2.16, .26]]
  for (let i = 0; i < africa.length; i++) {
    const vertex = (j: number): Point => [africa[j]![0]!, africa[j]![1]! + 6.12, -20.08]
    hall.tri(i % 2 ? brass : 0xffcc60, [.07, 6.17, -20.02], vertex(i), vertex((i + 1) % africa.length))
  }
  hall.tri(brass, [1.38, 4.65, -20.06], [1.71, 5.02, -20.06], [1.43, 4.29, -20.06])
  const rays = ring.mesh('Unity sunburst', new THREE.MeshBasicMaterial())
  rays.position.set(0, 6, -20.1)
  stage.root.add(rays)

  const green = 0x15904d, red = 0xdc332a, blue = 0x2297d2, white = 0xfff7da
  const flags = {
    Ethiopia: { vertical: false, bands: [green, brass, red] },
    Gabon: { vertical: false, bands: [green, brass, blue] },
    'Sierra Leone': { vertical: false, bands: [green, white, blue] },
    'Upper Volta': { vertical: false, bands: [ink, white, red] },
    Mali: { vertical: true, bands: [green, brass, red] },
    Nigeria: { vertical: true, bands: [green, white, green] },
    'Côte d’Ivoire': { vertical: true, bands: [0xf27b27, white, green] },
    Guinea: { vertical: true, bands: [red, brass, green] },
  }
  Object.values(flags).forEach(({ bands, vertical }, i) => {
    const s = i % 2 ? 1 : -1, x = s * (4.13 + Math.floor(i / 2) * 1.21), z = -19.58 + Math.floor(i / 2) * .7
    hall.round(brass, x, z, .6, .8, .35, .23)
    hall.round(brass, x, z, .8, 6.52, .046, .046)
    hall.round(brass, x, z, 6.52, 6.8, .13, 0)
    bands.forEach((color, j) => {
      const stripe = s > 0 ? j : 2 - j
      const point = (u: number, v: number): Point => {
        const t = vertical ? (stripe + u) / 3 : u
        const fold = Math.sin(t * Math.PI)
        return [x + s * t, 6.27 - (vertical ? 3 * v : j + v) - .09 * fold, z + .13 * fold]
      }
      for (const u of [0, .5]) hall.quad(color, point(u, 0), point(u + .5, 0), point(u + .5, 1), point(u, 1))
    })
  })
  return rays
}

export function assembly(stage: Stage) {
  chamber(stage)
  delegations(stage)
  const rays = dais(stage)
  const table = stage.scenery
  table.box(walnut, 0, 1.09, -14.99, 5.8, .98, 1.5)
  table.box(veneer, 0, 1.63, -14.99, 6.22, .12, 1.81)
  table.box(brass, 0, 1.51, -14.2, 5.9, .05, .1)
  for (const s of sides) {
    table.beam(ink, [s * 2.2, 1.68, -14.71], [s * 1.75, 2.44, -14.96], .05)
    table.box(deep, s * 1.75, 2.44, -14.96, .24, .12, .12)
  }
  const page = (x: number, y: number, lift = 0): Point => [x, 1.7 + y, -14.15 - y * .86 + lift]
  table.quad(teal, page(-1.4, 0), page(1.4, 0), page(1.4, 1.46), page(-1.4, 1.46))
  for (const s of sides) {
    table.quad(cream, page(s * .026, .08, .02), page(s * 1.27, .08, .02), page(s * 1.27, 1.39, .02), page(s * .026, 1.39, .02))
    for (let j = 0; j < 6; j++) {
      const h = 1.22 - .108 * j
      table.beam(j ? walnut : claret, page(.18 * s, h, .04), page((j % 3 ? 1.15 : .9) * s, h, .04), j ? .024 : .05)
    }
  }
  const inked = new Batch()
  for (let i = 0; i < 14; i++) {
    const stroke = (j: number) => page(.09 + j * .056, .39 + .09 * Math.sin(j * 1.6) + j * .006, .054)
    inked.beam(deep, stroke(i), stroke(i + 1), .038)
  }
  const signature = inked.mesh('Signature')
  const stamp = new Batch()
  stamp.box(claret, 0, 0, 0, .29, .3, .08)
  stamp.box(brass, 0, 0, .05, .16, .16, .04)
  const seal = stamp.mesh('Charter seal')
  seal.position.set(...page(1.04, .31, .082))
  const nib = new Batch()
  nib.beam(deep, [0, 0, 0], [.54, .66, .4], .098)
  nib.beam(brass, [.06, .073, .044], [.14, .17, .104], .11)
  const pen = nib.mesh('Signing pen')
  const rest = new THREE.Vector3(1.51, 1.75, -14.76)
  stage.root.add(signature, seal, pen)
  return (time: number, elapsed: number) => {
    const writing = ease(elapsed / 1.45), signed = ease((elapsed - 1.35) / .55)
    pen.position.set(...page(.09 + .79 * writing, .39 + .09 * Math.sin(writing * 22.4) + .08 * writing, .07))
    pen.position.lerp(rest, signed)
    pen.rotation.z = -.1 * Math.sin(time * 2.7) * (1 - signed) - signed * .885
    signature.scale.x = Math.max(.001, writing)
    signature.visible = writing > 0
    seal.visible = rays.visible = signed > 0
    seal.scale.setScalar(signed)
    rays.scale.setScalar(.55 + .45 * signed)
  }
}
