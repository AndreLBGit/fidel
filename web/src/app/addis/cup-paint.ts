import { backdrop, h, line, oval, shape, w, type Pen, type Point } from './cup-ground'
import { keeper, project, scale, striker, type Joint } from './cup-player'
import { ballAt, goal, type Club, type Shot, type Vec } from './cup-engine'
import { teams } from './cup-story'

const home = { color: '#0b6356', trim: '#ffe299' }
const dark = '#172838'
const cream = '#fff7da'

function between(a: Vec, b: Vec, t: number): Vec {
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: a.z + t * (b.z - a.z) }
}

function athlete(c: Pen, body: Joint, kit: typeof home, keeps: boolean, skin: string, number: string) {
  const { hip, neck, feet, knees, hands } = body
  const [x, y] = project(hip)
  const [nx, ny] = project(neck)
  const k = scale(hip.z)
  const rotation = Math.atan2(nx - x, y - ny)
  const arm = Math.cos(rotation), lift = Math.sin(rotation)
  const [sx, sy] = project({ x: hip.x, y: 0, z: hip.z })
  oval(c, '#1c2c2c63', sx, sy, k * (.46 + Math.abs(lift) * .5), .062 * k)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const [i, foot] of feet.entries()) {
    const d = i ? 1 : -1
    const knee = knees[i]!
    const lower = project(foot)
    const heel = project(between(knee, foot, .23))
    const upper = project(knee)
    const start: Point = [x + d * arm * k * .081, y + d * lift * k * .081]
    line(c, skin, k * .116, start, upper, lower)
    line(c, kit.color, k * .11, heel, lower)
    line(c, kit.trim, k * .123, heel, project(between(knee, foot, .31)))
    line(c, dark, k * .112, lower, [lower[0] + k * d * .094, lower[1] + k * .019])
    line(c, kit.trim, k * .021, [lower[0] - .03 * k, lower[1]], [lower[0] + .02 * k, lower[1] - k * .018])
    const shorts = project(between(hip, knee, .59))
    line(c, dark, k * .185, start, shorts)
    line(c, '#ffffff70', k * .014, [start[0] + .076 * k * d, start[1]], [shorts[0] + .07 * k * d, shorts[1]])
  }
  for (const [i, end] of hands.entries()) {
    const d = i ? 1 : -1
    const shoulder: Point = [nx + k * (.185 * d * arm - .075 * lift), ny + k * (.185 * d * lift + .075 * arm)]
    const hand = project(end)
    const span = Math.hypot(shoulder[0] - hand[0], shoulder[1] - hand[1]) / k
    const flex = Math.sqrt(Math.max(0, .309 ** 2 - .25 * span ** 2)) * k
    const elbow: Point = [(shoulder[0] + hand[0]) / 2 + d * flex * .54, (shoulder[1] + hand[1]) / 2 + flex * .84]
    line(c, skin, k * .087, elbow, hand)
    line(c, kit.color, k * .124, shoulder, elbow)
    if (keeps) line(c, kit.color, k * .102, elbow, hand)
    line(c, kit.trim, k * .039, [elbow[0] - .032 * k, elbow[1]], [elbow[0] + .032 * k, elbow[1]])
    oval(c, keeps ? cream : skin, hand[0], hand[1], k * (keeps ? .093 : .061), k * (keeps ? .105 : .074))
    if (keeps) oval(c, '#d7e9df', hand[0], hand[1] + .042 * k, k * .076, k * .034)
  }
  c.save()
  c.translate(nx, ny)
  c.rotate(rotation)
  c.scale(k, k)
  shape(c, dark, [-.169, .446], [.169, .446], [.155, .63], [-.155, .63])
  shape(c, kit.color, [-.216, .057], [-.081, -.018], [.075, -.018], [.216, .057], [.168, .3], [.183, .489], [-.18, .489], [-.16, .307])
  shape(c, '#14213739', [.176, .123], [.15, .281], [.176, .48], [.084, .48])
  line(c, kit.trim, .032, [-.184, .051], [-.067, .014], [0, .078], [.067, .014], [.184, .051])
  c.textAlign = 'center'
  c.fillStyle = kit.trim
  c.font = '900 .19px system-ui, sans-serif'
  c.fillText(number, 0, .342)
  line(c, skin, .104, [0, -.12], [0, -.005])
  oval(c, skin, 0, -.145, .119, .159)
  for (const side of [-1, 1]) oval(c, skin, side * .11, -.13, .027, .036)
  oval(c, '#211c24', 0, -.218, .127, keeps ? .096 : .148)
  for (let i = 0; i < 6; i++) oval(c, '#241d22', .092 * Math.cos(i * .63), -.246 - Math.sin(i * .63) * .04, .048)
  if (keeps) {
    for (const d of [-1, 1]) {
      oval(c, '#ffedcc', d * .048, -.141, .022, .009)
      oval(c, '#271c22', d * .047, -.14, .011)
      line(c, '#322028', .013, [d * .028, -.166], [d * .074, -.179])
    }
    line(c, '#50241f', .01, [-.03, -.061], [0, -.064], [.03, -.061])
  }
  c.restore()
}

