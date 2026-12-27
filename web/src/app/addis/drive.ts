import { carriage } from './railway'
import { fieldStop } from './field-guide'
import { nearCrossing } from './bike-route'
import { rayToBlock } from './footprints'
import { angle, limit, move, nearby, objective, resumePose, routeTo, simulationStep, still, travelSpeed, lanesBetweenCrossings, walkable, wrap } from './navigation'
import type { Block, Motion, Spot } from './navigation'
import { distance, type Point, type Pose } from './stories'
import type { Journey } from './journey'
import type { CloseUp, Lens, View } from './view'

export type Dashboard = {
  body: Motion
  heading: number
  near: Spot | undefined
  guiding: boolean
  path: Point[]
}
export interface Controls {
  keys: Set<string>
  stick: { x: number; y: number }
  look: number
  boost: boolean
}

export function controls(): Controls {
  return { keys: new Set<string>(), stick: { x: 0, y: 0 }, look: 0, boost: false }
}

export function clearInputs(input: Controls) {
  input.keys.clear()
  input.stick = { x: 0, y: 0 }
  input.look = 0
  input.boost = false
}

function crossingTraffic(vehicles: View['vehicles'], rider: Motion, speed: number, remaining: number) {
  if (!vehicles?.length || !speed) return false
  const dx = Math.sin(rider.heading) * speed, dz = -Math.cos(rider.heading) * speed
  const horizon = Math.min(.65, remaining / speed)
  return vehicles.some(b => {
    if (!b.axis || !b.speed || b.speed < .2 || Math.abs(b.x - rider.x) > 18 || Math.abs(b.z - rider.z) > 18) return false
    const t = rayToBlock(rider, dx - b.axis.sin * b.speed, dz - b.axis.cos * b.speed, b, 1.05)
    return t < horizon
  })
}

function flowingBend(body: Motion, trail: Point[]) {
  const next = trail[0], after = trail[1]
  if (!next || !after || distance(next, after) < 1.45) return false
  const bend = wrap(angle(next, after) - angle(body, next))
  return Math.abs(bend) <= .72
}

