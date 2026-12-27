import { angle, limit, move, nearby, objective, routeTo, still, topSpeed, lanesBetweenCrossings, walkable, wrap } from './navigation'
import type { Block, Motion, Spot } from './navigation'
import { distance, pastGate, start, type Point, type Pose } from './stories'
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

export function createDrive(view: View, initial: Journey, reduced: boolean) {
  const body = still(initial.pose)
  let heading = body.heading
  let trail: Point[] = []
  let planned: Spot | undefined
  let guiding = false
  let seconds = 0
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
  if (!walkable(body, view.blocks, edge)) place(initial.era === 'today' ? start : { ...pastGate, heading: 0 })

  function route(target: Spot, avoid: Block[] = []) {
    const blocks = walkable(body, lanesBetweenCrossings, edge, .66) ? viaCrossings : view.blocks
    const path = routeTo(body, target, avoid.length ? blocks.concat(avoid) : blocks, edge)
    if (path.length || blocks === view.blocks) return path
    return routeTo(body, target, avoid.length ? view.blocks.concat(avoid) : view.blocks, edge)
  }

  function plan(target: Spot | undefined) {
    planned = target
    trail = target ? route(target) : []
    latest = { x: body.x, z: body.z }
    tracking = 0
  }

  function guide(target: Spot) {
    plan(target)
    guiding = trail.length > 0 && distance(body, target) > 2.9
    return guiding
  }

  function tick(s: Journey, sites: Spot[], input: Controls, delta: number) {
    const dt = Math.min(delta, .1)
    seconds += dt
    const target = objective(s, sites)
    const has = (...keys: string[]) => Number(keys.some(k => input.keys.has(k)))
    const throttle = has('w', 'arrowup') - has('s', 'arrowdown') || -input.stick.y
    const steer = has('d', 'arrowright') - has('a', 'arrowleft') || input.stick.x
    if (throttle || steer || !target) guiding = false
    if (planned?.id !== target?.id || planned?.x !== target?.x || planned?.z !== target?.z || (!guiding && distance(latest, body) > 12)) plan(target)
    if (guiding && target) {
      while (trail.length > 1 && distance(body, trail[0]!) < .01) trail.shift()
      const next = trail[0]
      if (!next || distance(body, target) <= 2.8) {
        stop()
        return 'arrived'
      }
      const turn = wrap(angle(body, next) - body.heading)
      const change = Math.max(-dt * 3, Math.min(dt * 3, turn))
      body.heading = wrap(body.heading + change)
      body.turn = change / Math.max(.001, dt * 3)
      const junction = Math.abs(body.x - Math.round(body.x / 100) * 100) < 16 &&
        Math.abs(body.z - Math.round(body.z / 100) * 100) < 16
      const desired = Math.min(topSpeed(s.mode, s.owned), junction ? 7 : Infinity)
      const remaining = Math.min(distance(body, next), distance(body, target) - 2.65)
      const step = Math.min(remaining, Math.min(desired, Math.sqrt(24 * remaining), body.speed + dt * 14) * dt)
      const pos = { x: body.x + Math.sin(body.heading) * step, z: body.z - Math.cos(body.heading) * step }
      if (Math.abs(turn - change) > .001) {
        body.speed = 0
      } else if (walkable(pos, view.blocks, edge) && (!view.vehicles || walkable(pos, view.vehicles, edge))) {
        Object.assign(body, pos)
        body.speed = step / Math.max(dt, .001)
        tracking = 0
      } else {
        tracking += dt
        body.speed = 0
        if (tracking > 2) {
          const detour = route(target, view.vehicles)
          if (!detour.length) { stop(); return 'blocked' }
          trail = detour
          tracking = 0
        }
      }
    } else if (throttle || steer || body.speed || body.turn) {
      const approach = !s.earned && !s.relay && s.mode === 'bike' && target?.id === 'hana' && distance(body, target) < 8
      const power = approach ? Math.min(throttle, 3 / topSpeed(s.mode, s.owned)) : throttle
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
    render: (s: Journey, sites: Spot[], replay?: number, lens?: Lens, shot?: CloseUp) =>
      view.draw(s, body, sites, seconds, heading, replay, lens, shot),
    dispose: view.dispose,
  }
}

export type Drive = ReturnType<typeof createDrive>
