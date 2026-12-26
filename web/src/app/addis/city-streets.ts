import { type City, type Point, type Site } from './city-mesh'

const ivory = 0xffefd1
const metal = 0x354255
export const streets = [-200, -100, 0, 100, 200]

function approach(s: Site) {
  for (const sign of [-1, 1]) {
    const z = 29 * sign
    for (let i = 0; i < 3; i++) {
      const mid = sign * (15 + i * 14)
      s.floor(2.7, mid, 5.4, 14, -0.004, 0xffffff, 'asphalt')
      s.at(6.6, mid, 1).floor(0, 0, 14, 2.4, 0, 0xffffff, 'cycle')
    }
    s.floor(5.42, z, 0.13, 42, 0.004, ivory)
    s.floor(7.76, z, 0.09, 42, 0.004, 0xd9e0bd)
    for (const offset of [22, 44.5]) s.floor(6.6, sign * offset, 1.38, 2.5, 0.004, 0xffffff, 'bikeLane')
    s.floor(0.13, sign * 31.5, 0.105, 37, 0.001, 0xeeb76c)
    for (let i = 0; i < 5; i++) {
      s.floor(5.07, sign * (16 + i * 7.4), 0.15, 3.4, 0.001, 0xf9ecd1)
    }
  }
  for (let i = 0; i < 16; i++) s.floor(i - 7.5, -10.2, 0.53, 2.85, 0.009, ivory)
  s.floor(-3.95, -12.4, 7.5, 0.33, 0.009, ivory)
  s.floor(29, -29, 42, 42, 0.012, 0xc9b399)
  for (let i = 0; i < 4; i++) s.floor(13.25 + i * 10.5, -10.95, 10.5, 5.9, 0.017, 0xffffff, 'pavers')
  const paving = s.at(10.95, -13.9, 1)
  for (let i = 0; i < 3; i++) paving.floor((i + 0.5) * 36.1 / 3, 0, 36.1 / 3, 5.9, 0.017, 0xffffff, 'pavers')
  for (const side of [s, s.at(0, 0, -1)]) {
    const sign = side === s ? 1 : -1
    side.floor(sign * 29, -8.16, 42, 0.31, 0.021, 0xffffff, 'curb')
    side.floor(sign * 31, -8.98, 38, 0.41, 0.020, 0xc79650)
    side.floor(sign * 31, -8.98, 38, 0.28, 0.021, 0xe9b768)
    side.floor(sign * 10.25, -8.76, 2.6, 0.82, 0.022, 0xe1a74c)
    side.floor(sign * 19, -7.42, 0.88, 0.46, 0.006, 0x283744)
    for (let i = -2; i <= 2; i++) side.floor(sign * 19 + i * 0.15, -7.42, 0.067, 0.45, 0.008, 0x758081)
    side.floor(sign * 34, -9.85, 1.23, 0.8, 0.021, 0x786d64)
    side.floor(sign * 34, -9.85, 1.14, 0.71, 0.023, 0x9f9283)
    side.floor(sign * 34, -9.85, 0.05, 0.71, 0.025, 0x786d64)
  }
  s.solid(10.64, -10.64, 0.21, 0.21, 7.5, metal)
  s.box(10.64, 0, -10.64, 0.38, 0.7, 0.38, 0x3b4d5d)
  s.box(9.47, 7.34, -10.64, 2.54, 0.16, 0.17, metal)
  s.box(8.05, 7.31, -10.64, 1.37, 0.22, 0.47, 0x263143)
  s.box(8.05, 7.25, -10.64, 1.14, 0.08, 0.36, s.city.evening ? 0xffefac : 0xffcf75, 0.85, 'light')
  if (s.city.evening) {
    s.halo(8.05, 7.26, -10.64)
    s.glow(8.05, -10.64, 7.6, 7.6, 0.37)
    s.glow(8.05, -10.64, 3.8, 3.8, 0.22)
  }
  s.box(10.42, 3.7, -10.53, 0.46, 1.18, 0.34, 0x242835)
  for (let i = 0; i < 3; i++) {
    s.front(10.42, 3.8 + i * 0.35, -10.35, 0.25, 0.25, i === 0 ? 0x59e692 : 0x643934, i === 0 ? 'light' : 'white')
  }
}

