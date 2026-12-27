import { cream, type Frame, ink, shade, tree, yellow } from './atlas-art'
import type { Block } from './navigation'

const ochre = '#ce8047'
const sandstone = '#edb469'
const limestone = '#ffdc96'
const umber = '#844136'
const duration = 3.5

function windowArch(a: Frame, x: number, y: number, r: number) {
  a.oval(limestone, x, y, r + .13)
  a.rect(limestone, x - r - .13, y, r * 2 + .26, r * 1.9)
  a.oval(umber, x, y, r)
  a.rect(umber, x - r, y, r * 2, r * 1.8)
  a.oval(ink, x + .06, y + .09, r * .81)
  a.rect(ink, x - r * .81 + .06, y + .09, r * 1.62, r * 1.8)
  a.rect(limestone, x - r - .21, y + r * 1.8, r * 2 + .42, .16)
}

function parapet(a: Frame, x: number, y: number, width: number, count: number) {
  const step = width / count
  a.rect(umber, x, y, width, .43)
  a.rect(limestone, x, y, width, .21)
  for (let i = 0; i < count; i++) {
    const left = x + step * i
    a.rect(umber, left, y - .63, step * .68, .63)
    a.rect(sandstone, left, y - .63, step * .49, .63)
    a.rect(limestone, left - .04, y - .68, step * .68 + .08, .13)
  }
}

function tower(a: Frame, x: number, rise: number, dome: number) {
  const top = -6.1 - 4 * rise
  if (dome > 0) {
    a.oval('#974736', x, top - .36, 1.68, 1.83 * dome)
    a.oval('#d07040', x - .27, top - .41, 1.39, 1.79 * dome)
    a.oval(sandstone, x - .69, top - 1.33 * dome, .48, .64 * dome)
    a.line(umber, .13, x, top - 1.9 * dome, x, top - 3 * dome)
    a.oval(yellow, x, top - 3 * dome, .19)
  }
  a.oval(umber, x, 0, 1.85, .57)
  a.rect(umber, x - 1.85, top, 3.7, -top)
  a.rect(ochre, x - 1.85, top, 2.85, -top)
  a.rect(sandstone, x - 1.55, top, 1.06, -top)
  for (let i = 0; i < 10; i++) {
    a.rect(i % 2 ? ochre : '#b3613c', x + Math.sin(i * 5) * 1.18 - .35, -.47 - i * .54, .71, .23)
  }
  for (const y of [-.48, -5.3, top]) {
    a.oval(umber, x, y + .29, 1.98, .45)
    a.oval(sandstone, x, y, 1.98, .45)
    a.oval(limestone, x - .57, y, 1.37, .32)
  }
  windowArch(a, x - .16, -3.74, .49)
  if (rise > .15) {
    for (const dx of [-.84, .45]) windowArch(a, x + dx, top + .58 + .76 * rise, .4 * rise)
  }
  parapet(a, x - 1.9, top, 3.98, 5)
}

