import { CanvasTexture, SRGBColorSpace } from 'three'
import { display, shops, lightPane } from './city-windows'

const labels = {
  edna: ['ኤድና ሞል', 'EDNA MALL', '#b42e38'],
  meskel: ['መስቀል አደባባይ', 'MESKEL SQUARE', '#176965'],
  hall: ['አፍሪካ አዳራሽ', 'AFRICA HALL', '#1d5375'],
  piazza: ['ፒያሳ', 'PIAZZA', '#773934'],
  market: ['መርካቶ', 'MERKATO', '#bd5223'],
  museum: ['ብሔራዊ ሙዚየም', 'NATIONAL MUSEUM', '#303a4d'],
  station: ['ለገሃር', 'LE GEHAR', '#115a57'],
  hotel: ['ስካይላይት', 'SKYLIGHT', '#19444c'],
  coffee: ['ቡና ቤት', 'BUNA  •  COFFEE', '#813c2b'],
  book: ['መጻሕፍት', 'BOOKS', '#235575'],
  bread: ['ዳቦ ቤት', 'FRESH BREAD', '#c85926'],
  juice: ['ጭማቂ', 'JUICE', '#32714d'],
  flowers: ['አበባ', 'FLOWERS', '#9b3852'],
  music: ['ሙዚቃ', 'MUSIC', '#4e3974'],
  bike: ['ብስክሌት', 'CYCLES', '#12696d'],
  tea: ['ሻይ', 'TEA HOUSE', '#ae4232'],
  hotelSmall: ['ሰላም', 'SELAM HOTEL', '#2a5161'],
  fruit: ['ፍራፍሬ', 'FRUIT', '#9e4726'],
  cloth: ['ጨርቅ', 'TEXTILES', '#912849'],
  food: ['ምግብ ቤት', 'RESTAURANT', '#344862'],
  cameroon: ['ካሜሩን ጎዳና', 'CAMEROON ST', '#11604d'],
  bole: ['ቦሌ', 'BOLE', '#196451'],
  rail: ['ቀላል ባቡር', 'LIGHT RAIL', '#327547'],
} as const
export type Sign = keyof typeof labels
const names = Object.keys(labels) as Sign[]
const displays = [...shops.map(name => `${name}Window` as const), 'store', 'doors'] as const
const panels = [...displays, 'pavers', 'cycle'] as const
export type Tile = Sign | typeof panels[number] | 'white' | 'light' | 'glass' | 'windows' | 'arch'
  | 'bikeLane' | 'clock' | 'asphalt' | 'curb' | 'woven' | 'bark' | 'jebena'
  | 'rustStripe' | 'jadeStripe' | 'goldStripe'

export const backlit: ReadonlySet<Tile> = new Set<Tile>([
  ...names, ...displays, 'light', 'glass', 'windows', 'arch', 'clock', 'jebena',
])

const size = 2048
function region(tile: Tile) {
  const panel = panels.findIndex(name => name === tile)
  if (panel >= 0) return [panel % 4 * 384, 1280 + Math.floor(panel / 4) * 192, 384, 192] as const
  switch (tile) {
    case 'white': return [1984, 1984, 1, 1] as const
    case 'curb': return [1536, 640, 512, 32] as const
    case 'rustStripe': return [1536, 672, 512, 32] as const
    case 'jadeStripe': return [1536, 704, 512, 32] as const
    case 'goldStripe': return [1536, 736, 512, 32] as const
    case 'glass': return [0, 768, 768, 512] as const
    case 'windows': return [768, 768, 768, 512] as const
    case 'arch': return [1536, 768, 512, 512] as const
    case 'asphalt': return [1536, 1280, 256, 512] as const
    case 'bikeLane': return [1792, 1280, 256, 512] as const
    case 'clock': return [1536, 1792, 256, 256] as const
    case 'woven': return [1792, 1792, 256, 64] as const
    case 'bark': return [1792, 1856, 128, 192] as const
    case 'jebena': return [1920, 1856, 128, 64] as const
    default: {
      const i = names.findIndex(name => name === tile)
      return [i % 4 * 512, Math.floor(i / 4) * 128, 512, 128] as const
    }
  }
}

const coordinates = new Map<Tile, readonly [number, number, number, number]>()
export function uv(tile: Tile) {
  if (tile === 'light') tile = 'white'
  let tex = coordinates.get(tile)
  if (!tex) {
    const [x, y, w, h] = region(tile)
    const inset = tile === 'white' ? 0.5 : 4
    tex = [(x + inset) / size, 1 - (y + h - inset) / size, (x + w - inset) / size, 1 - (y + inset) / size]
    coordinates.set(tile, tex)
  }
  return tex
}

