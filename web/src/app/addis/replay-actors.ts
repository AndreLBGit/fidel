import { MathUtils } from 'three'
import { angle } from './navigation'
import type { Gesture } from './people'
import type { Past, Pose } from './stories'

type Witness = Pose & { speed: number; gesture?: Gesture }

const entry = { x: -2.78, z: -11.15 }
const post = { x: 2.45, z: -16.4 }
const camp = [post, { x: -3.68, z: -16.1 }, { x: .34, z: -17.46 }, { x: 1.49, z: -17.35 }]

function messenger(t: number): Witness {
  const brake = .5
  const arrival = 2.3
  const remaining = Math.max(0, arrival - t)
  const pace = Math.min(1, remaining / brake)
  const duration = arrival - brake / 2
  const progress = remaining > brake ? t / duration : 1 - remaining * pace / (2 * duration)
  const turn = MathUtils.smoothstep(t, 2.04, 2.74)
  return {
    x: MathUtils.lerp(entry.x, post.x, progress),
    z: MathUtils.lerp(entry.z, post.z, progress),
    heading: MathUtils.lerp(angle(entry, post), angle(post, camp[3]!), turn),
    speed: Math.hypot(post.x - entry.x, post.z - entry.z) / duration * pace,
    gesture: t >= arrival && t < 4.9 ? { kind: 'wave', elapsed: t - arrival } : undefined,
  }
}

function nod(elapsed: number): Gesture | undefined {
  return elapsed > 0 && elapsed < 1 ? { kind: 'nod', elapsed } : undefined
}

export function stageWitness(era: Past, index: number, seconds: number): Witness {
  if (era === 'adwa') {
    const runner = messenger(seconds)
    if (index === 0) return runner
    const spot = camp[index]!
    return { ...spot, heading: angle(spot, runner), speed: 0, gesture: nod(seconds - 3.8 + index * .24) }
  }

  const side = index < 2 ? -1 : 1
  const outer = index === 0 || index === 3
  if (era === 'gondar') {
    const x = side * (outer ? 5.8 : 2.7)
    const z = outer ? -9.7 : -11
    return { x, z, heading: angle({ x, z }, { x: 0, z: -18 }), speed: 0, gesture: nod(seconds - (3 + index * .24)) }
  }
  if (era === 'assembly') {
    // Stay on the carpet just short of the first step. The inner pair frame the phone shot.
    const x = side * (outer ? 1.98 : 1.04)
    const turn = MathUtils.smoothstep(seconds, 1.9, 2.55) - MathUtils.smoothstep(seconds, 3.36, 4.24)
    const heading = -side * (Math.atan2(Math.abs(x), 1.52) + turn * .53)
    return { x, z: -13.02, heading, speed: 0, gesture: nod(seconds - 2.12 - index * .27) }
  }

  const step = outer ? MathUtils.clamp((seconds - (side < 0 ? .15 : .65)) / 1.5, 0, 1) : 0
  const x = side * (outer ? 12.45 - MathUtils.smoothstep(step, 0, 1) : 10.25)
  const z = outer ? -31.9 : -30.6
  const speed = 4 * step * (1 - step)
  const turn = MathUtils.smoothstep(seconds, 3.1, 3.72) - MathUtils.smoothstep(seconds, 4.15, 4.9)
  const gaze = MathUtils.lerp(Math.atan2(-x, z + 29), -side * Math.PI / 2, speed)
  const heading = gaze - side * turn * (outer ? .62 : .18)
  return { x, z, heading, speed, gesture: nod(seconds - (outer ? 3.48 : 3.84)) }
}
