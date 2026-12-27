import { gondarAtlas } from './atlas-gondar'
import { cream, type Frame, ink, person, shade, tree, yellow } from './atlas-art'
import type { Block } from './navigation'
import type { Past } from './stories'

const bronze = '#b8623d'
const stone = '#ead4a5'
const tricolor = ['#308958', yellow, '#c74232']

function sparkle(a: Frame, x: number, z: number) {
  for (let i = 0; i < 15; i++) {
    const phase = a.time * 2.2 + i * 2.4
    const dx = x + Math.sin(i * 17) * 4.3, dz = z + Math.cos(i * 17) * 3.5
    const r = (1 + Math.sin(phase)) * 0.28
    a.poly(cream, dx, dz - r * 1.7, dx + r * 0.25, dz - r * 0.25, dx + r, dz,
      dx + r * 0.25, dz + r * 0.25, dx, dz + r * 1.7, dx - r * 0.25, dz + r * 0.25,
      dx - r, dz, dx - r * 0.25, dz - r * 0.25)
  }
}

function charter(a: Frame, progress: number) {
  a.upright(7.8, -9, () => {
    a.oval(shade, 0.65, 0.4, 3.7, 1.5)
    a.rect('#6a3835', -2, -4, 4, 4)
    a.rect(bronze, -2.7, -4.5, 5.4, 1)
    a.line(yellow, 0.18, -1.64, -3.23, -1.64, -0.4, 1.64, -0.4, 1.64, -3.23)
    a.line(ink, 0.16, 2.23, -4.5, 2.8, -6.3, 2, -6.6)
    a.oval(ink, 1.85, -6.62, 0.43, 0.32)
    const h = 1.1 + progress * 4.3
    a.rect(cream, -2.07, -4 - h, 4.14, h)
    a.line('#e3ad5e', 0.44, -2.3, -4 - h, 2.3, -4 - h)
    a.line('#efc780', 0.44, -2.3, -4, 2.3, -4)
    if (progress > 0.6) {
      a.text('OAU', ink, 0, -3 - h, 1)
      for (let i = 0; i < 4; i++) a.rect('#96795b', -1.45, i * 0.44 - 2 - h, 2.8, 0.11)
      a.oval('#bd3925', 0.98, -5.15, 0.64)
      a.ring(yellow, 0.98, -5.15, 0.41, 0.08)
      sparkle(a, 0, -7.2)
    }
  })
}

function assembly(a: Frame, blocks: Block[], progress: number) {
  a.rect('#572f42', -500, -500, 1000, 1000)
  for (let i = -34; i <= 34; i += 2) a.rect('#94584b', -34, i, 68, 1.9)
  a.rect('#225552', -5, -26, 10, 60)
  for (const side of [-1, 1]) {
    a.rect('#eac774', side * 4.5, -26, 0.19, 60)
    for (let z = -23; z < 34; z += 2) {
      const x = side * 3.93
      a.poly(yellow, x, z, x + 0.25, z + 0.44, x, z + 0.88, x - 0.25, z + 0.44)
    }
  }
  for (let i = 0; i < 4; i++) a.rect('#c48554', -24, -22 + i * 0.7, 48, 0.57)
  for (let i = 0; i < 16; i++) {
    const x = i * 3 - 24
    a.rect(ink, x, -32, 3, 9)
    a.poly(i % 2 ? '#1d8194' : '#38a598', x + 0.1, -31.9, x + 2.85, -31.9, x + 0.1, -23.4)
    a.poly(i % 3 ? '#cf5542' : yellow, x + 2.9, -31, x + 2.9, -23.1, x + 0.37, -23.1)
  }
  for (const b of blocks) {
    if (!a.visible(b.x, b.z, b.w)) continue
    const x = b.x - b.w / 2, z = b.z - b.d / 2
    a.rect(shade, x + 0.7, z + 1, b.w, b.d)
    a.rect('#492f39', x, z, b.w, b.d)
    a.rect('#c28a5a', x + 0.18, z + 0.1, b.w - 0.36, b.d - 0.7)
    if (b.z === -9) continue
    for (let i = 0; i < 5; i++) {
      const seat = x + 2 + i * 3.75
      a.oval('#522a3c', seat, z + b.d, 1.18, 0.78)
      a.rect(cream, seat - 1.31, z + 0.37, 1.29, 1.61)
      for (let line = 0; line < 3; line++) a.rect('#a99980', seat - 1.19, z + 0.66 + line * 0.39, 0.85, 0.13)
      a.line(ink, 0.11, seat + 1.22, z + 0.81, seat + 0.81, z + 1.65)
      a.oval(ink, seat + 1.22, z + 0.81, 0.25)
      person(a, seat + 0.15, z + b.d + 0.25, 100 + b.z + i + b.x, 0.96)
    }
  }
  charter(a, progress)
}

