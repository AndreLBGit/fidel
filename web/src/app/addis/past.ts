import { Batch, Stage, ease, sides, tau, type Point } from './past-geometry'
import { assembly } from './past-assembly'
import { gondar } from './past-gondar'
import { aksum } from './past-aksum'
import { flashback, type Past } from './stories'

function fieldNotes(stage: Stage, era: Past) {
  const { x, z } = flashback(era).clue
  const ink = 0x4c3330, paper = 0xffe5ad, binding = 0x8b3430
  const desk = new Batch()
  desk.oval(0x673e31, 0, .024, 0, 1.64, 1.1)
  const wood = era === 'assembly' ? 0x894b2a : 0xb2753f
  for (const side of sides) {
    for (const end of sides) desk.box(ink, .52 * side, .44, end * .24, .095, .88, .095)
    desk.box(wood, side * .52, .29, 0, .06, .09, .5)
  }
  desk.box(wood, 0, .91, 0, 1.28, .11, .79)
  desk.box(binding, 0, .99, 0, .9, .046, .61)
  for (const side of sides) {
    desk.box(paper, side * .215, 1.039, 0, .407, .05, .565)
    desk.box(binding, side * .218, 1.067, -.184, .22, .005, .03)
    for (let i = 0; i < 5; i++) desk.box(ink, side * .215, 1.067, -.084 + .055 * i, i === 4 ? .17 : .31, .005, .009)
  }
  desk.box(binding, .29, 1.071, .25, .042, .008, .17)
  const offset = x + Math.sign(x) * 1.68
  stage.scenery.place(desk, offset, 0, z, -Math.sign(x) * 1.02)
  stage.block(offset, z, 1.2, 1.46)
}

export function makePast(era: Past) {
  const stage = new Stage()
  if (era !== 'assembly') highlands(stage, era === 'adwa')
  const event = { adwa, assembly, aksum, gondar }[era](stage)
  fieldNotes(stage, era)
  stage.finish()

  let started: number | undefined
  function animate(time: number, complete: boolean, replay?: number) {
    if (!complete) started = undefined
    if (replay !== undefined) started = -5
    event(time, replay ?? (complete ? time - (started ??= time) : 0))
  }
  animate(0, false)
  return { root: stage.root, blocks: stage.blocks, animate }
}

