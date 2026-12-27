import type { PerspectiveCamera } from 'three'
import { Batch, Stage, ease, sides, tau, type Point } from './past-geometry'

const basalt = 0x795043, ochre = 0xc78351, clay = 0x9f5d40, lime = 0xffdfa5
const sand = 0xe3ad72, recess = 0x31202a, timber = 0x643625
const front = -17, course = .4

function arch(door = false) {
  const frame = new Batch()
  const radius = .5, spring = 1.04
  const curve = (i: number, r: number, z: number): Point => [
    r * Math.cos(i * Math.PI / 9), spring + r * Math.sin(i * Math.PI / 9), z,
  ]
  const depth = door ? -.19 : .025
  frame.box(recess, 0, spring / 2, depth - .01, 1, spring, .02)
  for (let i = 0; i < 9; i++) {
    frame.tri(recess, [0, spring, depth], curve(i, radius, depth), curve(i + 1, radius, depth))
    frame.quad(basalt, curve(i, radius, depth), curve(i + 1, radius, depth),
      curve(i + 1, radius, .15), curve(i, radius, .15))
    frame.quad(i === 4 ? lime : i % 2 ? sand : 0xf1c28a,
      curve(i, radius, .15), curve(i, .69, .15), curve(i + 1, .69, .15), curve(i + 1, radius, .15))
    frame.quad(ochre, curve(i, .69, .15), curve(i, .69, 0), curve(i + 1, .69, 0), curve(i + 1, .69, .15))
    if (door) {
      const corner = (j: number): Point => [curve(j, .69, 0)[0], 1.76, 0]
      frame.quad(ochre, curve(i, .69, 0), corner(i), corner(i + 1), curve(i + 1, .69, 0))
    }
  }
  for (const s of sides) {
    frame.box(sand, s * .595, .52, -.03, .19, spring, .36)
    frame.box(lime, s * .59, spring, .11, .3, .12, .2)
  }
  if (door) {
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const x = s * (.064 + j * .113)
        const h = 1.02 + Math.sqrt(.25 - (Math.abs(x) + .055) ** 2)
        frame.box(j % 2 ? timber : 0x803b25, x, h / 2, -.17, .106, h, .04)
      }
      for (const y of [.18, .83]) frame.box(recess, s * .245, y, -.14, .43, .048, .035)
      frame.box(0xffbe47, s * .09, .54, -.11, .05, .07, .05)
    }
  } else frame.box(lime, 0, 0, .1, 1.57, .16, .28)
  return frame
}

function wall(stone: Batch, x: number, z: number, w: number, d: number, bottom: number, rows: number) {
  const face = z + d / 2
  for (let i = 0; i < rows; i++) {
    const y = bottom + course * i
    stone.box(i % 4 === 1 ? 0xc17b4e : ochre, x, y + course / 2, z, w, course, d)
    for (let j = 0; j < w - 1; j += 1.6) {
      const left = x - w / 2 + j + .46 + .37 * Math.sin(i * 9 + j)
      const right = left + .5 + .29 * Math.cos(i * 2 - j * 3)
      const color = Math.sin(j + i * 19) > 0 ? 0xdd9a61 : 0xa96746
      stone.quad(color, [left, y + .04, face + .012], [right, y + .04, face + .012],
        [right - .04, y + .34, face + .012], [left + .03, y + .31, face + .012])
    }
  }
  const y = bottom + rows * course
  stone.box(basalt, x, y - .31, z, w + .22, .19, d + .22)
  stone.box(lime, x, y - .12, z, w + .48, .24, d + .48)
}

function parapet(stone: Batch, x: number, z: number, w: number, y: number, count: number) {
  const interval = w / count
  for (let i = 0; i < count; i++) {
    const dx = x - w / 2 + interval * (i + .5)
    stone.box(sand, dx, y + .36, z, interval * .57, .72, .66)
    stone.box(lime, dx, y + .74, z, interval * .64, .12, .74)
  }
}

