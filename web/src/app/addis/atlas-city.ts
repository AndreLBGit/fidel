import { cream, type Frame, ink, person, shade, tree, yellow } from './atlas-art'
import { streets, type Block, type Spot } from './navigation'

type Lot = Block & { seed: number; kind: 'home' | 'radio' | 'cafe' | 'market' | 'square' | 'hall' | 'records' }
const rail = 13
const red = '#c65236'
const blue = '#196cae'
const mint = '#c6f3ce'

function cityBlocks(): Lot[] {
  const lots: Lot[] = []
  const add = (x: number, z: number, kind: Lot['kind']) => {
    const seed = Math.abs(31 * x + 67 * z)
    const storefront = kind === 'cafe' || kind === 'radio'
    const w = storefront ? 21 : 16 + seed % 6
    const d = storefront ? 14 : 17 + seed % 5
    lots.push({ x, z: z === 23 ? 27 : z, w, d, seed, kind })
  }
  for (const road of streets) {
    for (const side of [-23, 23]) {
      const x = road + side
      for (const cross of streets) {
        for (const z of [cross - 23, cross + 23]) {
          if (x === -23 && z === 23) add(x, z, 'square')
          else if (x === 123 && z === 177) add(x, z, 'cafe')
          else if (x === -77 && z === -123) add(x, z, 'records')
          else if (x === 77 && z === -77 || x === 23 && z === -177) add(x, z, 'hall')
          else add(x, z, x === -177 && z < 0 && z > -100 ? 'market' : 'home')
        }
        if (cross < 200 && (road + cross) % 200 === 0) {
          add(x, cross + 50, x === 123 && cross === 100 ? 'radio' : x === -177 ? 'market' : 'home')
        }
      }
    }
  }
  return lots
}

function bicycle(a: Frame) {
  for (const z of [-0.67, 0.67]) a.ring(mint, 0, z, 0.36, 0.1)
  a.line(mint, 0.09, 0, -0.67, -0.43, -0.26, -0.43, 0.45, 0, 0.67, 0, 0, -0.43, -0.26)
  a.line(mint, 0.12, -0.63, -0.51, -0.43, -0.26)
  a.line(mint, 0.15, -0.42, -1.37, 0, -1.92, 0.42, -1.37)
}

function roads(a: Frame) {
  for (const road of streets) {
    a.rect('#f4d9ad', road - 11.5, -250, 23, 500)
    a.rect('#f4d9ad', -250, road - 11.5, 500, 23)
  }
  for (const road of streets) {
    a.rect('#505667', road - 8, -250, 16, 500)
    a.rect('#505667', -250, road - 8, 500, 16)
  }
  for (const x of streets) for (const z of streets) {
    if (!a.visible(x, z, 53)) continue
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2
      if (!a.visible(x - 29 * Math.sin(angle), z + 29 * Math.cos(angle), 25)) continue
      for (const side of [-1, 1]) a.local(x, z, angle, () => {
        a.pen.scale(side, 1)
        a.rect('#387e73', 5.25, 8, 2.75, 42)
        a.rect('#54a88d', 5.53, 8, 2.2, 42)
        a.rect(cream, 5.2, 8, 0.12, 42)
        a.rect('#f8d184', 0.1, 11.5, 0.09, 38.5)
        a.rect('#3c4055', 7.8, 8, 0.32, 42)
        for (const lane of [1.35, 3.91]) {
          a.rect('rgba(26,29,58,.08)', lane - 0.87, 11.5, 1.74, 38.5)
          a.rect('rgba(167,168,191,.06)', lane - 0.48, 11.5, 0.96, 38.5)
        }
        for (let j = 0; j < 7; j++) {
          a.rect('#edf1de', j * 0.72 + 0.16, 8.4, 0.39, 2.8)
          a.rect('#9aa1a0', 2.62, 13 + j * 5.5, 0.11, 2.8)
        }
        for (let j = 0; j < 21; j++) {
          a.rect(j % 2 ? cream : '#a96753', 8, 8 + j * 2, 0.35, 2)
          a.rect('#d4b48c', 8.35, 8 + j * 2, 3.15, 0.06)
        }
        for (const at of [17, 37]) a.local(6.63, at, side < 0 ? Math.PI : 0, () => bicycle(a))
      })
    }
  }
}

