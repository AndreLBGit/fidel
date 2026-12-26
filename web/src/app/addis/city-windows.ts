export const shops = ['coffee', 'book', 'bread', 'juice', 'flowers', 'music', 'bike', 'tea', 'hotelSmall', 'fruit', 'cloth', 'food'] as const
export type Shop = typeof shops[number]

const cream = '#ffefc5'
const gold = '#f4ae41'
const ink = '#222436'
const red = '#db523d'
const teal = '#35a48b'
const colors = [red, gold, teal, cream, '#9e6ab5']

const occupied = [[1, 4, 8, 9], [0, 2, 3, 7], [2, 5, 9], [0, 4, 7, 8]]

export function lightPane(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: number, row: number) {
  if (!occupied[row]!.includes(col)) return
  const cool = (row + col) % 4 === 0
  const light = c.createLinearGradient(x, y, x, y + h)
  light.addColorStop(0, cool ? '#86bbd8' : '#e78247')
  light.addColorStop(0.24, cool ? '#cefff3' : '#fff1b7')
  light.addColorStop(1, cool ? '#336274' : '#9e4c35')
  c.fillStyle = light
  c.fillRect(x, y, w, h)
  c.fillStyle = '#fffbe3'
  c.fillRect(x + w * 0.21, y + h * 0.2, w * 0.6, h * 0.045)
  c.fillStyle = '#281b3680'
  c.fillRect(x + w * 0.6, y, 4, h)
  if (col % 2) c.fillRect(x + w * 0.73, y, w * 0.27, h)
}

