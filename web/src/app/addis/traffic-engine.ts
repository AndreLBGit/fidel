import { streets, type Block } from './navigation'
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

interface Vehicle {
  model: Model
  block: Block
  yaw: number
  speed: number
  roll: number
  braking: boolean
}

type Axis = keyof Point
interface Crossing {
  phase: number
  occupied: Axis | null
}

interface Lane {
  along: Axis
  across: Axis
  sign: 1 | -1
  crossings: Crossing[]
  cars: Vehicle[]
}

const fleet: Model[] = ['minibus', 'coral', 'taxi', 'minibus', 'jade', 'bus', 'ivory', 'taxi', 'minibus', 'jade', 'coral']
const riderGap = 1.6
const lateralGap = 1.05
const stopLine = 10.5
const braking = 3.5
const edge = 250

function makeLanes() {
  const junctions = streets.map((_, row) => streets.map((_, col): Crossing =>
    ({ phase: (row * 7 + col * 5) % 18, occupied: null })))
  const lanes: Lane[] = []
  for (const along of ['x', 'z'] as const) {
    const across = along === 'x' ? 'z' : 'x'
    for (const [index, road] of streets.entries()) {
      for (const sign of [1, -1] as const) {
        const offset = road + (along === 'x' ? sign : -sign) * 3.5
        const yaw = along === 'x' ? -sign * Math.PI / 2 : sign === 1 ? Math.PI : 0
        const crossings = along === 'x' ? junctions[index]! : junctions.map(row => row[index]!)
        const cars: Vehicle[] = []
        for (const at of [-146, -48, 46, 147]) {
          const seed = lanes.length * 7 + cars.length * 3
          const departing = along === 'z' && road === 100 && sign === -1 && at === -146
          const model = departing ? 'minibus' : fleet[seed % fleet.length]!
          const { length, width, cruise } = models[model]
          const position = sign * (departing ? at : at + seed * 17 % 31 - 15)
          const block = along === 'x'
            ? { x: position, z: offset, w: length, d: width }
            : { x: offset, z: position, w: width, d: length }
          cars.push({ model, block, yaw, speed: departing ? 0 : cruise, roll: 0, braking: departing })
        }
        lanes.push({ along, across, sign, crossings, cars })
      }
    }
  }
  return { lanes, junctions: junctions.flat() }
}

function drive(lane: Lane, car: Vehicle, ahead: Vehicle, rider: Point & { speed?: number }, time: number, dt: number) {
  const { along, across, sign } = lane
  const { block } = car
  const { length, width, cruise, radius } = models[car.model]
  const position = block[along]
  const spacing = sign * (ahead.block[along] - position)
  const bumper = length / 2
  let clearance = (spacing < 0 ? spacing + edge * 2 : spacing) - bumper - models[ahead.model].length / 2 - 2

  const toRider = sign * (rider[along] - position)
  if (toRider > 0 && Math.abs(rider[across] - block[across]) < width / 2 + lateralGap) {
    clearance = Math.min(clearance, toRider - bumper - riderGap)
  }

  const street = sign * Math.round(sign * position / 100)
  const junction = lane.crossings[street + 2]!
  const line = sign * (street * 100 - position) - stopLine - bumper
  const green = Math.floor((time + junction.phase) / 9) % 2 === 0 ? 'x' : 'z'
  const yieldDistance = 24 + Math.abs(rider.speed ?? 0)
  const crosswalk = Math.abs(rider[along] - street * 100) < yieldDistance &&
    Math.abs(rider[across] - block[across]) < yieldDistance + 3.5
  if (line >= -1e-6 && (crosswalk || green !== along || (junction.occupied && junction.occupied !== along))) {
    clearance = Math.min(clearance, line)
  }

  const space = Math.max(0, clearance)
  const speed = Math.min(cruise, car.speed + 2.4 * dt, Math.sqrt(2 * braking * space), space / dt)
  car.braking = speed < car.speed || speed < 0.1
  car.speed = speed
  car.roll -= speed * dt / radius
  const next = sign * position + speed * dt
  block[along] = sign * (next >= edge ? next - edge * 2 : next)
}

export function makeFleet() {
  const { lanes, junctions } = makeLanes()
  const cars = lanes.flatMap(lane => lane.cars)
  let previous: number | undefined

  function advance(time: number, rider: Point) {
    if (previous === undefined) {
      for (const { along, across, sign, cars } of lanes) {
        for (const { model, block } of cars) {
          const { width, length } = models[model]
          if (Math.abs(rider[across] - block[across]) < width / 2 + lateralGap &&
              Math.abs(rider[along] - block[along]) < length / 2 + riderGap) {
            block[along] = rider[along] - sign * (length / 2 + riderGap)
          }
        }
      }
    }
    const elapsed = Math.min(time - (previous ?? 0), 30)
    previous = time
    if (elapsed <= 0) return
    const steps = Math.ceil(elapsed * 20)
    const dt = elapsed / steps
    for (let i = 0; i < steps; i++) {
      for (const junction of junctions) junction.occupied = null
      for (const { along, sign, crossings, cars } of lanes) {
        for (const car of cars) {
          const position = car.block[along]
          const street = sign * Math.round(sign * position / 100)
          if (Math.abs(position - street * 100) < stopLine + models[car.model].length / 2 - 1e-6) {
            crossings[street + 2]!.occupied = along
          }
        }
      }
      for (const lane of lanes) {
        const queue = lane.cars
        for (let j = 0; j < queue.length; j++) {
          drive(lane, queue[j]!, queue[(j + 1) % queue.length]!, rider, time - elapsed + i * dt, dt)
        }
      }
    }
  }

  return { cars, advance }
}