function van(a: Frame, minibus: boolean, color: string) {
  const length = minibus ? 2.65 : 2
  a.rect(shade, -0.94, -length + 0.32, 2.5, 2 * length + 0.24)
  a.rect(ink, -1.16, -length + 0.6, 2.32, 2 * length - 1.3)
  a.rect(color, -1.09, -length + 0.18, 2.18, 2 * length - 0.18)
  a.rect(color, -0.92, -length, 1.84, 0.3)
  for (const side of [-1, 1]) {
    a.rect(cream, 0.74 * side - 0.17, -length + 0.08, 0.34, 0.17)
    a.rect('#fb6744', 0.74 * side - 0.17, length - 0.2, 0.34, 0.14)
    a.oval(ink, 1.17 * side, -length + 1.34, 0.16, 0.09)
  }
  a.rect('#243747', -0.97, -length + 0.76, 1.94, 2 * length - 1.21)
  a.poly('#7291a1', -0.9, -length + 0.8, 0.73, -length + 0.8, -0.22, -length + 1.48, -0.9, -length + 1.48)
  a.rect(minibus ? cream : color, -0.82, -length + 1.44, 1.64, 2 * length - 2.43)
  if (minibus) {
    for (let i = 0; i < 3; i++) a.rect('#cfcabb', -0.64, -0.75 + i * 0.9, 1.28, 0.07)
    a.rect(cream, -1.08, -length + 1.36, 2.16, 0.19)
  }
}

function traffic(a: Frame) {
  // The crossing streams are half a block apart, even when the frame rate changes.
  for (const road of streets) for (let i = 0; i < 40; i++) {
    const across = i >= 20
    const side = i % 2 ? 1 : -1
    const outer = i % 4 < 2
    const lane = road + (outer ? 3.91 : 1.35) * side
    const phase = (across ? 50 : 0) + (i % 4 - 1.5) * 8 + Math.sin(i + road) * 3
    const at = side * (250 - (a.time * 8 + 100 * (1 + Math.floor(i / 4)) + phase) % 500)
    const x = across ? -at : lane, z = across ? lane : at
    if (!a.visible(x, z, 5)) continue
    const bus = outer && i % 3 !== 2
    a.local(x, z, (across ? Math.PI / 2 : 0) + (side === 1 ? 0 : Math.PI), () =>
      van(a, bus, bus ? blue : i % 3 ? '#e9ae43' : red))
  }
}

function railway(a: Frame) {
  if (Math.abs(a.body.z - rail) > Math.hypot(a.width, a.height) / a.scale) return
  a.local(0, rail, 0, () => {
    if (Math.abs(a.body.z - rail) < 6) a.pen.globalAlpha = 0.42
    a.rect(shade, -250, -1, 500, 5)
    for (let x = -237; x < 250; x += 25) {
      if (!a.visible(x, rail, 6)) continue
      a.rect(shade, x, 2.25, 2.7, 1.43)
      a.rect('#8d7f73', x - 0.78, 0.4, 1.56, 2.67)
      a.rect('#d6c4a2', x - 0.78, 0.4, 0.88, 2.67)
      a.rect('#655f61', x - 1.61, 0.29, 3.22, 0.89)
    }
    a.rect('#8a7c73', -250, -3.3, 500, 3.9)
    a.rect('#d6c4a2', -250, -3.4, 500, 3.45)
    for (let i = -250; i < 250; i++) {
      if (a.visible(i, rail, 5)) a.rect('#8c7567', i, -2.9, 0.27, 2.4)
    }
    for (const z of [-2.45, -1]) a.rect('#434859', -250, z, 500, 0.16)
    const train = (a.time * 12 + 245) % 560 - 280
    for (const x of [train - 14, train, train + 14]) {
      a.rect(ink, x - 7, -3, 14, 2.9)
      a.rect('#299370', x - 6.8, -3.3, 13.6, 3.5)
      a.rect(cream, x - 6.4, -3.3, 12.8, 2.58)
      for (let i = -5; i <= 5; i++) a.rect(ink, x + i - 0.4, -0.66, 0.8, 0.54)
      for (const offset of [-3.7, 1]) a.rect('#bcc5ba', x + offset, -2.85, 2.7, 1.41)
    }
  })
}

function stall(a: Frame, x: number, z: number, color: string) {
  a.rect(shade, x - 2, z - 1, 5.8, 4.75)
  a.rect('#824534', x - 2.75, z - 1, 5.5, 4)
  a.rect('#e3a260', x - 2.6, z + 1, 5.2, 1.7)
  for (let i = 0; i < 4; i++) {
    const dx = x - 1.95 + i * 1.3
    a.oval('#81502e', dx, z + 1.88, 0.62, 0.77)
    a.oval([yellow, '#c03f26', '#f5812a', '#87ac51'][i]!, dx, z + 1.76, 0.54, 0.65)
    a.oval(cream, dx - 0.14, z + 1.55, 0.12)
  }
  for (let i = 0; i < 8; i++) {
    const dx = x - 2.8 + i * 0.7
    const stripe = i % 2 ? cream : color
    a.rect(stripe, dx, z - 2.6, 0.72, 3.51)
    a.oval(stripe, dx + 0.35, z + 0.89, 0.36, 0.42)
  }
  a.rect(shade, x - 2.8, z - 2.6, 5.6, 1.05)
}