function turret(window: Batch) {
  const stone = new Batch()
  const r = 2.34
  const rim = (j: number, h: number): Point => [r * Math.sin(j * tau / 16), h, r * Math.cos(j * tau / 16)]
  for (let i = 0; i < 28; i++) {
    const y = i * course
    for (let j = 0; j < 16; j++) {
      const tint = Math.sin(i * 17.41 + j * 7.57 + i * j * 1.61)
      const color = tint < -.81 ? clay : tint > .76 ? 0xd69055 : 0xb97349
      stone.quad(color, rim(j, y), rim(j + 1, y), rim(j + 1, y + course), rim(j, y + course))
    }
  }
  stone.round(basalt, 0, 0, 0, .76, 2.68, 2.46, 1, 16)
  for (const h of [.84, 4.4, 8.8, 11.2]) {
    stone.round(clay, 0, 0, h - .26, h - .09, r + .04, 2.53, 1, 16)
    stone.round(lime, 0, 0, h - .09, h + .09, 2.54, 2.54, 1, 16)
  }
  const merlon = new Batch()
  merlon.box(sand, 0, .31, 0, .79, .62, .53)
  merlon.box(lime, 0, .61, 0, .84, .13, .59)
  for (let i = 0; i < 10; i++) {
    const a = tau * i / 10
    stone.place(merlon, 2.16 * Math.sin(a), 11.24, 2.16 * Math.cos(a), a)
  }
  for (const i of [-1, 0, 1, 2, 3]) {
    const a = tau * i / 8
    for (const h of [2, 5.54, 9.28]) {
      if (h === 2 && i % 2) continue
      stone.place(window, r * Math.sin(a), h, r * Math.cos(a), a, h === 5.54 ? 1.16 : .78)
    }
  }
  for (const [i, r1, r2] of [[0, 1.96, 1.92], [1, 1.92, 1.77], [2, 1.77, 1.43], [3, 1.43, .91], [4, .91, .18]] as const) {
    const y = 11.2 + i * course
    stone.round(i < 2 ? clay : 0xc4804a, 0, 0, y, y + course, r1, r2, 1, 16)
  }
  stone.round(lime, 0, 0, 13.2, 13.89, .24, 0)
  return stone
}

function hanging() {
  const cloth = new Batch()
  cloth.box(0x962532, 0, .98, 0, 1.31, 1.96, .045)
  for (const s of sides) {
    cloth.box(0xf3ae45, s * .55, .98, .03, .08, 1.96, .03)
    cloth.box(lime, 0, .98 + s * .83, .03, 1, .07, .03)
  }
  cloth.quad(0xfbc657, [-.43, .98, .04], [0, .32, .04], [.43, .98, .04], [0, 1.64, .04])
  cloth.quad(0x5f1d27, [-.2, .98, .05], [0, .65, .05], [.2, .98, .05], [0, 1.31, .05])
  return cloth
}