function tent(a: Frame, b: Block) {
  const x = b.x, z = b.z, w = b.w / 2, d = b.d / 2
  a.rect(shade, x - w + 1.2, z - d + 1.6, b.w, b.d)
  a.rect('#f5cf94', x - w, z - d, b.w, b.d)
  a.poly('#c98954', x, z - d, x + w, z - d, x + w, z + d, x, z + d - 2)
  a.poly('#b66040', x - w, z + d, x, z + d - 3.6, x + w, z + d)
  a.poly('#513136', x - 1.9, z + d, x, z + d - 3.6, x + 1.9, z + d)
  a.line(cream, 0.25, x, z - d, x, z + d - 3.6)
  for (let i = 1; i < 6; i++) {
    const dz = z - d + i * (b.d - 3.6) / 6
    a.line('#ad613a', 0.16, x - 0.45, dz, x + 0.45, dz + 0.2)
  }
  for (const side of [-1, 1]) {
    a.line('#e8a268', 0.3, x + w * side, z + d - 0.72, x, z + d - 4.32)
    a.line('#805138', 0.15, x + w * side, z - d, x + (w + 0.9) * side, z + d + 0.6)
    a.line(cream, 0.12, x + w * side, z - d, x, z - d + 2.16)
    const pot = x + side * (w - 1.54)
    a.oval(shade, pot + 0.3, z + d, 1.02, 0.52)
    a.oval('#934333', pot, z + d - 0.69, 0.77, 0.97)
    a.oval('#ef995c', pot, z + d - 1.21, 0.68, 0.42)
    a.oval('#472c32', pot, z + d - 1.4, 0.35, 0.2)
  }
}

function signal(a: Frame, x: number, z: number, progress: number) {
  a.upright(x, z, () => {
    a.oval(shade, 0.3, 0, 3, 1.46)
    for (const side of [-1, 1]) a.line('#704231', 0.6, side * 1.8, 0, -side * 1.34, -3.56)
    a.oval('#542f2c', 0, -3.44, 2.1, 0.88)
    a.oval('#c66e3d', 0, -3.72, 2, 0.56)
    if (progress === 0) return
    a.oval('rgba(255,191,56,.31)', 0, -5, 3, 3.5)
    for (let i = 0; i < 8; i++) {
      const t = (a.time * 0.33 + i / 8) % 1
      a.oval('rgba(253,239,209,.53)', t * 1.95 + Math.sin(t * 9) * 0.72, -5.5 - 10 * t * progress, 0.8 + t)
    }
    for (const dx of [-1, 1, 0]) {
      const wave = Math.sin(a.time * 7 + dx)
      a.poly('#ff712b', dx - 1, -3.7, dx + wave * 0.47, -6.8 - wave, dx + 1, -3.7)
      a.poly(yellow, dx - 0.73, -3.66, dx, -5.68 - wave, dx + 0.73, -3.66)
    }
    sparkle(a, 0, -6)
  })
}

function stela(a: Frame, x: number, z: number, progress: number) {
  a.upright(x, z, () => {
    const gap = (1 - progress) * 2.6
    a.oval(shade, 1, 0.4, 4.9, 1.85)
    a.rect('#926749', -3.4, -1.7, 6.8, 2.19)
    a.rect(stone, -3.4, -2.3, 6.8, 1.43)
    a.line('#745442', 0.39, -5, 0, -5, -19, 3.81, -19, 3.81, 0)
    for (let i = 0; i < 6; i++) a.line('#bb8144', 0.25, -5, -19 + i * 3.3, 3.81, -19 + i * 3.3)
    a.line(ink, 0.17, -1.64, -19, -1.64, -13 - gap, 1.64, -13 - gap, 1.64, -19)
    for (let section = 0; section < 3; section++) {
      const y = -1.7 - section * 4.12 - (section === 2 ? gap : 0)
      const w = 2.4 - 0.17 * section
      if (section === 2) a.oval(stone, 0, y - 4, w, 1.33)
      a.rect('#ad805b', -w, y - 4.08, w * 2, 4.08)
      a.rect(stone, -w + 0.1, y - 4.08, w * 2 - 0.76, 3.96)
      for (const row of [-3.4, -1.5]) {
        a.rect('#a57a52', -w, y + row - 0.53, w * 2, 0.19)
        for (const col of [-1.24, -0.26, 0.72]) {
          a.rect('#765245', col - 0.35, y + row, 0.66, 1.11)
          a.rect('#b39a76', col - 0.23, y + row + 0.28, 0.54, 0.83)
        }
      }
    }
    if (progress === 1) sparkle(a, 0, -12.7)
  })
}