function shop(a: Frame, lot: Lot) {
  const { x, z, w, d, kind, seed } = lot
  const l = x - w / 2, t = z - d / 2
  a.rect(shade, l + 1.7, t + 2.1, w + 1.2, d + 1)
  if (kind === 'market') {
    a.rect('#c98a55', l, t, w, d)
    for (const row of [-5, 4]) for (const col of [-5, 1, 7]) {
      stall(a, x + col - 1, z + row, col > 1 ? '#499291' : row > 0 ? red : '#ecb649')
    }
    return
  }
  if (kind === 'square') {
    for (let i = 0; i < 9; i++) {
      a.rect('#ad7461', l, t + 2 * i, w, 2)
      a.rect('#e2aa81', l, t + 2 * i, w, 1.55)
    }
    for (const dx of [-5, 0, 5]) person(a, x + dx, z + Math.sin(dx), seed + dx, 1)
    return
  }
  const storefront = kind === 'cafe' || kind === 'radio'
  const height = storefront ? 2.5 : 3 + seed % 5
  const dx = height * Math.sin(a.heading), dz = -height * Math.cos(a.heading)
  const edge = (ax: number, az: number, bx: number, bz: number, wall: string) => {
    a.poly(wall, ax, az, bx, bz, bx + dx, bz + dz, ax + dx, az + dz)
    for (let i = 1; i < 9; i++) {
      const wx = ax + (bx - ax) * i / 9, wz = az + (bz - az) * i / 9
      a.line('#485566', 1.1, wx + dx * 0.27, wz + dz * 0.27, wx + dx * 0.77, wz + dz * 0.77)
      a.line('#9ad1cd', 0.4, wx + dx * 0.64, wz + dz * 0.64, wx + dx * 0.77, wz + dz * 0.77)
    }
  }
  const nearX = dx > 0 ? l : l + w, nearZ = dz > 0 ? t : t + d
  a.pen.lineCap = 'butt'
  if (Math.abs(dx) > 0.1) edge(nearX, t, nearX, t + d, '#b87957')
  if (Math.abs(dz) > 0.1) edge(l, nearZ, l + w, nearZ, '#e3a873')
  a.pen.lineCap = 'round'
  const roof = storefront ? '#35776e' : ['#cc6952', '#8ba9ad', '#e7be81', '#bd7360', '#658f90'][seed % 5]!
  a.local(l + dx, t + dz, 0, () => {
    a.rect('#613f43', -0.35, -0.31, w + 0.7, d + 0.9)
    a.rect('#ffde9f', -0.3, -0.4, w + 0.6, d + 0.65)
    a.rect(roof, 0, 0, w, d)
    for (let i = 0.55; i < w; i += 0.65) a.rect('rgba(255,255,230,.17)', i, 0, 0.09, d)
    a.poly(shade, 0, d, d / 3, d / 2, w - d / 3, d / 2, w, d)
    a.line('#ffe4aa', 0.18, 0, 0, d / 3, d / 2, w - d / 3, d / 2, w, 0)
    if (kind === 'home') {
      a.rect(shade, 2.8, 2.5, 4.8, 3.5)
      a.rect('#345775', 2, 2, 4.8, 3.5)
      for (let i = 0; i <= 4; i++) a.rect('#95b7c1', 2 + i * 1.2, 2, 0.1, 3.5)
      a.rect('#95b7c1', 2, 3.7, 4.8, 0.1)
      a.oval(shade, w - 2.6, d - 2.7, 2.1, 1.6)
      a.oval('#35535f', w - 3.5, d - 3.3, 1.65)
      a.oval('#638799', w - 3.5, d - 3.9, 1.65)
      a.ring('#acd0c7', w - 3.5, d - 3.9, 1.25, 0.09)
    } else {
      for (let i = 0; i < 16; i++) a.rect(i % 2 ? cream : red, w * i / 16, d - 1.3, w / 16 + 0.02, 2.2)
    }
  })
  if (kind === 'home') return
  for (const end of [l + 1, l + w - 1]) {
    a.rect('#85452d', end - 0.9, t + d - 0.75, 1.8, 1.1)
    for (let i = 0; i < 5; i++) {
      const cx = end - 0.87 + i * 0.42
      a.oval('#398864', cx, t + d - 0.6, 0.56)
      a.oval(i % 2 ? yellow : '#ff9468', cx, t + d - 0.92, 0.22)
    }
  }
  a.upright(x + dx - (storefront ? 4.9 : 0), z + dz, () => {
    a.oval(ink, 0, 0, 4, 3.6)
    a.ring(yellow, 0, 0, 3.65, 0.13)
    if (kind === 'radio') {
      a.line(cream, 0.19, -1.35, -0.86, 1.15, -2.35)
      a.rect('#ef9340', -2.22, -1.07, 4.44, 2.68)
      a.rect('#ef7442', -2.22, 0.64, 4.44, 0.97)
      a.oval(ink, -0.8, 0.27, 1.07)
      a.ring(cream, -0.8, 0.27, 0.82, 0.07)
      a.oval(cream, -0.8, 0.27, 0.28)
      a.rect(cream, 0.53, -0.67, 1.31, 0.54)
      a.rect(red, 1.25 + Math.sin(a.time * 2) * 0.49, -0.73, 0.14, 0.67)
      for (const x of [0.85, 1.56]) a.oval(ink, x, 0.66, 0.29)
    } else if (kind === 'cafe') {
      a.ring(cream, 1.15, -0.8, 0.49, 0.22)
      a.oval(cream, 0, -0.69, 1.32, 0.98)
      a.oval('#93462c', 0, -1.23, 1.18, 0.52)
      a.oval('#55312e', 0, -1.16, 0.96, 0.36)
      for (const i of [-0.4, 0.4]) a.line(cream, 0.14, i, -1.9, i + Math.sin(a.time * 2) * 0.2, -2.36, i, -2.78)
      a.text('ቡና', cream, 0, 1.45, 2.1)
    } else if (kind === 'records') {
      a.ring(cream, 0, 0, 2.7, 0.09)
      a.ring(cream, 0, 0, 2.2, 0.09)
      a.oval(red, 0, 0, 1.35)
      a.oval(cream, 0, 0, 0.25)
    } else a.text(x === 77 ? 'አፍሪካ' : 'ሙዚየም', cream, 0, 0, 1.61)
  })
}