function highlands(stage: Stage, adwa: boolean) {
  const land = stage.scenery
  let seed = adwa ? 1896 : 2008
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  land.quad(adwa ? 0xc99053 : 0xcca465, [-100, 0, -100], [-100, 0, 100], [100, 0, 100], [100, 0, -100])

  for (let i = 0; i < 30; i++) {
    const angle = tau * i / 30, far = i % 2
    const distance = (far ? 79 : 59) + 13 * Math.sin(2 * angle) ** 2
    const x = distance * Math.sin(angle), z = distance * Math.cos(angle)
    const height = (adwa ? 13 : 6) + random() * (adwa ? 19 : 9) + far * 8
    const rim = 1.3 + random() * 9
    const rock = far ? 0x807594 : adwa ? 0x875451 : 0x987258
    land.round(rock, x, z, -.2, height * .56, 23, rim + 3)
    land.round(far ? 0xa58b9b : 0xab7054, x, z, height * .56, height * .65, rim + 3, rim + 1.5)
    const ridge = (j: number, top: boolean): Point => {
      const a = tau * j / 8
      const radius = top ? rim : rim + 1.5
      return [x + radius * Math.sin(a), top ? height * (.91 + .12 * Math.sin(a + i)) : height * .65, z + radius * Math.cos(a)]
    }
    for (let j = 0; j < 8; j++) {
      land.quad(rock, ridge(j, false), ridge(j + 1, false), ridge(j + 1, true), ridge(j, true))
      land.tri(far ? 0xae9197 : 0xab9554, ridge(j, true), ridge(j + 1, true), [x, height * 1.04, z])
    }
    for (let j = 0; j < 5; j++) {
      const a = angle + (random() - .5) * 2.8
      land.round(j % 2 ? rock : far ? 0x99839c : 0x925f50,
        x - (rim + 2) * Math.sin(a), z - (rim + 2) * Math.cos(a), -.3, height * (.48 + random() * .48), 6, 1.2)
    }
    land.round(adwa ? 0x979348 : 0xa99a51, x * .85, z * .85, -.3, height * .32, 15, 5)
  }

  const verge = (z: number, sign: number, y: number): Point =>
    [sign * (4.1 + .47 * Math.sin(z * 1.7 + sign) + .3 * Math.cos(z)), y, z]
  for (let z = -38; z < 38; z += 2) {
    land.quad(0xe2ae6a, verge(z, -1, .006), verge(z, 1, .006), verge(z + 2, 1, .006), verge(z + 2, -1, .006))
    for (const s of sides) {
      const edge = verge(z, s, .009)
      land.tri(0xd6a262, edge, [edge[0] + s * (.5 + random() * 2), .009, z + 1], verge(z + 2, s, .009))
    }
  }
  for (let i = 0; i < 115; i++) {
    const z = random() * 69 - 35
    const x = (i % 2 ? 1 : -1) * (2.1 + random() * 2.4)
    land.oval(i % 3 ? 0xcb8a4e : 0xffcf8d, x, .014, z, .11 + random() * .41, .08 + random() * .13)
    if (i % 4 === 0) land.oval(0xd8a15f, x * .42, .013, z, .8 + random() * 1.7, .09 + random() * .38)
  }
  for (let i = 0; i < 620; i++) {
    const x = random() * 72 - 36, z = random() * 72 - 36
    if (Math.abs(x) < 4.6) {
      land.oval(i % 3 ? 0xd8a05f : 0xf1c480, x, .011, z, .12 + random() * .6, .04 + random() * .18)
      continue
    }
    land.oval(i % 3 ? 0xc28b50 : 0xd8a764, x, .01, z, .5 + random() * 2, .25 + random() * .8)
    if (i % 4 === 0) {
      land.round(i % 8 ? 0x936555 : 0xb88258, x, z, 0, .08 + random() * .2, .23, .12, .7, 5)
    } else {
      for (let j = -1; j <= 1; j++) {
        land.tri(j ? 0xbd8336 : 0xf2c456, [x - .07, 0, z], [x + .08, 0, z + .07],
          [x + j * .24, .12 + random() * .38, z + random() * .22])
      }
    }
  }

  const trees: [number, number][] = adwa
    ? [[-16, 17], [15, 7], [-9, -10], [20, -22], [-27, -25], [8, 29]]
    : [[-16, 15], [20, 3], [-23, -22], [24, -28], [14, 27], [-27, 30]]
  for (const [x, z] of trees) {
    const h = 3.4 + random() * 2
    stage.block(x, z, .8, .8)
    stage.shadow(x, z, 1.7, 1.3)
    stage.shade.oval(0x432a31, x + 3, .031, z - 1.9, 8, 5)
    stage.shade.quad(0x432a31, [x - .24, .03, z], [x + .24, .03, z], [x + 3.17, .03, z - 1.9], [x + 2.83, .03, z - 1.9])
    land.beam(0x633e31, [x, 0, z], [x + .22, h * .74, z], .46)
    for (let i = 0; i < 6; i++) {
      const dx = x + Math.sin(i * 2.4) * 2.4, dz = z + Math.cos(i * 2.4) * 1.8
      const y = h + random() * 1.2
      land.beam(0x54392e, [x + .16, h * .56, z], [dx, y, dz], .19)
      land.round(0x475637, dx, dz, y - .34, y + .34, .68, 2.3, .82)
      land.round(i % 2 ? 0x809037 : 0x637c35, dx, dz, y + .34, y + 1, 2.3, 1.17, .82)
    }
  }
  for (let i = 0; i < 70; i++) {
    const x = (i % 2 ? 1 : -1) * (5.8 + random() * 29), z = random() * 70 - 35
    land.oval(0x947447, x, .016, z, 1.6, .8)
    for (let j = -2; j <= 2; j++) {
      const dx = x + .36 * j, h = .24 + random() * .54
      land.tri(j % 2 ? 0x6a7732 : 0x8b963b, [x - .26, .02, z + .13], [x + .26, .02, z], [dx, h, z + .2])
      land.tri(0xb7b946, [x + .26, .02, z], [x, .02, z - .36], [dx, h, z + .2])
    }
  }
}

const red = 0xb53025, straw = 0xf7bf46, linen = 0xffe3aa, pine = 0x087d54

function pavilion(trim: number) {
  const tent = new Batch()
  const edge = (i: number, y: number, radius: number): Point =>
    [Math.sin(i * tau / 16) * radius, y, Math.cos(i * tau / 16) * radius]
  for (let i = 0; i < 16; i++) {
    const a = edge(i, 2.2, 3.8), b = edge(i + 1, 2.2, 3.8)
    const canvas = i % 2 ? linen : 0xf4c888
    tent.tri(canvas, a, b, [0, 4.3, 0])
    tent.beam(0xbf7d40, a, [0, 4.3, 0], .038)
    tent.quad(trim, a, b, edge(i + 1, 1.95, 3.78), edge(i, 1.95, 3.78))
    tent.tri(straw, edge(i, 1.95, 3.78), edge(i + 1, 1.95, 3.78), edge(i + .5, 1.73, 3.68))
    if (i > 0 && i < 15) {
      tent.quad(canvas, edge(i, 0, 3.2), edge(i + 1, 0, 3.2), edge(i + 1, 2.2, 3.2), edge(i, 2.2, 3.2))
      tent.quad(trim, edge(i, .06, 3.21), edge(i + 1, .06, 3.21), edge(i + 1, .31, 3.21), edge(i, .31, 3.21))
    }
    if (i % 2) tent.beam(0x78502b, a, edge(i, 0, 4.68), .037)
    if (i > 0 && i < 15) {
      tent.quad(trim, edge(i, .68, 3.24), edge(i + .5, 1.03, 3.18), edge(i + 1, .68, 3.24), edge(i + .5, .33, 3.18))
      tent.quad(straw, edge(i + .26, .68, 3.21), edge(i + .5, .87, 3.2), edge(i + .74, .68, 3.21), edge(i + .5, .49, 3.2))
    }
  }
  tent.box(0x452633, 0, 1.1, 2.91, 2.5, 2.2, .05)
  for (const s of sides) {
    tent.tri(linen, [s * 1.29, 0, 3.02], [s * 1.29, 2.16, 3.02], [s * .35, 2.16, 3.27])
    tent.beam(trim, [s * 1.29, .02, 3.02], [s * .35, 2.16, 3.27], .09)
  }
  tent.box(trim, 0, .012, 3.83, 2.31, .02, 1.8)
  for (let j = 0; j < 4; j++) tent.box(straw, 0, .025, 4.03 + j * .18, 2.3, .004, .05)
  tent.round(trim, 0, 0, 3.98, 4.42, .64, .17)
  tent.round(straw, 0, 0, 4.42, 4.92, .17, 0)
  return tent
}