export function createDrive(view: View, initial: Journey, reduced: boolean) {
  const body = still(resumePose(initial, view.blocks))
  let heading = body.heading
  let trail: Point[] = []
  let planned: Spot | undefined
  let guiding = false
  let seconds = 0, onBoard = 0
  let tracking = 0
  let latest = { x: body.x, z: body.z }
  const edge = limit(initial.era)
  const viaCrossings = view.vehicles ? view.blocks.concat(lanesBetweenCrossings) : view.blocks
  const pose = (): Pose => ({ x: body.x, z: body.z, heading: body.heading })
  const snapshot = (sites: Spot[]): Dashboard => ({
    body: { ...body }, heading, near: guiding ? undefined : nearby(body, sites), guiding, path: [...trail],
  })
  const stop = () => {
    guiding = false
    body.speed = 0
    body.turn = 0
  }
  const place = (at: Pose) => {
    Object.assign(body, still(at))
    heading = at.heading
    planned = undefined
    stop()
  }

  function route(target: Spot, avoid: Block[] = []) {
    const blocks = walkable(body, lanesBetweenCrossings, edge, .66) ? viaCrossings : view.blocks
    const path = routeTo(body, target, avoid.length ? blocks.concat(avoid) : blocks, edge)
    if (path.length || blocks === view.blocks) return path
    return routeTo(body, target, avoid.length ? view.blocks.concat(avoid) : view.blocks, edge)
  }

  function plan(target: Spot | undefined) {
    planned = target
    trail = target?.kind === 'gate' ? [target] : target ? route(target) : []
    latest = { x: body.x, z: body.z }
    tracking = 0
  }

  const stopShort = (target: Spot) => target.kind === 'stall' ? .6 : 2.8
  function guide(target: Spot) {
    plan(target)
    guiding = trail.length > 0 && distance(body, target) > stopShort(target) + .1
    return guiding
  }

  function tick(s: Journey, sites: Spot[], input: Controls, delta: number) {
    const dt = simulationStep(delta)
    seconds += dt
    const target = objective(s, sites)
    const has = (...keys: string[]) => Number(keys.some(k => input.keys.has(k)))
    const throttle = has('w', 'arrowup') - has('s', 'arrowdown') || -input.stick.y
    const steer = has('d', 'arrowright') - has('a', 'arrowleft') || input.stick.x
    if (throttle || steer || !target) guiding = false
    if (planned?.id !== target?.id || planned?.x !== target?.x || planned?.z !== target?.z || (!guiding && distance(latest, body) > 12)) plan(target)
    if (guiding && target) {
      while (trail.length > 1 && distance(body, trail[0]!) < .01) trail.shift()
      const flowing = flowingBend(body, trail)
      if (flowing && distance(body, trail[0]!) <= .82) trail.shift()
      const next = trail[0]
      if (!next || distance(body, target) <= stopShort(target)) {
        stop()
        const entry = fieldStop(target.id)
        if (entry) heading = body.heading = angle(body, entry.building)
        if (target.counter) heading = body.heading = angle(body, target.counter)
        return 'arrived'
      }
      const turn = wrap(angle(body, next) - body.heading)
      const change = Math.max(-dt * 3, Math.min(dt * 3, turn))
      body.heading = wrap(body.heading + change)
      body.turn = change / Math.max(.001, dt * 3)
      const junction = nearCrossing(body)
      const desired = Math.min(travelSpeed(body, s.mode, s.owned, edge), junction ? 7 : Infinity)
      const remaining = Math.min(distance(body, next), distance(body, target) - stopShort(target) + .15)
      const through = flowing ? 5.5 : 0
      const speed = Math.min(desired, Math.sqrt(through ** 2 + 24 * remaining), body.speed + dt * 14)
      const step = Math.min(remaining, speed * dt)
      const pos = { x: body.x + Math.sin(body.heading) * step, z: body.z - Math.cos(body.heading) * step }
      if (Math.abs(turn - change) > .001 && (body.speed < .1 || Math.abs(turn) > .84)) {
        body.speed = 0
      } else if (junction && crossingTraffic(view.vehicles, body, desired, remaining)) {
        body.speed = 0
        tracking = 0
      } else if (walkable(pos, view.blocks, edge) && (!view.vehicles || walkable(pos, view.vehicles, edge))) {
        Object.assign(body, pos)
        body.speed = step / Math.max(dt, .001)
        tracking = 0
      } else {
        tracking += dt
        body.speed = 0
        if (tracking > .65) {
          const detour = route(target, view.vehicles)
          if (!detour.length) { stop(); return 'blocked' }
          trail = detour
          tracking = 0
        }
      }
    } else if (throttle || steer || body.speed || body.turn) {
      while (trail.length > 1 && distance(body, trail[0]!) < 1.5) trail.shift()
      const approach = !s.earned && !s.relay && s.mode === 'bike' && target?.id === 'hana' && distance(body, target) < 8
      const power = approach ? Math.min(throttle, 3 / travelSpeed(body, s.mode, s.owned, edge)) : throttle
      const boost = !approach && (input.boost || !!has('shift'))
      move(body, s.mode, s.owned, power, steer, boost, dt, view.blocks, edge, view.vehicles)
      if (!steer && Math.abs(body.turn) < .0001) body.turn = 0
    }
    const yaw = body.heading + input.look
    heading = reduced ? yaw : wrap(heading + wrap(yaw - heading) * (1 - Math.exp(-12 * dt)))
  }

  return {
    tick, snapshot, stop, guide, pose, place, route, blocks: view.blocks,
    atRest(input: Controls) {
      return !guiding && !body.speed && !body.turn && !input.keys.size && !input.stick.x && !input.stick.y &&
        Math.abs(wrap(heading - body.heading - input.look)) < .0005
    },
    render(s: Journey, sites: Spot[], replay?: number, lens?: Lens, shot?: CloseUp) {
      view.trace?.(body, !lens && !shot && planned?.kind !== 'gate' && s.directions !== false ? trail : [])
      if (lens?.club) {
        const { player, time } = lens.club
        view.draw({ ...s, mode: 'walk', follow: 'free' }, player, [], time, player.heading, undefined, lens)
        return
      }
      if (lens?.train) {
        const car = carriage(lens.train)
        const pose = still({ x: car.x, z: car.z, heading: Math.PI - car.yaw })
        seconds += Math.max(0, lens.train.time - onBoard)
        onBoard = lens.train.time
        view.draw(s, pose, sites, seconds, pose.heading, undefined, lens)
        return
      }
      onBoard = 0
      view.draw(s, body, sites, seconds, heading, replay, lens, shot)
    },
    dispose: view.dispose,
  }
}

export type Drive = ReturnType<typeof createDrive>