function city(a: Frame, lots: Lot[], sites: Spot[]) {
  a.rect('#d9bb86', -260, -260, 520, 520)
  for (let x = -250; x <= 250; x += 100) for (let z = -250; z <= 250; z += 100) {
    if (!a.visible(x, z, 60)) continue
    a.rect('#a2b96f', x - 38, z - 38, 76, 76)
    a.rect('#cbd17e', x - 18, z - 17, 36, 34)
    a.rect('#dfbf86', x - 3, z - 39, 6, 78)
    a.rect('#dfbf86', x - 39, z - 3, 78, 6)
    a.oval('#e5cd97', x, z, 11)
    a.oval('#47978d', x, z, 7)
    a.ring('#f4e7bf', x, z, 7, 0.65)
    a.ring('#92d5b6', x, z, 4 + Math.sin(a.time), 0.14)
    a.oval('#a3ceb1', x, z, 1.75)
    for (const dx of [-11, 11]) for (const dz of [-9, 9]) tree(a, x + dx, z + dz, 3.8, dx === 11)
  }
  roads(a)
  traffic(a)
  railway(a)
  for (const lot of lots) if (a.visible(lot.x, lot.z, 23)) shop(a, lot)
  for (const road of streets) for (const side of [-1, 1]) {
    for (let i = -240; i <= 240; i += 20) {
      if (i % 100 === 0) continue
      const x = road + side * 11.45, z = i + side * 5
      tree(a, x, z, 2.8, i % 60 !== 0)
      tree(a, z, x, 2.3, i % 60 === 0)
      const walker = i + 8 * Math.sin(a.time * 0.18 + i)
      const walkX = road + side * 9.5
      if (!a.visible(walkX, walker, 3)) continue
      if (sites.some(p => Math.abs(p.x - walkX) < 3 && Math.abs(p.z - i) < 12)) continue
      person(a, walkX, walker, 40 + i / 20 + side + road / 50, 0.9, Math.sin(a.time * 7 + i) * 0.21)
    }
  }
}

export function cityScene() {
  const blocks = cityBlocks()
  return { blocks, paint: (a: Frame, _done: boolean, sites: Spot[]) => city(a, blocks, sites) }
}
