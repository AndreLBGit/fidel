import { flight, intercept, reach, type Shot, type Vec } from './cup-engine'

export const projection = { w: 840, h: 478, far: 17.4, focal: 1370, eye: 1.48, horizon: 127 }

export const scale = (z: number) => projection.focal / (projection.far - z)
export function project({ x, y, z }: Vec) {
  const k = scale(z)
  return [projection.w / 2 + x * k, projection.horizon + (projection.eye - y) * k] as const
}

export function ramp(t: number) {
  const x = Math.max(0, Math.min(1, t))
  return x * x * (3 - 2 * x)
}

export type Joint = { hip: Vec; neck: Vec; hands: Vec[]; feet: Vec[]; knees: Vec[] }
const sides = [-1, 1]

export function keeper(shot: Shot | undefined, lean: number, t: number): Joint {
  const dir = shot ? shot.dive % 3 - 1 : 0
  const high = !!shot && shot.dive < 3
  const at = shot ? intercept(shot) : .5
  const jump = ramp((t - .055) / (at - .055))
  const fall = ramp((t - at) / .51)
  const tilt = dir * jump * ((high ? .9 : 1.37) + (high ? .57 : .1) * fall)
  const dx = Math.sin(tilt), dy = Math.cos(tilt)
  const glove = shot ? reach(shot.dive, shot.duration, lean) : { x: 0, y: .9 }
  const catchAt = shot?.verdict === 'save' ? flight(shot, at) : null
  const adjust = jump * (1 - fall)
  const correct = (delta: number, max: number) => Math.max(-max, Math.min(max, delta))
  const x = (catchAt ? correct(catchAt.x - glove.x, .62) * adjust : 0) + lean * .21 * (1 - jump) + (glove.x - dx * 1.12 + dir * .24 * fall) * jump
  const y = Math.max(.22, (catchAt ? correct(catchAt.y - glove.y, .29) * adjust : 0) + .81 + jump * (dir === 0 ? (high ? .08 : -.41) * (1 - fall) : (high ? .39 : -.53) - (high ? .96 : .04) * fall))
  const z = (shot?.rush ? 1.85 : .3) * jump
  const hip = { x, y, z }
  const neck = { x: x + dx * .53 + lean * .11 * (1 - jump), y: y + dy * .53, z: z + .065 }
  const hands = sides.map(d => {
    const stretched = dir !== 0
    const airX = stretched ? (dx * .58 + d * dy * .15) : d * .27
    const airY = stretched ? (dy * .58 - d * dx * .15) : high ? .5 : -.43
    const handX = neck.x + d * .5 * (1 - jump) + airX * jump
    const handY = Math.max(.14, neck.y - .44 * (1 - jump) + airY * jump)
    return {
      x: handX + (catchAt ? (catchAt.x + d * .10 - handX) * adjust : 0),
      y: handY + (catchAt ? (catchAt.y - handY) * adjust : 0),
      z: z + .31 * (1 - jump) + .035,
    }
  })
  const feet = sides.map(d => ({
    x: x - dx * .88 + d * dy * .36, y: Math.max(.081, y - dy * .81 - d * dx * .33), z: z - d * .1 * jump,
  }))
  const knees = feet.map((f, i) => ({
    x: (x + f.x) / 2 + sides[i]! * .09, y: (f.y + y) / 2, z: z + .18 + i * .09,
  }))
  return { hip, neck, feet, knees, hands }
}

export function striker(t: number): Joint {
  const run = ramp((t + .45) / .45)
  const away = ramp(t / .68)
  const swing = ramp((t + .14) / .28)
  const z = 12.15 - .76 * run - 1.12 * away
  const x = -2.54 + 2.29 * run - 2.14 * away
  const y = .87 + .034 * Math.cos(t * 14)
  const hip = { x, y, z }
  const neck = { x: x - .085 - .09 * swing, y: y + .514, z: z - .15 }
  const feet = [
    { x: -.29 - 2.4 * (1 - run) - 2.5 * away, y: .084, z: 11.07 + .66 * (1 - run) - 1.1 * away },
    { x: -.012 - 2.35 * (1 - run) - 1.94 * away, y: .11 + .49 * (2 * swing - 1) ** 2, z: 11.11 + .58 * (1 - 2 * swing) + .91 * (1 - run) - .8 * away },
  ]
  const knees = feet.map((f, i) => ({
    x: (x + f.x) * .5, y: (y + f.y) * .5 - .015, z: (z + f.z) * .5 - (i ? .18 : .13),
  }))
  const hands = sides.map(d => ({ x: neck.x + d * (.43 + .25 * run), y: neck.y - .26 + .16 * d, z: z + d * .31 }))
  return { hip, neck, feet, hands, knees }
}