function provisions() {
  const load = new Batch()
  for (const [x, z] of [[-.67, .15], [.46, -.34]] as const) {
    load.round(0xc8752b, x, z, 0, .85, .31, .53)
    load.round(straw, x, z, .85, 1.24, .54, .09)
    for (let i = 0; i < 6; i++) {
      const y = .12 + i * .13, r = .33 + y * .26
      load.round(i % 3 === 0 ? red : i % 2 ? pine : linen, x, z, y, y + .066, r, r + .017)
    }
    load.round(red, x, z, 1.24, 1.37, .08, .065)
  }
  load.round(0x9c432d, .58, .53, 0, .46, .18, .33)
  load.round(0xc76335, .58, .53, .46, .7, .33, .14)
  load.round(0x913722, .58, .53, .7, .8, .14, .18)
  return load
}

function bedding() {
  const rolls = new Batch()
  for (const [i, color] of [pine, linen, red].entries()) {
    rolls.box(color, 0, .14 + i * .26, 0, 1.87, .27, 1.14)
    for (const s of sides) rolls.box(straw, s * .75, .14 + i * .26, 0, .14, .28, 1.16)
  }
  for (const s of sides) rolls.box(0x60382b, s * .44, .41, 0, .088, .83, 1.18)
  return rolls
}

function adwa(stage: Stage) {
  const camp = stage.scenery, load = provisions(), blankets = bedding()
  const supply = pavilion(red), green = pavilion(pine)
  for (const [x, z, yaw, size] of [[0, -24, 0, 1.75], [-11, 7, .89, 1.06], [11, 14, -1.23, .95],
  [10, -5, -.55, 1.15], [-16, -21, .7, .9], [22, 16, -.56, 1.1], [-22, 25, 1.77, .8],
  [23, -12, -.61, 1.1], [-24, -6, 1.24, 1], [14, -30, .2, .72]] as const) {
    camp.place(x > 0 ? green : supply, x, 0, z, yaw, size)
    stage.block(x, z, 6.95 * size, 6.95 * size)
    stage.shadow(x, z, 7.8 * size, 7.5 * size)
  }
  for (const [x, z, bundle] of [[-6, 10, load], [6, 13, blankets], [9, 9, load], [-7, -6, blankets],
  [6, -1, load], [5.7, -13, blankets], [-5.8, -15, load], [16, 19, load]] as const) {
    camp.place(bundle, x, 0, z, .37 * Math.sin(z))
    stage.block(x, z, 2.1, 1.6)
    stage.shadow(x, z, 2.6, 1.9)
  }

  const flags = new Batch()
  for (const [i, color] of [red, straw, pine].entries()) {
    const point = (u: number, v: number): Point => [4.25 * u, i * 1.15 + .54 + v * (1 - u) * .54 - u * .25, 0]
    for (let j = 0; j < 8; j++) {
      const a = j / 9, b = (j + 1) / 9
      flags.quad(color, point(a, 1), point(a, -1), point(b, -1), point(b, 1))
    }
    flags.tri(color, point(8 / 9, 1), point(8 / 9, -1), point(1, 0))
  }
  const cloth = flags.mesh('Victory pennants')
  const fabric = cloth.geometry.getAttribute('position')
  stage.root.add(cloth)
  const x = -2.6, z = -15.1
  camp.round(0x64402b, x, z, 0, 7.45, .14, .073)
  camp.round(straw, x, z, 7.45, 7.98, .18, 0)
  camp.round(0x755044, x, z, 0, .52, .74, .51)
  stage.block(x, z, 1.45, 1.45)
  stage.shadow(x, z, 1.9, 1.7)
  stage.shade.quad(0x612631, [x - .09, .03, z], [x + .09, .03, z], [x + 5.09, .03, z - 3.4], [x + 4.91, .03, z - 3.4])
  return (time: number, elapsed: number) => {
    cloth.position.set(x, 1.05 + 2.8 * ease(elapsed / 2), z)
    for (let i = 0; i < fabric.count; i++) {
      const distance = fabric.getX(i)
      fabric.setZ(i, distance * .105 * Math.sin(distance * 2.3 - time * 4 + fabric.getY(i) * .35))
    }
    fabric.needsUpdate = true
    cloth.geometry.computeVertexNormals()
  }
}
