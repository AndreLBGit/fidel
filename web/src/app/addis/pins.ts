import { distance, type Point } from './stories'

export function mapPins(stops: Point[], player: Point, width: number) {
  const spacing = 44
  const grid = Math.max(4, 1 + Math.floor((width - 46) / spacing))
  const step = Math.floor((width - 46) / (grid - 1))
  const inset = (width - step * (grid - 1)) / 2
  const cells: Point[] = []
  for (let i = 0; i < grid; i++) for (let j = 0; j < grid; j++) {
    const p = { x: inset + i * step, z: inset + j * step }
    if (distance(p, player) >= 28) cells.push(p)
  }
  const pins = stops.map(stop => {
    if (!cells.length) return stop
    const nearest = cells.reduce((best, p) => distance(p, stop) < distance(best, stop) ? p : best)
    cells.splice(cells.indexOf(nearest), 1)
    return nearest
  })
  const cost = (i: number, j: number) => distance(stops[i]!, pins[j]!) ** 2
  for (let pass = 0; pass < pins.length; pass++) {
    let changed = false
    for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {
      if (cost(i, j) + cost(j, i) + .01 >= cost(i, i) + cost(j, j)) continue
      const tmp = pins[i]!
      pins[i] = pins[j]!
      pins[j] = tmp
      changed = true
    }
    if (!changed) break
  }
  for (const [i, stop] of stops.entries()) {
    if (stop.x < 23 || stop.z < 23 || stop.x > width - 23 || stop.z > width - 23 || distance(player, stop) < 28) continue
    if (pins.every((p, j) => i === j || Math.abs(p.x - stop.x) >= spacing || Math.abs(p.z - stop.z) >= spacing)) pins[i] = stop
  }
  return pins
}