function field(a: Frame, blocks: Block[], progress: number, adwa: boolean) {
  a.rect(adwa ? '#ce8152' : '#afad6d', -500, -500, 1000, 1000)
  a.line(adwa ? '#e9a162' : '#ceb673', 14, -2, 95, 0, 18, 1, 5, -2, -13, 0, -95)
  a.line(adwa ? '#f1b574' : '#edd196', 9, -2, 95, 0, 18, 1, 5, -2, -13, 0, -95)
  for (let i = 0; i < 100; i++) {
    const x = Math.sin(i * 127) * 34, z = Math.cos(i * 183) * 34
    a.oval('rgba(118,67,38,.23)', x, z, 0.55, 0.26)
    a.oval('rgba(253,226,153,.56)', x, z - 0.17, 0.33, 0.18)
  }
  for (const side of [-1, 1]) {
    for (let z = -56; z <= 56; z += 8) {
      const x = side * (26 + 3 * Math.sin(z))
      if (!a.visible(x, z, 18)) continue
      a.poly('#9d5946', x - 5, z + 4, x - 2, z - 8, x + 2, z - 6, x + 5, z + 4)
      a.poly('#c4673c', x - 5, z + 4, x - 2, z - 8, x + 1, z)
      a.line('#f4b369', 0.51, x - 5, z + 4, x - 2, z - 8, x + 2, z - 6)
      tree(a, side * (17 + Math.cos(z) * 3), z + 3, adwa ? 2.6 : 3.4, false)
    }
  }
  for (const b of blocks) {
    if (b.z === -7) {
      if (adwa) signal(a, b.x, b.z, progress)
      else stela(a, b.x, b.z, progress)
    } else if (adwa) tent(a, b)
    else {
      a.rect(shade, b.x - 3.1, b.z - 1.2, b.w, b.d)
      for (let i = -1; i <= 1; i++) {
        a.rect('#846451', b.x - 4, b.z + i * 2 - 0.7, b.w, 1.99)
        a.rect(stone, b.x - 4, b.z + i * 2 - 1.1, b.w, 1.68)
      }
      for (const offset of [-2.93, 2.93]) {
        a.rect('#9d6337', b.x + offset, b.z - 3.1, 0.52, 6.25)
        a.rect('#dca958', b.x + offset, b.z - 2.8, 0.27, 5.5)
      }
    }
  }
  if (!adwa) {
    a.line('#bb5433', 0.32, 5, -1, 15, -1)
    for (let x = 5; x <= 15; x += 2) {
      a.rect(cream, x, -1.15, 1, 0.3)
      a.oval(ink, x, -1, 0.28)
    }
    person(a, 13, -2, 10, 1.08)
  }
  for (const side of [-1, 1]) {
    a.line('#664337', 0.17, side * 6, 16, side * 6, 10)
    for (const [i, color] of tricolor.entries()) {
      const x = side * 6, z = 10 + i * 0.66
      const dy = Math.sin(a.time * 3 + side) * 0.39
      if (adwa) a.poly(color, x, z, x + side * 3, z + dy, x, z + 0.6)
      else a.poly(color, x, z, x + side * 3, z + dy, x + side * 3, z + dy + 0.68, x, z + 0.68)
    }
  }
}

export function historyScene(era: Past) {
  if (era === 'gondar') return gondarAtlas()
  const blocks: Block[] = []
  if (era === 'assembly') {
    for (const x of [-15, 15]) for (const z of [-3, 4, 11, 18, 25]) blocks.push({ x, z, w: 19, d: 3.2 })
    blocks.push({ x: 7.8, z: -9, w: 5.4, d: 3.2 })
  } else {
    for (const x of [-13, 13]) for (const z of [-23, 6, 23]) {
      blocks.push({ x, z, w: era === 'adwa' ? 12 : 8, d: era === 'adwa' ? 11 : 6 })
    }
    blocks.push({ x: era === 'adwa' ? -8 : 10, z: -7, w: era === 'adwa' ? 5 : 10, d: 4 })
  }
  let completedAt: number | undefined
  function paint(a: Frame, done: boolean) {
    completedAt = done ? completedAt ?? a.time : undefined
    draw(a, completedAt === undefined ? 0 : a.time - completedAt)
  }
  function replay(a: Frame, elapsed: number) {
    completedAt = -5
    draw(a, elapsed)
  }
  function draw(a: Frame, elapsed: number) {
    const progress = Math.min(1, Math.max(0, elapsed / 1.5))
    if (era === 'assembly') assembly(a, blocks, progress)
    else field(a, blocks, progress, era === 'adwa')
  }
  return { blocks, paint, replay }
}