function cables(s: Site, length: number) {
  const lower = 6.72
  for (const height of [7.13, lower]) {
    const node = (i: number, y: number): Point => {
      const u = i / 6
      return [0, height + y - 3.85 * u * (1 - u), -length * u]
    }
    for (let i = 0; i < 6; i++) s.face([node(i, 0), node(i + 1, 0), node(i + 1, 0.048), node(i, 0.048)], metal)
    if (s.city.evening && height === lower) {
      const [x, y, z] = node(3, 0)
      s.box(x, y - 0.18, z, 0.63, 0.2, 0.63, metal)
      s.box(x, y - 0.52, z, 0.41, 0.36, 0.41, 0xffefac, 0.82, 'light')
      s.halo(x, y - 0.35, z)
      s.glow(x, z, 7.6, 6.8, 0.4)
    }
  }
}

function railway(city: City) {
  for (const x of streets) {
    const s = city.site(x, 0)
    for (const offset of [-29, 29]) {
      for (const z of [-11.4, 11.4]) {
        s.solid(offset, z, 1.45, 1.55, 6.25, 0xb7ab95)
        s.box(offset, 5.29, z, 1.96, 0.99, 1.96, 0xd0bfa7)
      }
      s.box(offset, 6.13, 0, 2, 1.07, 24.9, 0x968d83)
      s.box(offset, 6.96, 0, 2.36, 0.38, 25.2, 0xd6c5ab)
      s.shade(offset, 0, 2, 24.9, 6)
    }
    s.box(0, 7.14, 0, 100, 1.32, 6.5, 0xb7aa99)
    for (const side of [-1, 1]) {
      s.box(0, 8.15, side * 3.25, 100, 0.86, 0.25, 0xeee1c4)
      s.box(0, 8.31, side * 3.39, 100, 0.2, 0.13, 0x44776c)
      s.box(0, 8.99, side * 3.25, 100, 0.09, 0.25, metal)
      for (const dz of [-0.69, 0.69]) s.box(0, 8.45, side * 1.55 + dz, 100, 0.15, 0.14, metal)
    }
    for (let i = -2; i <= 2; i++) {
      s.box(i * 20, 8.46, 0, 0.14, 5.18, 0.14, metal)
      s.box(i * 20, 13.5, 0, 0.14, 0.13, 4.9, metal)
    }
    for (const z of [-1.54, 1.54]) s.box(0, 13.4, z, 100, 0.09, 0.05, metal)
  }
  for (const side of [city.site(0, 3.48), city.site(0, -3.48, 2)]) {
    side.box(0, 7.09, 0, 8.35, 2.07, 0.26, ivory)
    side.front(0, 7.17, 0.14, 8.18, 1.92, 0xffffff, 'rail')
  }
  for (const x of [-36, -19, -2]) {
    const car = city.site(x, 1.53)
    car.box(0, 8.6, 0, 15.8, 0.51, 2.13, 0x263445)
    car.box(0, 9, 0, 16.82, 2.99, 2.61, 0xf9ead4)
    car.box(0, 9.23, 0, 16.85, 0.64, 2.67, 0x3a976c)
    car.box(0, 11.97, 0, 16.38, 0.19, 2.57, 0x4eab75)
    car.box(0, 12.13, 0, 8.8, 0.36, 1.78, 0x9babae)
    for (const side of [car, car.at(0, 0, 2)]) {
      side.front(0, 10.06, 1.32, 16.82, 1.54, 0x213447)
      for (let i = -4; i <= 4; i++) {
        if (Math.abs(i) === 3) side.front(i * 1.8, 9.21, 1.35, 1.42, 2.42, 0x216656)
        side.front(i * 1.8, 10.19, 1.38, 1.3, 1.25, city.evening ? 0xffdc94 : 0x518396, 'light', 0.51)
      }
      side.at(0, 0, 1).front(0, 9.96, 8.44, 2.48, 1.78, 0x214261)
    }
  }
}

export function roads(city: City) {
  city.site(0, 0).floor(0, 0, 506, 506, -0.012, 0x525665)
  for (const x of streets) for (const z of streets) {
    for (let turn = 0; turn < 4; turn++) approach(city.site(x, z, turn))
    if (z > -200) for (const dx of [-10.64, 10.64]) cables(city.site(x + dx, z - 10.64), 78.72)
    if (x > -200 && z !== 0) cables(city.site(x - 10.64, z - 10.64, 1), 78.72)
  }
  for (const z of [110.64, 189.36]) {
    const s = city.site(110.64, z)
    s.box(1.52, 5.16, 0, 3.21, 0.89, 0.11, ivory)
    s.front(1.52, 5.2, 0.061, 3.1, 0.8, 0xffffff, 'cameroon')
    s.at(1.52, 0, 2).front(0, 5.2, 0.061, 3.1, 0.8, 0xffffff, 'bole')
  }
  railway(city)
}
