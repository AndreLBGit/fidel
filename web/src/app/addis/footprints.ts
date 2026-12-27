import type { Bearing } from './city-plan'
import type { Point } from './stories'

export interface Block extends Point {
  w: number
  d: number
  axis?: Bearing
}

const north = { sin: 0, cos: 1 }

export function extent(b: Block) {
  if (!b.axis) return b
  const sin = Math.abs(b.axis.sin), cos = Math.abs(b.axis.cos)
  return { w: b.w * cos + b.d * sin, d: b.d * cos + b.w * sin }
}

export function inside(x: number, z: number, b: Block, margin: number) {
  const dx = x - b.x, dz = z - b.z
  const w = b.w / 2 + margin, d = b.d / 2 + margin
  if (!b.axis) return Math.abs(dx) < w && Math.abs(dz) < d
  const { sin, cos } = b.axis
  return Math.abs(dx * cos - dz * sin) < w && Math.abs(dx * sin + dz * cos) < d
}

export function overlaps(a: Block, b: Block, gap = 0) {
  const x = b.x - a.x, z = b.z - a.z
  const range = (a.w + a.d + b.w + b.d) / 2 + gap
  if (Math.abs(x) > range || Math.abs(z) > range) return false
  const u = a.axis ?? north, v = b.axis ?? north
  const cos = Math.abs(u.sin * v.sin + u.cos * v.cos)
  const sin = Math.abs(u.cos * v.sin - u.sin * v.cos)
  return Math.abs(x * u.cos - z * u.sin) < (a.w + b.w * cos + b.d * sin) / 2 + gap &&
    Math.abs(x * u.sin + z * u.cos) < (a.d + b.d * cos + b.w * sin) / 2 + gap &&
    Math.abs(x * v.cos - z * v.sin) < (b.w + a.w * cos + a.d * sin) / 2 + gap &&
    Math.abs(x * v.sin + z * v.cos) < (b.d + a.d * cos + a.w * sin) / 2 + gap
}

export function rayToBlock(p: Point, dx: number, dz: number, b: Block, margin: number) {
  const { sin, cos } = b.axis ?? north
  const x = (b.x - p.x) * cos - (b.z - p.z) * sin
  const z = (b.x - p.x) * sin + (b.z - p.z) * cos
  const w = b.w / 2 + margin, d = b.d / 2 + margin
  const invX = 1 / (dx * cos - dz * sin || 1e-12)
  const invZ = 1 / (dx * sin + dz * cos || 1e-12)
  const left = (x - w) * invX, right = (x + w) * invX
  const top = (z - d) * invZ, bottom = (z + d) * invZ
  const near = Math.max(0, Math.min(left, right), Math.min(top, bottom))
  return near < Math.min(Math.max(left, right), Math.max(top, bottom)) ? near : Infinity
}

export const cellKey = (x: number, z: number) => Math.floor(x / 8) + Math.floor(z / 8) * 256
const cache = new WeakMap<Block[], Map<number, Block[]>>()

export function district(blocks: Block[]) {
  const saved = cache.get(blocks)
  if (saved) return saved
  const cells = new Map<number, Block[]>()
  for (const b of blocks) {
    const { w, d } = extent(b)
    const minX = Math.floor((b.x - w / 2 - 1) / 8)
    const minZ = Math.floor((b.z - d / 2 - 1) / 8)
    for (let x = minX; x <= Math.floor((b.x + w / 2 + 1) / 8); x++) {
      for (let z = minZ; z <= Math.floor((b.z + d / 2 + 1) / 8); z++) {
        const key = x + z * 256
        const entries = cells.get(key)
        if (entries) entries.push(b)
        else cells.set(key, [b])
      }
    }
  }
  cache.set(blocks, cells)
  return cells
}
