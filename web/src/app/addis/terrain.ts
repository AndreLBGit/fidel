import type { Point } from './stories'

// Median elevations in metres from the 15 × 15 SRTM samples around each
// grid point. 80 map units = .008 degrees. See ADDIS-MAP.md for the sources.
// Rows run north to south. Yeka's high ground is in the upper right.
const levels = [
  [2558, 2571, 2557, 2536, 2513, 2539, 2527, 2517, 2542, 2605, 2723],
  [2509, 2517, 2503, 2504, 2492, 2495, 2461, 2463, 2521, 2685, 2700],
  [2477, 2473, 2463, 2478, 2455, 2462, 2463, 2442, 2539, 2658, 2633],
  [2449, 2453, 2440, 2428, 2422, 2438, 2414, 2407, 2447, 2491, 2500],
  [2390, 2416, 2402, 2388, 2367, 2420, 2381, 2382, 2388, 2391, 2443],
  [2372, 2376, 2356, 2367, 2348, 2365, 2363, 2362, 2358, 2362, 2364],
  [2346, 2330, 2341, 2348, 2350, 2353, 2337, 2348, 2353, 2341, 2355],
  [2336, 2326, 2300, 2312, 2328, 2344, 2332, 2332, 2345, 2324, 2339],
  [2320, 2310, 2302, 2294, 2307, 2320, 2324, 2316, 2334, 2324, 2323],
  [2275, 2281, 2263, 2290, 2298, 2304, 2305, 2327, 2328, 2325, 2322],
  [2256, 2229, 2261, 2277, 2287, 2272, 2294, 2312, 2324, 2322, 2310],
]

const spacing = 80
const datum = 2365
const scale = 11

export function altitude(x: number, z: number) {
  const u = Math.max(0, Math.min(10, x / spacing + 5))
  const v = Math.max(0, Math.min(10, z / spacing + 5))
  const col = Math.min(9, Math.floor(u)), row = Math.min(9, Math.floor(v))
  const fx = u - col, fz = v - row
  const top = levels[row]!, bottom = levels[row + 1]!
  const ne = top[col + 1]!, sw = bottom[col]!
  if (fx + fz < 1) return (1 - fx - fz) * top[col]! + ne * fx + sw * fz
  return (fx + fz - 1) * bottom[col + 1]! + ne * (1 - fz) + sw * (1 - fx)
}

export const heightAt = (x: number, z: number) => (altitude(x, z) - datum) / scale
export const groundAt = ({ x, z }: Point) => heightAt(x, z)

export function slope({ x, z }: Point, heading: number, span = 2) {
  const dx = Math.sin(heading) * span / 2, dz = -Math.cos(heading) * span / 2
  return (heightAt(x + dx, z + dz) - heightAt(x - dx, z - dz)) / span
}

export type Vertex = [x: number, y: number, z: number, light: number, alpha: number, u: number, v: number]

export function drape(face: Vertex[], emit: (polygon: Vertex[]) => void, axis = 0): void {
  for (; axis < 3; axis++) {
    const project = axis === 0 ? (p: Vertex) => p[0] : axis === 1 ? (p: Vertex) => p[2] : (p: Vertex) => p[0] + p[2]
    let min = Infinity, max = -Infinity
    for (const p of face) {
      const d = project(p)
      if (d < min) min = d
      if (d > max) max = d
    }
    const cut = (Math.floor((min + 1e-7) / spacing) + 1) * spacing
    if (cut >= max - 1e-7) continue
    const left: Vertex[] = [], right: Vertex[] = []
    let a = face[face.length - 1]!, da = project(a) - cut
    for (const b of face) {
      const db = project(b) - cut
      if (da * db < 0) {
        const t = da / (da - db)
        const p = a.map((value, i) => value + (b[i]! - value) * t) as Vertex
        left.push(p)
        right.push(p)
      }
      if (db <= 0) left.push(b)
      if (db >= 0) right.push(b)
      a = b
      da = db
    }
    drape(left, emit, axis + 1)
    drape(right, emit, axis)
    return
  }
  emit(face)
}