function palace(a: Frame, elapsed: number) {
  const stage = (start: number, length: number) => Math.min(1, Math.max(0, (elapsed - start) / length))
  const hall = stage(0, 1.5), keep = stage(1.5, 1.6)
  const roof = -5.7 - hall * 3.4
  const crown = roof - keep * 3.9
  a.upright(0, -13.5, () => {
    // The gallery bridges the walkable passage between the two towers.
    a.poly(umber, -5, -5.7, 5, -5.7, 5, 0, 4.5, -1.9, 3.4, -3.3, 2, -4.1,
      0, -4.45, -2, -4.1, -3.4, -3.3, -4.5, -1.9, -5, 0)
    a.line(limestone, .33, -4.85, -2, -3.67, -3.6, -2.13, -4.48, 0, -4.87,
      2.13, -4.48, 3.67, -3.6, 4.85, -2)
    a.poly(sandstone, -.47, -5.6, .47, -5.6, .28, -4.31, -.28, -4.31)
    a.rect(ochre, -5, roof, 10, -5.5 - roof)
    a.rect(limestone, -5, -5.68, 10, .21)
    if (hall > .2) {
      for (let i = -2; i <= 2; i++) windowArch(a, i * 1.85, roof + 1.36 * hall, .51 * hall)
    }
    parapet(a, -5, roof, 10.4, 10)
    if (keep > 0) {
      a.rect(umber, -3.26, crown, 6.52, roof - crown)
      a.rect(sandstone, -3.26, crown, 5.55, roof - crown)
      for (let i = -1; i <= 1; i++) windowArch(a, i * 1.51 - .41, crown + keep * 1.6, .54 * keep)
      parapet(a, -3.42, crown, 7.18, 7)
    }
    for (const side of [-1, 1]) {
      const delay = side === 1 ? .48 : 0
      tower(a, side * 6.4, stage(.33 + delay, 1.75), stage(2.32 + delay, .7))
    }
    if (elapsed > 0 && elapsed < duration) {
      for (let i = 0; i < 12; i++) {
        const phase = (elapsed * 1.6 + i / 12) % 1
        const x = Math.sin(i * 17) * (5 - keep * 2)
        const y = crown - phase * 2
        const r = .22 * Math.sin(phase * Math.PI) * (1 - stage(3.1, .4))
        a.poly(cream, x, y - r * 2, x + r, y, x, y + r * 2, x - r, y)
      }
    }
  })
}

export function gondarAtlas() {
  const walls = [-1, 1].map(side => ({ x: side * 15, z: -16, w: 14, d: 3 }))
  const blocks: Block[] = [...walls]
  for (const side of [-1, 1]) blocks.push({ x: side * 6.4, z: -16.5, w: 3.7, d: 6 })

  function draw(a: Frame, elapsed: number) {
    a.rect('#809757', -500, -500, 1000, 1000)
    a.line('#c9ac65', 13, 0, 60, 0, -45)
    a.line('#efd08d', 9, 0, 60, 0, -45)
    a.oval('#c9ac65', 0, -5, 16, 9)
    a.oval('#efd08d', 0, -5, 14, 8)
    a.line('#efd08d', 5, -10, 7, 0, 11, 10, 7)
    for (const side of [-1, 1]) {
      for (let z = -34; z <= 40; z += 7) {
        tree(a, side * (20 + 3 * Math.sin(z)), z, 3.4, false)
      }
      for (const z of [2, 18, 28]) tree(a, side * 12, z, 2.65, z === 18)
    }
    for (let i = 0; i < 85; i++) {
      const x = Math.sin(i * 73) * 15, z = Math.cos(i * 27) * 32
      a.oval('rgba(114,67,39,.18)', x, z, .37, .17)
      a.oval('rgba(255,231,168,.62)', x, z - .1, .33, .12)
    }
    for (const b of walls) {
      const left = b.x - b.w / 2
      a.rect(shade, left + 1, b.z, b.w, b.d)
      a.rect(umber, left, b.z - 1.5, b.w, b.d)
      a.rect(ochre, left, b.z - 1.5, b.w, 2.6)
      parapet(a, left, b.z - 1.5, b.w, 11)
    }
    a.poly(shade, -6.4, -19.5, 6.4, -19.5, 8, -13.1, -4.8, -13.1)
    for (const side of [-1, 1]) a.oval(shade, side * 6.4 + .81, -15, 2.6, 2.7)
    palace(a, elapsed)
  }

  let completedAt: number | undefined = -duration
  function paint(a: Frame, done: boolean) {
    completedAt = done ? completedAt ?? (a.time === 0 ? -duration : a.time) : undefined
    draw(a, completedAt === undefined ? 0 : a.time - completedAt)
  }
  function replay(a: Frame, elapsed: number) {
    completedAt = -duration
    draw(a, elapsed)
  }
  return { blocks, paint, replay }
}
