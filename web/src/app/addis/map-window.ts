import { localNames, mapExtent, roads } from './city-plan'
import { distance, type Point } from './stories'
import { addresses } from './addresses'
import { fieldStops } from './field-guide'
import { nationalMuseum } from './city-layout'

export type Window = Point & { zoom: number }

export function frame(center: Point, zoom: number): Window {
  const power = Math.max(1, Math.min(8, zoom))
  const range = mapExtent * (1 - 1 / power)
  const clamp = (v: number) => Math.max(-range, Math.min(range, v))
  return { x: clamp(center.x), z: clamp(center.z), zoom: power }
}

export function projection(window: Window, width: number, extent = mapExtent) {
  const span = extent / window.zoom
  const scale = width / (2 * span)
  const locate = (p: Point) => ({
    x: (p.x - window.x) * scale + width / 2,
    z: (p.z - window.z) * scale + width / 2,
  })
  const world = (x: number, y: number) => ({
    x: window.x + (x - width / 2) / scale,
    z: window.z + (y - width / 2) / scale,
  })
  const viewBox = [window.x - span, window.z - span, 2 * span, 2 * span].join(' ')
  return { locate, world, scale, viewBox }
}

type Label = Point & { name: string; angle: number; half: number }

const features = [
  ...fieldStops.map(s => ({ at: s.building, name: s.name, am: s.am, rail: false })),
  ...addresses.filter(a => a.kind === 'Landmark' || a.kind === 'Station').map(a => ({
    at: a.name === 'National Museum' ? nationalMuseum : a.at, name: a.name, am: a.am, rail: a.kind === 'Station',
  })),
]

export function featureLabels(view: Window, width: number, occupied: Point[], amharic: boolean) {
  const placed: Array<Point & { name: string; half: number; rail: boolean }> = []
  if (view.zoom < 4) return placed
  const { locate } = projection(view, width)
  for (const site of features) {
    const name = amharic ? site.am : site.name
    const half = name.length * (amharic ? 5.4 : 3.36) + 5
    const center = locate(site.at)
    if (center.x < 0 || center.x > width || center.z < 0 || center.z > width) continue
    for (const shift of site.rail ? [-16, 16] : [0, -13, 13]) {
      const x = center.x, z = center.z + shift
      if (x - half < 4 || x + half > width - 4 || z < 14 || z > width - 14 ||
        (x + half > width - 48 && z < 45) || (Math.abs(z - width / 2) < 18 && Math.abs(x - width / 2) < half + 6)) continue
      if (occupied.some(p => Math.abs(p.x - x) < half + 18 && Math.abs(p.z - z) < 25)) continue
      if (placed.some(p => Math.abs(p.x - x) < half + p.half + 6 && Math.abs(p.z - z) < 21)) continue
      placed.push({ x, z, name, half, rail: site.rail })
      break
    }
  }
  return placed
}

export function streetLabels(window: Window, width: number, occupied: Point[], amharic = false,
  features: ReturnType<typeof featureLabels> = []) {
  const placed: Label[] = []
  if (window.zoom === 1) return placed
  const { locate, scale } = projection(window, width)
  for (const road of roads) {
    const name = amharic ? localNames[road.streetName] ?? road.streetName : road.streetName
    const half = name.length * (amharic ? 4.9 : 2.95) + 4
    const length = road.length * scale
    if (length < 2 * half || placed.some(p => p.name === name)) continue
    const start = locate(road.a)
    let angle = Math.atan2(road.cos, road.sin) * 180 / Math.PI
    if (angle > 90) angle -= 180
    if (angle < -90) angle += 180
    const dx = Math.abs(road.sin) * half + 8, dz = Math.abs(road.cos) * half + 8
    for (const t of [.5, .33, .67, .18, .82]) {
      if (length * Math.min(t, 1 - t) < half) continue
      const x = start.x + road.sin * length * t
      const z = start.z + road.cos * length * t
      if (x < dx || x > width - dx || z < dz || z > width - dz || x + dx > width - 50 && z - dz < 44) continue
      if (features.some(p => Math.abs(p.x - x) < dx + p.half && Math.abs(p.z - z) < dz + 9)) continue
      if (placed.some(p => distance(p, { x, z }) < p.half + half + 10)) continue
      if (occupied.some(p => {
        const east = p.x - x, south = p.z - z
        return Math.abs(east * road.sin + south * road.cos) < half + 16 &&
          Math.abs(east * road.cos - south * road.sin) < 25
      })) continue
      placed.push({ x, z, angle, half, name })
      break
    }
  }
  return placed
}
