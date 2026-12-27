import type { Bone } from 'three'
import { type Figure, type Point, sides, tau } from './people-geometry'

const rubber = 0x20202a
const steel = 0xb0c4c9
const alloy = 0x445366
const brass = 0xf3b447
const enamel = 0x127a80
const racingRed = 0xcf3126
const saddle = 0x65392b
const crankY = .306
const crankZ = .022
const throwRadius = .17

function wheel(g: Figure, name: string, moto: boolean, radius: number) {
  const bone = g.joint(name)
  const at: Point = [0, 0, 0]
  const tire = moto ? .057 : .024
  const rim = radius - tire * 2
  g.hoop(rubber, at, radius - tire, tire * 1.25, tire)
  g.hoop(moto ? alloy : 0xd69958, at, rim + .008, tire, .013)
  g.hoop(steel, at, rim - .005, tire * .75, .009)
  g.rod(alloy, [-.077, 0, 0], [.077, 0, 0], moto ? .067 : .026, 12)
  const spokes = moto ? 7 : 16
  for (let i = 0; i < spokes; i++) {
    const a = i * tau / spokes
    const x = i % 2 ? .041 : -.041
    g.rod(moto ? alloy : steel, [x, 0, 0], [0, rim * Math.cos(a), rim * Math.sin(a)], moto ? .025 : .0028, 5)
  }
  if (moto) {
    g.rod(steel, [.042, 0, 0], [.051, 0, 0], .123, 20)
    g.rod(alloy, [.036, 0, 0], [.055, 0, 0], .082, 12)
    for (let i = 0; i < 10; i++) {
      const a = i * tau / 10
      g.rod(rubber, [.048, .102 * Math.cos(a), .102 * Math.sin(a)], [.054, .102 * Math.cos(a), .102 * Math.sin(a)], .008, 5)
    }
  } else {
    g.box(brass, 0, .218, 0, .015, .067, .026)
  }
  return bone
}

function bicycle(g: Figure, axle: Point) {
  const crank: Point = [0, crankY, crankZ]
  const seat: Point = [0, .748, .158]
  const stem: Point = [0, .842, -.422]
  g.rod(enamel, crank, seat, .026)
  g.rod(enamel, crank, [0, .672, -.468], .034)
  g.rod(enamel, seat, stem, .023)
  g.rod(brass, [0, .672, -.468], stem, .032)
  g.rod(alloy, stem, [0, .923, -.385], .022)
  g.rod(alloy, seat, [0, .91, .204], .018)
  g.form(saddle, [[.889, .055, .107, .182], [.917, .094, .134, .18], [.935, .082, .121, .18]])
  for (const s of sides) {
    const hub: Point = [s * .072, axle[1], axle[2]]
    g.rod(enamel, hub, seat, .014)
    g.rod(enamel, hub, [s * .048, crankY, crankZ], .014)
    g.rod(alloy, hub, [s * .084, .731, .628], .008)
    g.rod(alloy, [s * .084, .731, .651], [s * .084, .731, .32], .009)
    g.rod(alloy, [s * .084, .731, .32], seat, .008)
    g.rod(rubber, [.076, crankY + s * .091, crankZ], [.076, axle[1] + s * .042, axle[2]], .006)
  }
  g.hoop(alloy, [.076, crankY, crankZ], .086, .013, .01)
  g.rod(steel, [.057, axle[1], axle[2]], [.084, axle[1], axle[2]], .046, 12)
  g.hoop(enamel, axle, .367, .033, .01, 2.08, -1.1)
  g.box(racingRed, 0, .709, .666, .099, .042, .024)
  g.box(0xff8e66, 0, .715, .68, .066, .015, .007)
  const crankArms = g.joint('crank')
  crankArms.position.set(...crank)
  for (const s of sides) {
    g.rod(alloy, [s * .09, 0, 0], [s * .09, s * throwRadius, 0], .017)
    g.rod(steel, [s * .09, s * throwRadius, 0], [s * .15, s * throwRadius, 0], .012)
  }
  g.rod(steel, [-.093, 0, 0], [.093, 0, 0], .032, 8)
  return crankArms
}