function paint(c: CanvasRenderingContext2D, evening: boolean) {
  const rect = (x: number, y: number, w: number, h: number, color: string | CanvasGradient) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const circle = (x: number, y: number, r: number, color: string) => {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  rect(0, 0, size, size, '#fff')
  c.textAlign = 'center'
  for (const name of names) {
    const [am, en, bg] = labels[name]
    const [x, y] = region(name)
    rect(x, y, 512, 128, bg)
    if (evening) {
      rect(x, y, 512, 128, '#18113147')
      for (const edge of [y + 7, y + 117]) rect(x + 9, edge, 494, 4, '#ffcd78')
      c.save()
      c.shadowColor = '#ffad52'
      c.shadowBlur = 8
    }
    for (const side of [x + 21, x + 491]) {
      rect(side - 1, y + 19, 2, 90, '#efc977')
      rect(side - 5, y + 59, 10, 10, '#ffdc8a')
    }
    c.fillStyle = '#fff9e4'
    c.font = 'bold 60px "Noto Sans Ethiopic", Kefa, sans-serif'
    c.fillText(am, x + 256, y + 64, 424)
    c.font = 'bold 38px Arial, sans-serif'
    c.fillText(en, x + 256, y + 109, 424)
    if (evening) c.restore()
  }

  for (const name of [...shops, 'store', 'doors'] as const) {
    const [x, y] = region(name === 'store' || name === 'doors' ? name : `${name}Window`)
    c.save()
    c.translate(x, y)
    display(c, name, evening)
    c.restore()
  }
  for (const tile of ['windows', 'glass', 'arch'] as const) {
    const [x, y, w, h] = region(tile)
    const glass = tile === 'glass'
    const sky = c.createLinearGradient(x, y, x, y + h)
    sky.addColorStop(0, evening ? '#455486' : glass ? '#ade2eb' : '#355268')
    sky.addColorStop(0.53, evening ? '#1a284c' : glass ? '#5496ad' : '#192e42')
    sky.addColorStop(1, evening ? '#463a59' : glass ? '#235572' : '#475667')
    rect(x, y, w, h, sky)
    for (const offset of [0.23, 0.8]) {
      c.beginPath()
      c.moveTo(x + offset * w, y)
      c.lineTo(x + (offset + 0.18) * w, y)
      c.lineTo(x + (offset - 0.05) * w, y + h)
      c.lineTo(x + (offset - 0.23) * w, y + h)
      c.fillStyle = '#cdefff29'
      c.fill()
    }
    const rows = tile === 'windows' || glass ? 4 : 1
    const cols = glass ? 10 : tile === 'arch' ? 4 : 6
    const pane = w / cols
    for (let row = 0; row < rows; row++) {
      const top = y + row * h / rows
      for (let i = 0; i < cols; i++) {
        const left = x + i * pane
        if (rows > 1) {
          rect(left, top, pane, h / rows, (i * 23 + row * 19) % 7 < 2 ? '#b6e2ee36' : '#17274018')
          if (!evening && tile === 'windows') {
            if ((i + row * 3) % 5 === 0) rect(left, top, pane, 73, '#e9b572')
            rect(left + pane * 0.5, top, 4, 128, '#a7afa9')
            rect(left, top, pane, 28, '#15283c99')
          }
        }
        if (evening) lightPane(c, left, top, pane, h / rows, i, row)
        rect(left, top, glass ? 6 : 10, h / rows, '#183347')
        rect(left + 9, top, 3, h / rows, evening ? '#576083' : '#a2b9c3')
      }
      rect(x, top, w, glass ? 11 : 15, '#193648')
      rect(x, top + 15, w, 3, evening ? '#697197' : '#b7cdd2')
      if (tile === 'windows') rect(x, top + 92, w, 36, evening ? '#5d5263' : '#ddcdaf')
    }
    if (tile === 'arch') {
      c.lineWidth = 36
      c.strokeStyle = '#ffc574'
      c.beginPath()
      c.arc(x + 256, y + 251, 214, Math.PI, 2 * Math.PI)
      c.stroke()
      rect(x, y + 242, w, 15, '#e1b87e')
      for (const i of [-1, 1]) rect(x + 240 + i * 215, y + 242, 32, 270, '#ffc574')
    }
  }
  for (const [tile, color] of [['curb', '#a59586'], ['rustStripe', '#bf452d'],
    ['jadeStripe', '#217268'], ['goldStripe', '#e19729']] as const) {
    const [x, y, w, h] = region(tile)
    const step = (w - 8) / (tile === 'curb' ? 14 : 19)
    rect(x, y, w, h, '#ffecca')
    for (let i = tile === 'curb' ? 1 : 0; i * step < w - 8; i += 2) rect(x + 4 + i * step, y, step, h, color)
  }
  const [wx, wy] = region('woven')
  rect(wx, wy, 256, 64, '#753026')
  for (const offset of [6, 52]) rect(wx, wy + offset, 256, 6, '#ffca75')
  for (let i = 0; i < 8; i++) {
    const x = wx + 19 + i * 31
    c.beginPath()
    c.moveTo(x - 15, wy + 32)
    c.lineTo(x, wy + 14)
    c.lineTo(x + 15, wy + 32)
    c.lineTo(x, wy + 50)
    c.fillStyle = i % 2 ? '#f2a242' : '#fff4cb'
    c.fill()
    rect(x - 4, wy + 28, 8, 8, '#376653')
  }
  const [tx, ty] = region('bark')
  rect(tx, ty, 128, 192, '#af7d4e')
  for (let i = 0; i < 12; i++) {
    rect(tx, ty + i * 16, 128, 4, '#83583f')
    rect(tx + i % 3 * 24, ty + i * 16 + 4, 68, 3, '#d09361')
  }
  const [jx, jy] = region('jebena')
  rect(jx, jy, 128, 64, '#633324')
  circle(jx + 77, jy + 36, 11, '#ffeca9')
  circle(jx + 77, jy + 36, 7, '#633324')
  circle(jx + 61, jy + 39, 16, '#ffeca9')
  rect(jx + 57, jy + 11, 8, 22, '#ffeca9')
  rect(jx + 54, jy + 10, 14, 4, '#ffeca9')
  c.beginPath()
  c.moveTo(jx + 34, jy + 19)
  c.lineTo(jx + 57, jy + 34)
  c.lineTo(jx + 51, jy + 44)
  c.fillStyle = '#ffeca9'
  c.fill()
  rect(jx + 46, jy + 36, 30, 3, '#c35328')
  for (const x of [jx + 17, jx + 111]) circle(x, jy + 32, 4, '#f1964a')

  let seed = 97
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const [px, py] = region('pavers')
  rect(px, py, 384, 192, '#c8b49b')
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 12; j++) {
      const x = px + 4 + j * 31.33, y = py + 4 + i * 30.66
      rect(x, y, 30.3, 29.6, ['#e7d6b9', '#e0cdb2', '#eddcc2', '#e5d5bc'][Math.floor(random() * 4)]!)
      rect(x, y, 30, 1.5, '#ffebd3')
    }
  }
  for (const tile of ['asphalt', 'cycle', 'pavers', 'bikeLane'] as const) {
    const [x, y, w, h] = region(tile)
    if (tile === 'asphalt') {
      rect(x, y, w, h, '#525665')
      for (const track of [x + 120, x + 205]) {
        const wear = c.createLinearGradient(track - 29, y, track + 29, y)
        wear.addColorStop(0, '#33344000')
        wear.addColorStop(0.5, '#33344044')
        wear.addColorStop(1, '#33344000')
        rect(track - 29, y, 58, h, wear)
      }
      rect(x + 39, y + 124, 61, 155, '#565a69')
      rect(x + 40, y + 124, 3, 155, '#444855')
      rect(x + 40, y + 278, 60, 2, '#444855')
    } else if (tile !== 'pavers') rect(x, y, w, h, '#348776')
    for (let i = 0; i < w * h / 33; i++) {
      rect(x + random() * (w - 4), y + random() * (h - 3), 1 + random() * 3, 1 + random() * 2,
        i % 2 ? '#161a301f' : '#fff0cd1a')
    }
  }
  const [lx, ly] = region('cycle')
  for (const x of [lx + 62, lx + 188, lx + 313]) {
    for (const y of [ly + 23, ly + 154]) rect(x, y, 10, 10, '#7ac6a2')
  }
  const [bx, by] = region('bikeLane')
  c.strokeStyle = '#fff7da'
  c.lineWidth = 15
  c.lineJoin = 'round'
  for (const x of [bx + 66, bx + 190]) {
    c.beginPath()
    c.ellipse(x, by + 300, 42, 65, 0, 0, Math.PI * 2)
    c.stroke()
  }
  c.beginPath()
  for (const [x, y] of [[66, 300], [95, 211], [163, 211], [124, 300], [66, 300], [124, 300], [88, 190],
    [74, 190], [104, 190]] as const) c.lineTo(bx + x, by + y)
  c.moveTo(bx + 190, by + 300)
  c.lineTo(bx + 155, by + 174)
  c.lineTo(bx + 181, by + 174)
  for (const y of [38, 412]) {
    c.moveTo(bx + 57, by + y + 61)
    c.lineTo(bx + 128, by + y)
    c.lineTo(bx + 199, by + y + 61)
  }
  c.stroke()
  const [cx, cy] = region('clock')
  circle(cx + 128, cy + 128, 123, '#333a40')
  circle(cx + 128, cy + 128, 108, '#fff4cb')
  for (let i = 0; i < 12; i++) circle(cx + 128 + 90 * Math.sin(i * Math.PI / 6), cy + 128 + 90 * Math.cos(i * Math.PI / 6), 6, '#333a40')
  rect(cx + 121, cy + 49, 14, 85, '#333a40')
  rect(cx + 126, cy + 121, 61, 14, '#333a40')
}

export function cityAtlas(evening: boolean) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) return null
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  paint(context, evening)
  const font = '60px "Noto Sans Ethiopic"'
  if (document.fonts && !document.fonts.check(font, 'አዲስ')) {
    void document.fonts.load(font, 'አዲስ').then(() => {
      paint(context, evening)
      texture.needsUpdate = true
    }, () => {})
  }
  return texture
}
