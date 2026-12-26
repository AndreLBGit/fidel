import type { Point } from './stories'

// Centers sit on the stop or the nearest free space. A leader points to the exact location.
export function mapPins(stops: Point[], player: Point, width: number) {
  const placed: Point[] = []
  const inset = 23
  const clamp = (v: number) => Math.min(width - inset, Math.max(inset, v))
  function free(x: number, z: number) {
    return Math.hypot(player.x - x, player.z - z) >= 28 &&
      !placed.some(p => Math.abs(p.x - x) < 44 && Math.abs(p.z - z) < 44)
  }
  for (const stop of stops) {
    let found: Point | undefined
    for (let radius = 0; radius < width && !found; radius += 4) {
      const count = radius === 0 ? 1 : 24
      for (let i = 0; i < count; i++) {
        const turn = i * Math.PI * 2 / count
        const x = clamp(stop.x + Math.sin(turn) * radius)
        const z = clamp(stop.z - Math.cos(turn) * radius)
        if (free(x, z)) { found = { x, z }; break }
      }
    }
    placed.push(found ?? stop)
  }
  return placed
}