export function display(c: CanvasRenderingContext2D, name: Shop | 'store' | 'doors', evening: boolean) {
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const oval = (color: string, x: number, y: number, w: number, h = w, angle = 0) => {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
    c.fill()
  }
  const path = (color: string, stroke: number, ...points: number[]) => {
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!)
    if (stroke) {
      c.strokeStyle = color
      c.lineWidth = stroke
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  const wall = c.createLinearGradient(0, 0, 0, 192)
  wall.addColorStop(0, '#1c2a39')
  const warm = name === 'coffee' || name === 'bread' || name === 'tea'
  const interior = name === 'bike' || name === 'music' || name === 'book' ? '#358c99' : '#f39c56'
  wall.addColorStop(0.58, evening ? interior : warm ? '#bc7141' : '#446475')
  wall.addColorStop(1, '#223447')
  c.fillStyle = wall
  c.fillRect(0, 0, 384, 192)
  if (evening) {
    for (const x of [59, 192, 325]) {
      const halo = c.createRadialGradient(x, 35, 4, x, 35, 90)
      halo.addColorStop(0, '#fffad3')
      halo.addColorStop(0.35, '#ffcc78a6')
      halo.addColorStop(1, '#ff993300')
      c.fillStyle = halo
      c.fillRect(0, 0, 384, 192)
    }
  }
  if (name === 'store' || name === 'doors') {
    const count = name === 'store' ? 6 : 2
    const w = 384 / count
    for (let i = 0; i < count; i++) {
      const x = i * w
      rect('#182a3b', x, 0, w, 31)
      rect(evening ? '#e4934a' : '#7597a1', x + 3, 5, w - 6, 20)
      rect('#172438', x, 31, 6, 161)
      rect('#876747', x, 169, w, 20)
      rect(gold, x + (i % 2 ? 11 : w - 13), 87, count === 6 ? 4 : 10, 46)
      if (name === 'store') for (let j = 1; j <= 3; j++) oval(cream, x + j * 16, 15, 4)
    }
  } else {
    const lamps = name === 'coffee' || name === 'tea' || name === 'food'
    if (lamps || name === 'hotelSmall' || name === 'bread') {
      for (const x of [59, 192, 325]) {
        rect(ink, x - 1, 0, 3, 29)
        oval(cream, x, 33, 11)
        path(gold, 0, x - 21, 35, x - 8, 19, x + 8, 19, x + 21, 35)
      }
    }
    if (lamps || name === 'hotelSmall' || name === 'flowers' || name === 'juice') {
      rect('#643f35', 0, 135, 384, 57)
      for (let x = 0; x < 384; x += 13) rect('#925339', x, 140, 9, 52)
      rect('#edab61', 0, 133, 384, 8)
    }
    switch (name) {
      case 'coffee':
      case 'tea': {
        const pot = name === 'coffee' ? ink : '#e47934'
        oval(pot, 230, 101, 23, 26)
        oval('#ab6a45', 230, 101, 15, 18)
        path(pot, 0, 178, 118, 138, 72, 151, 73, 178, 90)
        rect(pot, 183, name === 'coffee' ? 53 : 74, 18, 49)
        oval(pot, 192, 107, 36, 27)
        oval(gold, 192, name === 'coffee' ? 54 : 74, name === 'coffee' ? 14 : 28, 5)
        rect(gold, 157, 101, 70, 4)
        for (const x of [40, 86, 132, 270, 316]) {
          path(cream, 0, x - 15, 111, x + 15, 111, x + 10, 130, x - 10, 130)
          rect(red, x - 13, 115, 26, 4)
          oval(cream, x, 131, 20, 3)
        }
        break
      }
      case 'book':
      case 'bread':
      case 'fruit':
        for (let i = 0; i < 3; i++) {
          const y = 74 + i * 49
          rect('#d79553', 0, y, 384, 7)
          if (name === 'book') for (let j = 0; j < 27; j++) {
            const h = 23 + (j * 7 + i * 9) % 19
            rect(colors[(j + i) % 5]!, j * 14, y - h, 12, h)
          }
          if (name === 'bread') for (let j = 0; j < 5; j++) {
            const x = j * 76 + 40
            oval(gold, x, y - 15, 33, 15)
            for (const dx of [-14, 0, 14]) oval(cream, x + dx, y - 19, 3, 8, 0.5)
          }
          if (name === 'fruit') for (let j = 0; j < 16; j++) {
            const x = j * 24 + 10
            oval([gold, '#91bb46', red][(i + Math.floor(j / 4)) % 3]!, x, y - 12, 12)
            oval('#3f8548', x + 4, y - 25, 8, 4, -0.4)
          }
        }
        break
      case 'juice':
        for (let i = 0; i < 6; i++) {
          const x = i * 60 + 42
          path(cream, 0, x - 23, 53, x + 23, 53, x + 17, 133, x - 17, 133)
          for (let j = 0; j < 3; j++) rect(['#a5c456', gold, red][(j + i) % 3]!, x - 14, 64 + j * 21, 28, 21)
          path(cream, 4, x + 6, 77, x + 16, 34, x + 26, 32)
          oval(gold, x - 17, 51, 13)
        }
        break
      case 'flowers':
      case 'hotelSmall':
        for (const x of name === 'flowers' ? [49, 143, 238, 335] : [59, 325]) {
          for (let i = -2; i <= 2; i++) {
            oval('#72a754', x + i * 10, 82, 11, 41, i * 0.32)
            if (name === 'flowers') oval(colors[i + 2]!, x + i * 16, 40 + Math.abs(i) * 12, 14)
          }
          path('#e38b53', 0, x - 28, 97, x + 28, 97, x + 20, 133, x - 20, 133)
        }
        if (name === 'hotelSmall') {
          rect(ink, 116, 50, 152, 57)
          c.fillStyle = gold
          c.font = 'bold 37px Arial, sans-serif'
          c.fillText('★ ★ ★', 192, 92, 141)
        }
        break
      case 'music':
        for (let i = 0; i < 3; i++) {
          const x = 66 + i * 126
          rect(colors[i]!, x - 54, 43, 108, 111)
          oval(ink, x, 98, 48)
          oval(cream, x, 98, 16)
          oval(colors[i]!, x, 98, 6)
        }
        break
      case 'bike':
        for (const x of [105, 279]) {
          oval(ink, x, 116, 52)
          oval(cream, x, 116, 42)
          oval('#3c5a68', x, 116, 38)
        }
        path(gold, 9, 105, 116, 154, 62, 252, 62, 180, 116, 105, 116, 180, 116, 144, 41)
        path(red, 8, 279, 116, 240, 35, 265, 35)
        rect(ink, 126, 36, 39, 10)
        break
      case 'cloth':
        for (let i = 0; i < 5; i++) {
          const x = i * 75 + 6, y = i % 2 ? 141 : 162
          rect(i % 2 ? '#ffdfa5' : cream, x, 11, 69, y)
          for (const offset of [-40, -10]) rect(colors[i]!, x, y + offset, 69, 6)
          for (let j = 0; j < 3; j++) {
            const mid = x + 12 + 22 * j
            path(colors[i]!, 0, mid - 11, y - 22, mid, y - 33, mid + 11, y - 22, mid, y - 11)
          }
        }
        break
      case 'food':
        for (const x of [93, 291]) {
          path(gold, 0, x - 36, 133, x, 81, x + 36, 133)
          path('#eb833c', 0, x - 70, 85, x, 42, x + 70, 85, x + 40, 103, x - 40, 103)
          for (const [i, color] of [red, cream, teal].entries()) rect(color, x - 45, 72 + 8 * i, 90, 6)
          oval(gold, x, 44, 8)
        }
    }
  }
  path(evening ? '#feeec51c' : '#daffff22', 0, 96, 0, 166, 0, 73, 192, 3, 192)
  path(evening ? '#feeec512' : '#daffff18', 0, 326, 0, 349, 0, 256, 192, 233, 192)
  for (const x of [4, 375]) rect('#162e40', x, 0, 6, 192)
  rect('#1b2939', 0, 0, 384, 12)
}
