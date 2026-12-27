import { localNames, streetAt } from './city-plan'
import { angle, wrap } from './navigation'
import { distance, type Point } from './stories'

export type Instruction = 'Start' | 'Continue' | 'Keep left' | 'Keep right' | 'Turn left' | 'Turn right' | 'Turn around'
export type Step = { instruction: Instruction; road: string; am?: string; start: number; length: number; heading: number }
export const turnSymbol = { Start: '↑', Continue: '↑', 'Keep left': '↖', 'Keep right': '↗', 'Turn left': '↰', 'Turn right': '↱', 'Turn around': '↶' }

function instruction(change: number): Instruction {
  const radians = Math.abs(change)
  if (radians > 2.65) return 'Turn around'
  if (radians > .78) return change > 0 ? 'Turn right' : 'Turn left'
  if (radians > .39) return change > 0 ? 'Keep right' : 'Keep left'
  return 'Continue'
}

export function directions(from: Point, path: readonly Point[]) {
  const steps: Step[] = []
  let previous = from, heading = 0, length = 0, crossing = 0
  for (const p of path) {
    const d = distance(previous, p)
    if (d < .001) continue
    const bearing = angle(previous, p)
    const last = steps.at(-1)
    const current = streetAt({ x: (previous.x + p.x) / 2, z: (previous.z + p.z) / 2 })
    const name = current.road.streetName
    const alignment = Math.abs(current.road.sin * Math.sin(bearing) - current.road.cos * Math.cos(bearing))
    if (last && d < 14 && alignment < .97 && p !== path.at(-1)) {
      crossing += d
      length += d
      previous = p
      continue
    }
    const approach = p === path.at(-1) && d < 6
    const turn = last ? instruction(wrap(bearing - heading)) : 'Start'
    if (last && (approach || d < 3 || (name === last.road && Math.abs(wrap(bearing - heading)) < .78))) {
      last.length += d + crossing
    } else {
      steps.push({ instruction: turn, road: name, am: localNames[name], start: length - crossing, length: d + crossing, heading: bearing })
    }
    crossing = 0
    if (d >= 3 || !last) heading = bearing
    length += d
    previous = p
  }
  if (crossing && steps.length) steps[steps.length - 1]!.length += crossing
  return { length, steps }
}

export function nextTurn(from: Point & { heading: number }, path: Point[]) {
  const { length, steps } = directions(from, path)
  const first = steps[0]
  if (!first || length < 18) return
  const turn = instruction(wrap(first.heading - from.heading))
  if (turn !== 'Continue' && first.length > 3)
    return { instruction: turn, road: first.road, in: 0, length }
  const next = steps[1]
  if (next && next.start <= 65)
    return { instruction: next.instruction, road: next.road, in: Math.round(next.start), length }
  return { instruction: 'Continue' as const, road: first.road, in: 0, length }
}

export const markerCount = 9

export function arrows(from: Point, path: readonly Point[], paint: (x: number, z: number, heading: number) => void) {
  if (!path.length || distance(from, path[path.length - 1]!) < 15) return
  let start = from, along = 0, count = 0, last = -5
  for (const end of path) {
    const length = distance(start, end)
    const heading = angle(start, end)
    for (let d = length - 2 - 5 * Math.floor((length - 2) / 5); d < length; d += 5) {
      if (along + d > markerCount * 5) return
      if (along + d >= 2 && d >= .65 && along + d - last > 3) {
        paint(start.x + (end.x - start.x) * d / length, start.z + (end.z - start.z) * d / length, heading)
        last = along + d
        if (++count === markerCount) return
      }
    }
    along += length
    if (along > markerCount * 5) break
    start = end
  }
}