function motorcycle(g: Figure, axle: Point) {
  g.rod(alloy, [0, .476, -.182], [0, .923, -.503], .055)
  g.rod(racingRed, [0, .724, -.282], [0, .865, -.513], .047)
  g.rod(alloy, [0, .714, -.559], [0, .923, -.503], .047)
  g.hoop(rubber, axle, .352, .093, .017, 2.07, -1.28)
  g.form(rubber, [[.339, .136, .207, -.066], [.502, .164, .226, -.07], [.61, .142, .178, -.111]])
  g.form(racingRed, [[.565, .113, .24, -.165], [.735, .185, .279, -.156], [.842, .161, .235, -.192], [.887, .097, .149, -.19]], 12)
  g.form(steel, [[.885, .052, .052, -.19], [.899, .047, .047, -.19]])
  g.form(racingRed, [[.621, .11, .327, .351], [.736, .168, .372, .353], [.772, .146, .325, .362]])
  g.form(rubber, [[.73, .14, .347, .332], [.785, .16, .349, .334], [.809, .14, .309, .334]])
  g.box(saddle, 0, .797, .443, .287, .041, .051)
  for (const s of sides) {
    const x = s * .114
    const hub: Point = [x, axle[1], axle[2]]
    g.rod(alloy, hub, [x, .379, -.082], .04)
    g.rod(steel, hub, [x, .695, .384], .032)
    g.rod(rubber, [x, .477, .529], [x, .678, .393], .046)
    for (let i = 0; i < 5; i++) {
      const y = .492 + i * .036
      g.rod(brass, [x, y, .522 - i * .025], [x, y + .012, .514 - i * .025], .049, 8)
      g.box(alloy, s * .137, .493 + i * .035, -.149, .068, .013, .213)
    }
    g.rod(steel, [x, .418, .001], [s * .187, .418, .001], .113, 12)
    g.rod(alloy, [s * .184, .418, .001], [s * .197, .418, .001], .079, 12)
    g.rod(steel, [x, .616, -.268], [x, .334, -.291], .029)
    g.rod(steel, [x, .334, -.291], [s * .186, .269, .291], .033)
    g.rod(alloy, [s * .186, .269, .29], [s * .19, .404, .804], .063, 10)
    g.rod(steel, [s * .186, .3, .392], [s * .19, .408, .807], .068, 10)
    g.rod(rubber, [s * .19, .405, .804], [s * .19, .413, .822], .045, 10)
    g.rod(brass, [s * .176, .767, -.187], [s * .144, .742, .003], .016)
    g.rod(alloy, [x, .696, .5], [x, .817, .707], .017)
    g.rod(rubber, [0, .686, .689], [s * .192, .676, .729], .013)
    g.oval(0xff951c, s * .19, .676, .729, .035, .028, .031)
  }
  g.rod(steel, [-.122, .817, .707], [.122, .817, .707], .017)
  g.box(rubber, 0, .713, .722, .212, .089, .063)
  g.box(0xff331f, 0, .72, .755, .184, .052, .026)
  g.box(0xff9263, 0, .73, .769, .152, .014, .006)
  g.box(rubber, 0, .585, .933, .144, .118, .023)
  g.box(0xffe6af, 0, .588, .948, .125, .079, .012)
  g.box(enamel, 0, .605, .955, .115, .012, .004)
  for (const s of sides) g.box(alloy, s * .041, .583, .955, .018, .014, .005)
  g.rod(alloy, [0, .661, .73], [0, .619, .929], .023)
}

function fork(g: Figure, moto: boolean, radius: number, grip: Point) {
  const steering = g.joint('handlebars')
  const stem: Point = [0, .923, .16]
  for (const s of sides) {
    const x = s * (moto ? .103 : .064)
    const bend: Point = [s * (grip[0] - .083), grip[1], grip[2]]
    g.rod(moto ? alloy : enamel, [x, radius, 0], [x, .723, .103], moto ? .037 : .016)
    g.rod(steel, [x, .612, .074], [x, .929, .16], moto ? .022 : .013)
    g.rod(alloy, [x, .863, .143], stem, moto ? .032 : .02)
    g.rod(steel, stem, bend, moto ? .021 : .016)
    g.rod(rubber, bend, [s * (grip[0] + .073), grip[1], grip[2]], .023, 8)
    g.rod(steel, bend, [s * (grip[0] + .037), grip[1] - .028, grip[2] - .074], .009)
    if (moto) {
      g.rod(alloy, bend, [s * .408, 1.254, .144], .009)
      g.oval(rubber, s * .408, 1.254, .144, .061, .044, .026)
      g.oval(0xb5dae3, s * .408, 1.254, .159, .055, .036, .017)
      g.rod(alloy, [x, .815, .127], [s * .166, .815, .052], .012)
      g.oval(0xff9625, s * .166, .815, .052, .04, .032, .034)
    }
  }
  g.hoop(moto ? racingRed : enamel, [0, radius, 0], radius + .025, moto ? .096 : .036, .013, 1.95, -.972)
  const light = moto ? .11 : .04
  g.rod(alloy, [0, .854, .177], [0, .854, -.02], light, 12)
  g.rod(steel, [0, .854, .026], [0, .854, -.025], light * 1.08, 12)
  g.rod(0xffedb7, [0, .854, -.024], [0, .854, -.038], light * .91, 12)
  return steering
}