function football(c: Pen, point: Vec, t: number) {
  const [x, y] = project(point)
  const radius = scale(point.z) * goal.radius
  const [, ground] = project({ ...point, y: 0 })
  oval(c, '#16242255', x + point.y * 9, ground, radius * 1.16, radius * .27)
  c.save()
  c.translate(x, y)
  c.rotate(Math.max(0, t) * -12)
  c.scale(radius, radius)
  c.beginPath()
  c.arc(0, 0, 1, 0, 2 * Math.PI)
  c.fillStyle = '#fffde9'
  c.fill()
  c.clip()
  const sides = Array.from({ length: 5 }, (_, i) => i * 2 * Math.PI / 5)
  const ring = (angle: number, distance: number): Point => [Math.cos(angle) * distance, Math.sin(angle) * distance]
  shape(c, dark, ...sides.map(a => ring(a, .37)))
  for (const a of sides) {
    line(c, '#465266', .045, ring(a, .3), ring(a, .75))
    shape(c, dark, ring(a, .69), ring(a + .31, .86), ring(a + .28, 1.2), ring(a - .28, 1.2), ring(a - .31, .86))
  }
  const shadow = c.createRadialGradient(-.28, -.46, .1, 0, 0, 1)
  shadow.addColorStop(0, '#fff8c833')
  shadow.addColorStop(.62, '#fffffa00')
  shadow.addColorStop(1, '#0b1e3688')
  oval(c, shadow, 0, 0, 1)
  c.restore()
}

export function groundView(canvas: HTMLCanvasElement, evening: boolean, rain: boolean) {
  const ctx = canvas.getContext('2d')
  const background = document.createElement('canvas')
  background.width = canvas.width = w
  background.height = canvas.height = h
  const back = background.getContext('2d')
  if (!ctx || !back) return
  backdrop(back, evening, rain)
  return (id: Club, player: boolean, lean: number, t: number, shot?: Shot) => {
    const visitor = teams[id]
    ctx.drawImage(background, 0, 0)
    const ball = shot ? ballAt(shot, t) : { x: 0, y: goal.radius, z: goal.spot }
    const goalie = keeper(shot, player ? lean : 0, t)
    if (ball.z < -.2) football(ctx, ball, t)
    athlete(ctx, goalie, player ? visitor : home, true, player ? '#8a4932' : '#77412c', '1')
    if (shot && t >= -.48 && t < .84) {
      ctx.save()
      ctx.globalAlpha = Math.min(1, (.84 - t) / .22)
      athlete(ctx, striker(t), player ? home : visitor, false, player ? '#77412c' : '#8a4932', '9')
      ctx.restore()
    }
    if (ball.z >= -.2) football(ctx, ball, t)
  }
}