function palace(stage: Stage) {
  const stone = new Batch(), window = arch(), tower = turret(window), cloth = hanging()
  for (const s of sides) {
    for (const z of [front, -27]) {
      const outward = Math.atan2(s, z === front ? 1 : -1)
      stone.place(tower, 8 * s, 0, z, outward - Math.PI / 4)
      stage.block(8 * s, z, 5, 5)
      stage.shadow(8 * s, z, 6.6, 6.2)
    }
    wall(stone, s * 4.86, -22, 6.28, 10, 0, 11)
    for (const dx of [2.91, 4.69]) stone.place(window, s * dx, 1.52, front, 0, .97)
  }
  stone.box(clay, 0, 2.2, -22.39, 3.46, 4.4, 9.22)
  stone.place(arch(true), 0, 0, front, 0, 2.5)
  for (let i = 0; i < 3; i++) stone.box(i === 2 ? sand : basalt, 0, i * .12 + .06, front + .52 - i * .34, 4.04 - i * .24, .12, 1.55)
  stage.block(0, -22, 16, 10.6)
  stage.block(0, -16.5, 4.1, 1.7)
  stage.shadow(0, -22, 21, 14)

  wall(stone, 0, -22, 16, 10, 4.4, 12)
  for (let i = -2; i <= 2; i++) stone.place(window, i * 2.33, 5.15, front, 0, 1.51)
  for (const s of sides) {
    for (const z of [-20.7, -23.3]) stone.place(window, s * 8, 5.5, z, s * Math.PI / 2, 1.26)
    stone.place(cloth, s * 2.53, 3.55, front + 1.36)
  }
  stone.box(basalt, 0, 4.19, front + .5, 7.44, .38, 1.38)
  stone.box(lime, 0, 4.44, front + .52, 7.62, .19, 1.52)
  for (let j = -5; j <= 5; j++) stone.box(sand, j * .69, 4.95, front + 1.1, .26, .86, .32)
  stone.box(lime, 0, 5.41, front + 1.1, 7.36, .19, .48)
  parapet(stone, 0, front, 11.6, 9.2, 10)

  wall(stone, 0, -23.2, 11.7, 7.2, 9.2, 10)
  for (let j = -2; j <= 2; j++) stone.place(window, j * 2.24, 9.95, -19.6, 0, 1.27)
  parapet(stone, 0, -19.6, 11.8, 13.2, 10)
  wall(stone, -1.72, -23.6, 7.28, 6, 13.2, 14)
  for (let j = -1; j <= 1; j++) stone.place(window, -1.72 + j * 2.19, 14.83, -20.6, 0, 1.38)
  for (const s of sides) {
    for (const z of [-22.38, -24.82]) stone.place(window, -1.72 + s * 3.64, 14.83, z, s * Math.PI / 2, 1.38)
    parapet(stone, -1.72, -23.6 + s * 2.9, 7.36, 18.8, 6)
  }
  return stone.mesh('Gondar palace')
}

function courtyard(stage: Stage) {
  const land = stage.scenery, leaves = new Batch()
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, h = 1.4 + i * .19
    const point = (r: number, y: number, w = 0): Point => [
      r * Math.sin(a) + w * Math.cos(a), y, r * Math.cos(a) - w * Math.sin(a),
    ]
    const tip = point(2.1 - i * .07, h - .67), heart = point(1.22 - i * .05, h)
    for (const s of sides) {
      const edge = point(1.1 - i * .05, h - .26, s * .41)
      leaves.tri(s < 0 ? 0x297054 : 0x598f39, point(0, .15), edge, heart)
      leaves.tri(i % 2 ? 0x92b641 : 0x60a243, heart, edge, tip)
    }
  }
  for (const s of sides) {
    wall(land, s * 16.2, -23.7, 12.4, 1.7, 0, 10)
    parapet(land, s * 16.2, -23.7, 12.4, 4, 8)
    stage.block(s * 16.2, -23.7, 12.4, 1.7)
    stage.shadow(s * 16.2, -23.7, 15, 3)
    for (const [u, z, scale] of [[13, -15, 1.26], [9.6, -3, .96], [15, 7, 1.16], [9, 17, .83], [21, -9, 1.4]] as const) {
      const x = s * u, h = scale * (s > 0 ? 7.7 : 6.6)
      land.round(timber, x, z, 0, 2, .32, .2)
      land.round(0x214e3b, x, z, 1.4, h * .56, .4, 1.5)
      land.round(0x426835, x, z, h * .56, h, 1.5, .05)
      land.round(0x628231, x, z, h * .61, h + .27, 1.25, 0)
      land.place(leaves, x - s * .89, 0, z + .43, z, scale)
      land.oval(0x90903d, x, .018, z, 6.5, 4.3)
      stage.block(x - s * .43, z, 2.4, 1.88)
      stage.shadow(x, z, 3.76, 2.38)
      stage.shade.oval(0x43332c, x + h * .3, .031, z - h * .2, h, 2.7)
    }
    const x = s * 7.43, z = s < 0 ? -7 : -8.5
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 4 - row; i++) {
        land.box((i + row) % 2 ? sand : ochre, x + (i - 1.5 + row * .5) * .78, .22 + row * .44, z, .75, .43, 1.18)
      }
      land.beam(timber, [x - 2, .13 + row * .19, z + .87], [x + 1.8, .13 + row * .19, z + .87], .18)
    }
    stage.block(x, z + .2, 4, 1.64)
    stage.shadow(x, z, 4.58, 2.31)
  }
  for (let i = 0; i < 21; i++) {
    const z = -15.8 + i * .94
    for (let j = -2; j <= 2; j++) {
      if (i > 3 && i % 5 + Math.abs(j) + i / 4 > 6) continue
      const x = j * 1.24 + (i % 2 ? .28 : -.28)
      land.quad((i + j) % 3 ? 0xd69e66 : 0xeebe82, [x - .6, .021, z], [x + .6, .021, z],
        [x + .58, .021, z + .89], [x - .54, .021, z + .83])
    }
  }
}