export function vehicle(g: Figure, moto: boolean) {
  const radius = moto ? .32 : .345
  const base = moto ? .663 : .545
  const axle: Point = [0, radius, base]
  const grip: Point = moto ? [.36, 1.047, .26] : [.286, 1.023, .106]
  g.joint('frame')
  const crank = moto ? motorcycle(g, axle) : bicycle(g, axle)
  const rear = wheel(g, 'rear-wheel', moto, radius)
  const front = wheel(g, 'front-wheel', moto, radius)
  rear.position.set(...axle)
  const bars = fork(g, moto, radius, grip)
  const supports = sides.map((s) => {
    const peg = g.joint((moto ? 'peg' : 'pedal') + s)
    g.box(rubber, 0, 0, 0, .112, .024, moto ? .054 : .093)
    if (moto) g.rod(steel, [-s * .123, 0, 0], [0, 0, 0], .014)
    else g.box(brass, 0, 0, .048, .059, .013, .006)
    return peg
  })

  return {
    roll(distance: number, steer: number, lean: number) {
      const roll = -distance / radius
      bars.rotation.y = -steer * (moto ? .26 : .34)
      bars.position.set(0, 0, -.16).applyQuaternion(bars.quaternion)
      bars.position.z += .16 - base
      const axleLift = -bars.position.x * Math.tan(lean)
      bars.position.y = axleLift
      front.position.copy(bars.position)
      front.position.y += radius
      rear.rotation.x = roll
      front.rotation.set(roll, bars.rotation.y, 0, 'YXZ')
      if (crank) crank.rotation.x = -distance / .91
      return crank ? Math.sin(crank.rotation.x) : 0
    },
    contacts(s: number, hand: Bone, foot: Bone) {
      hand.position.set(s * grip[0], grip[1], grip[2]).applyQuaternion(bars.quaternion).add(bars.position)
      hand.quaternion.copy(bars.quaternion)
      const support = supports[s === -1 ? 0 : 1]!
      if (crank) {
        support.position.set(s * .144, s * throwRadius, 0).applyQuaternion(crank.quaternion).add(crank.position)
      } else {
        support.position.set(s * .214, .327, .05)
      }
      foot.position.copy(support.position)
      foot.position.y += .095
      foot.position.z += .078
    },
  }
}

export function wheelchair(g: Figure) {
  g.joint('chair')
  g.box(0x244460, 0, .451, -.096, .48, .08, .472)
  g.box(0x225971, 0, .697, .149, .475, .404, .062)
  g.box(alloy, 0, .1, -.533, .362, .03, .236)
  for (const side of sides) {
    const x = side * .295
    const axle: Point = [x, .318, .009]
    g.hoop(rubber, axle, .294, .022, .024)
    g.hoop(steel, [x + side * .052, .318, .009], .259, .011, .011)
    g.rod(enamel, [x - side * .064, .318, .009], [x + side * .02, .318, .009], .039, 10)
    for (let i = 0; i < 12; i++) {
      const angle = tau * i / 12
      g.rod(steel, axle, [x, .318 + .278 * Math.sin(angle), .009 + .278 * Math.cos(angle)], .004, 4)
    }
    const bar = side * .23
    g.rod(enamel, [bar, .283, .163], [bar, .965, .163], .019)
    g.rod(rubber, [bar, .965, .163], [bar, .981, .308], .024)
    g.rod(enamel, [bar, .294, .163], [bar, .392, -.347], .02)
    g.rod(steel, [bar, .4, -.29], [side * .173, .108, -.494], .017)
    g.rod(steel, [bar, .388, -.32], [bar, .073, -.329], .018)
    g.rod(rubber, [bar - .022, .073, -.34], [bar + .022, .073, -.34], .073, 12)
    g.rod(steel, [bar, .424, -.205], [bar, .665, -.205], .017)
    g.box(0x202936, bar, .661, -.052, .063, .047, .401)
  }
  g.rod(steel, [.224, .621, -.203], [.303, .727, -.245], .016)
  g.oval(brass, .304, .746, -.25, .039, .029, .039)
}
