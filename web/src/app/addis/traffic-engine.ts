import { signalAt } from './signals'
import { cityLimit, corners, local, vehicleOffset, type Bearing, type Junction } from './city-plan'
import { locate, routes, type Lane, type Segment } from './circulation'
import { inside, overlaps, type Block } from './footprints'
import type { Point } from './stories'

const sedan = { width: 1.84, length: 4.36, axle: 1.35, radius: 0.32, cruise: 9 }
export const models = {
  minibus: { width: 2, length: 5.14, axle: 1.57, radius: 0.36, cruise: 7 },
  bus: { width: 2.5, length: 10.8, axle: 3.19, radius: 0.51, cruise: 6.5 },
  taxi: sedan,
  coral: sedan,
  jade: sedan,
  ivory: sedan,
}
export type Model = keyof typeof models

type Hull = Block & { axis: Bearing; speed: number }
interface Vehicle {
  model: Model
  block: Hull
  yaw: number
  speed: number
  roll: number
  braking: boolean
  lane: Lane
  index: number
  along: number
  junction?: Junction
  entry?: Segment
  tail?: { entry: Segment; release: number }
  release: number
}

const fleet: Model[] = ['minibus', 'coral', 'taxi', 'minibus', 'jade', 'bus', 'ivory', 'taxi', 'minibus', 'jade', 'coral']
const riderGap = 1.6

function advanceCar(car: Vehicle, next: number) {
  const { x, z, sin, cos, index } = locate(car.lane, next, car.index)
  car.index = index
  car.along = next
  car.block.x = x
  car.block.z = z
  car.block.axis.sin = sin
  car.block.axis.cos = cos
  car.yaw = Math.atan2(-sin, -cos)
}

function makeCars() {
  const cars: Vehicle[] = []
  for (const [i, lane] of routes().entries()) {
    const count = Math.max(1, Math.round(lane.length / 96))
    for (let j = 0; j < count; j++) {
      const model = fleet[(cars.length + i) % fleet.length]!
      const { width, length } = models[model]
      const block = { x: 0, z: 0, w: width, d: length, speed: 0, axis: { sin: 0, cos: 1 } }
      const car = { model, block, release: 0, junction: undefined, yaw: 0, speed: 0, roll: 0, braking: false, lane, index: 0, along: 0 }
      const stop = lane.segments.find(s => Math.abs(local(corners.edna, s).x - vehicleOffset) < .2 && s.length > 40)
      const first = !i && stop ? stop.end - stop.length + local(corners.edna, stop).z - 46 : (i * 27 + 17)
      for (let attempt = 0; attempt < 18; attempt++) {
        advanceCar(car, (first + j * lane.length / count + attempt * 7) % lane.length)
        const edge = lane.segments[car.index]!
        if (edge.length < 12 || edge.end - car.along < edge.setback + length / 2 + 2 || car.along - (edge.end - edge.length) < length / 2 ||
          cars.some(c => overlaps(c.block, block, 6))) continue
        cars.push(car)
        break
      }
    }
  }
  return cars
}

function exitBlocked(car: Vehicle, cars: Vehicle[]) {
  const { lane, index } = car
  const turn = lane.segments[index]!
  const exit = locate(lane, (turn.end + turn.release + 2 + car.block.d / 2) % lane.length, index)
  const { sin, cos } = exit
  for (const other of cars) {
    if (other === car) continue
    const { x, z, w, d } = other.block
    const dx = x - exit.x, dz = z - exit.z
    if (Math.abs(dx) > 15 || Math.abs(dz) > 15) continue
    if (Math.abs(dx * cos - dz * sin) < (car.block.w + w) / 2 + .4 &&
      Math.abs(dx * sin + dz * cos) < (car.block.d + d) / 2 + 2) return true
  }
  return false
}

function riderInTurn(car: Vehicle, rider: Point & { speed?: number }, junction: Junction) {
  const pace = Math.abs(rider.speed ?? 0)
  const d = (junction.x - rider.x) ** 2 + (junction.z - rider.z) ** 2
  if (d > (22 + pace) ** 2) return false
  if (pace > .5 || d < 7 ** 2) return true

  const { lane, index, block } = car
  let left = lane.segments[index]!.release + block.d + 2
  let i = index
  while (left > 0) {
    if (++i >= lane.segments.length) i = 0
    const edge = lane.segments[i]!
    const dx = rider.x - edge.x, dz = rider.z - edge.z
    const along = dx * edge.sin + dz * edge.cos
    const across = Math.abs(dx * edge.cos - dz * edge.sin)
    if (along >= -riderGap && along <= Math.min(edge.length, left) + riderGap && across < block.w / 2 + 1.05) return true
    left -= edge.length
  }
  return false
}

const lookAhead = 27
const refreshSeconds = .5
const fastest = Math.max(...Object.values(models).map(model => model.cruise))
const cellWidth = Math.ceil(lookAhead + fastest * refreshSeconds)
const rowStride = 2 * Math.ceil(cityLimit / cellWidth) + 5