function scaffold(stage: Stage) {
  const poles = new Batch()
  for (const s of sides) {
    const x = s * 4.39, z = -15.12
    for (const t of sides) {
      for (const u of sides) poles.box(timber, x + t * 1.15, 5, z + u * .51, .13, 10, .13)
    }
    for (let i = 0; i < 4; i++) {
      const y = 2.32 * i
      poles.box(0x9c552c, x, y + 2.24, z, 3.1, .15, 1.38)
      const dx = i % 2 ? 1.15 : -1.15
      poles.beam(timber, [x - dx, y, z + .57], [x + dx, y + 2.32, z + .57], .13)
      for (const t of sides) poles.box(lime, x + t * 1.15, y + 2.04, z + .51, .17, .21, .17)
    }
    stage.scenery.box(basalt, x, .17, z, 3.2, .34, 1.42)
    stage.block(x, z, 3.2, 1.42)
    stage.shadow(x, z, 3.8, 1.85)
  }
  return poles.mesh('Timber scaffolds')
}

export function gondar(stage: Stage) {
  courtyard(stage)
  const building = palace(stage), rig = scaffold(stage)
  stage.root.add(building, rig)

  // Index each triangle by its highest course once. Replay only moves the draw limit.
  const geometry = building.geometry, points = geometry.getAttribute('position')
  const balconyHeight = 5.6
  const rows: number[][] = []
  for (let i = 0; i < points.count; i += 3) {
    const high = Math.max(points.getY(i), points.getY(i + 1), points.getY(i + 2))
    const row = Math.max(0, Math.round((high - balconyHeight) / course))
    const bucket = rows[row] ??= []
    bucket.push(i, i + 1, i + 2)
  }
  const indices: number[] = [], ends: number[] = []
  for (const row of rows) {
    if (row) indices.push(...row)
    ends.push(indices.length)
  }
  geometry.setIndex(indices)
  return (_time: number, progressSeconds: number) => {
    const t = Math.max(0, Math.min(1, progressSeconds / 3.8))
    geometry.setDrawRange(0, ends[Math.floor(t * (ends.length - 1))]!)
    rig.position.y = -3.5 * (1 - ease(t * 3)) - 10 * ease((t - .55) / .34)
    rig.visible = rig.position.y > -10
  }
}

export function gondarCamera(camera: PerspectiveCamera, seconds: number) {
  const glide = ease(seconds / 4.5)
  const width = camera.aspect * Math.tan(camera.fov * Math.PI / 360)
  const portrait = camera.aspect < 1
  const distance = Math.max(9.6, 6.36 / width) + 2.4 * (1 - glide)
  const sweep = portrait ? 1.26 : Math.min(3.6, width * 3.7)
  camera.position.set(sweep * (1 - 1.62 * glide), 5.35 - 2.16 * glide, 6 + distance)
  camera.lookAt(0, (portrait ? .62 : 2.31) + (portrait ? 1.38 : 3.58) * glide, front)
}