function neighborhood() {
  const cells = new Map<number, Vehicle[]>()
  const key = (car: Vehicle) => Math.floor(car.block.x / cellWidth) + rowStride * Math.floor(car.block.z / cellWidth)
  let refresh = 0
  return {
    advance(cars: Vehicle[], dt: number) {
      refresh -= dt
      if (refresh > 0) return
      refresh = refreshSeconds - dt
      for (const members of cells.values()) members.length = 0
      for (const car of cars) {
        const center = key(car)
        for (let row = center - rowStride; row <= center + rowStride; row += rowStride) for (let k = row - 1; k <= row + 1; k++) {
          const group = cells.get(k)
          if (group) group.push(car)
          else cells.set(k, [car])
        }
      }
    },
    near(car: Vehicle) { return cells.get(key(car))! },
  }
}

function conflictsWith(road: Segment, crossing: Segment) {
  return road === crossing ? road.singleOccupancy : road.conflicts.has(crossing)
}

function drive(cars: Vehicle[], neighbors: Vehicle[], car: Vehicle, rider: Point & { speed?: number }, time: number, dt: number) {
  const { lane, along, block, index } = car
  const { length, width, cruise, radius } = models[car.model]
  const { sin, cos } = block.axis
  const road = lane.segments[index]!
  const j = road.crossing
  const bumper = length / 2
  let clearance = 100
  const x = rider.x - block.x, z = rider.z - block.z
  const forward = x * sin + z * cos
  if (forward > 0 && Math.abs(x * cos - z * sin) < width / 2 + 1.05) clearance = forward - bumper - riderGap
  const line = road.end - along - bumper - road.setback
  if (j && line < 30 && j !== car.junction) {
    const green = !road.signal || signalAt(time, j, road.signal) === 'go'
    const conflicts = cars.some(c => c !== car && (
      (c.junction === j && c.entry && conflictsWith(road, c.entry)) ||
      (c.tail && c.tail.entry.crossing === j && conflictsWith(road, c.tail.entry))))
    if (!green || conflicts || riderInTurn(car, rider, j) || (line < 8 && exitBlocked(car, cars))) {
      clearance = Math.min(clearance, line)
    }
  }

  for (const other of neighbors) {
    if (other === car) continue
    const dx = other.block.x - block.x, dz = other.block.z - block.z
    if (Math.abs(dx) > lookAhead || Math.abs(dz) > lookAhead) continue
    const ahead = dx * sin + dz * cos
    if (ahead <= 0 || Math.abs(dx * cos - dz * sin) >= (width + other.block.w) / 2 + .75) continue
    const axis = other.block.axis
    if (axis.sin * sin + axis.cos * cos > .8) {
      clearance = Math.min(clearance, ahead - bumper - other.block.d / 2 - 1.7)
    }
  }
  const space = Math.max(0, clearance)
  const speed = Math.min(road.length < 6 ? 5.5 : cruise, car.speed + 2.4 * dt, Math.sqrt(7 * space), space / dt)
  car.braking = speed < car.speed || speed < .1
  car.speed = speed
  if (speed === 0) return
  advanceCar(car, (along + speed * dt) % lane.length)
  if (inside(rider.x, rider.z, block, .94) || neighbors.some(c => c !== car && overlaps(block, c.block, .28))) {
    advanceCar(car, along)
    car.speed = 0
    car.braking = true
    return
  }
  if (j && car.junction !== j && speed * dt > line + 1e-8) {
    if (car.junction && car.entry) car.tail = { entry: car.entry, release: car.release }
    car.junction = j
    car.entry = road
    car.release = road.release + length + road.setback
  }
  if (car.tail && (car.tail.release -= speed * dt) <= 0) car.tail = undefined
  if (car.junction && (car.release -= speed * dt) <= 0) car.junction = undefined
  car.roll -= speed * dt / radius
}

export function makeFleet() {
  const cars = makeCars()
  const grid = neighborhood()
  let previous: number | undefined
  function advance(time: number, rider: Point) {
    if (previous === undefined) {
      for (const car of cars) {
        if (!inside(rider.x, rider.z, car.block, 1.05)) continue
        for (let i = 0; i < 30; i++) {
          advanceCar(car, (car.along + car.lane.length - 3) % car.lane.length)
          if (!inside(rider.x, rider.z, car.block, riderGap) && !cars.some(c => c !== car && overlaps(car.block, c.block, 2))) break
        }
      }
    }
    const elapsed = Math.min(time - (previous ?? 0), 30)
    previous = time
    if (elapsed <= 0) return
    const steps = Math.max(1, Math.ceil(elapsed * 20 - 1e-8))
    const dt = elapsed / steps
    for (let i = 0; i < steps; i++) {
      grid.advance(cars, dt)
      for (const car of cars) drive(cars, grid.near(car), car, rider, time - elapsed + i * dt, dt)
    }
    for (const car of cars) car.block.speed = car.speed
  }
  return { cars, advance }
}
