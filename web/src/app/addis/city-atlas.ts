import { CanvasTexture, SRGBColorSpace } from 'three'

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
export type Tile = Sign | 'white' | 'glass' | 'windows' | 'store' | 'arch' | 'bikeLane' | 'clock'

const size = 2048
function region(tile: Tile) {
  switch (tile) {
    case 'white': return [1920, 1920, 1, 1] as const
    case 'glass': return [0, 768, 1024, 768] as const
    case 'windows': return [1024, 768, 1024, 768] as const
    case 'store': return [0, 1536, 1024, 512] as const
    case 'arch': return [1024, 1536, 512, 512] as const
    case 'bikeLane': return [1536, 1536, 256, 512] as const
    case 'clock': return [1792, 1536, 256, 256] as const
    default: {
      const i = names.indexOf(tile)
      return [i % 4 * 512, Math.floor(i / 4) * 128, 512, 128] as const
    }
  }
}

const coordinates = new Map<Tile, readonly number[]>()
export function uv(tile: Tile) {
  let tex = coordinates.get(tile)
  if (!tex) {
    const [x, y, w, h] = region(tile)
    const inset = tile === 'white' ? 0.5 : 4
    tex = [(x + inset) / size, 1 - (y + h - inset) / size, (x + w - inset) / size, 1 - (y + inset) / size]
    coordinates.set(tile, tex)
  }
  return tex
}

function paint(c: CanvasRenderingContext2D) {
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
    for (const side of [x + 21, x + 491]) {
      rect(side - 1, y + 19, 2, 90, '#efc977')
      rect(side - 5, y + 59, 10, 10, '#ffdc8a')
    }
    c.fillStyle = '#fff9e4'
    c.font = 'bold 60px "Noto Sans Ethiopic", Kefa, sans-serif'
    c.fillText(am, x + 256, y + 64, 424)
    c.font = 'bold 38px Arial, sans-serif'
    c.fillText(en, x + 256, y + 109, 424)
  }

  for (const tile of ['windows', 'glass', 'store', 'arch'] as const) {
    const [x, y, w, h] = region(tile)
    const retail = tile === 'store'
    const glass = tile === 'glass'
    const sky = c.createLinearGradient(x, y, x, y + h)
    sky.addColorStop(0, glass ? '#ade2eb' : '#355268')
    sky.addColorStop(0.53, glass ? '#5496ad' : '#192e42')
    sky.addColorStop(1, glass ? '#235572' : '#475667')
    rect(x, y, w, h, sky)
    if (retail) {
      for (let i = 0; i < 7; i++) {
        const lamp = x + i * 153 + 50
        rect(lamp, y, 4, 92, '#192334')
        circle(lamp, y + 90, 23, '#ffcc6d')
        circle(lamp, y + 94, 15, '#fff5be')
      }
      for (let i = 0; i < 3; i++) {
        const shelf = y + 248 + i * 79
        rect(x, shelf, w, 14, '#b78356')
        for (let j = 0; j < 28; j++) {
          const height = 20 + ((j * 7 + i * 31) % 47)
          rect(x + 37 * j, shelf - height, 29, height, ['#db9240', '#a35c39', '#e0b86e', '#659a88'][(i + j) % 4]!)
        }
      }
      rect(x + 376, y + 32, 272, 480, '#163041')
      rect(x + 509, y + 32, 7, 480, '#bbb3a4')
      for (const dx of [483, 536]) rect(x + dx, y + 261, 7, 76, '#ffda85')
    }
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
    const cols = glass ? 10 : retail ? 8 : tile === 'arch' ? 4 : 6
    const pane = w / cols
    for (let row = 0; row < rows; row++) {
      const top = y + row * h / rows
      for (let i = 0; i < cols; i++) {
        const left = x + i * pane
        if (rows > 1) {
          rect(left, top, pane, h / rows, (i * 23 + row * 19) % 7 < 2 ? '#b6e2ee36' : '#17274018')
          if (tile === 'windows') {
            if ((i + row * 3) % 5 === 0) rect(left, top, pane, 110, '#e9b572')
            rect(left + pane * 0.5, top, 5, 192, '#a7afa9')
            rect(left, top, pane, 28, '#15283c99')
          }
        }
        rect(left, top, glass ? 6 : 10, h / rows, '#183347')
        rect(left + 9, top, 3, h / rows, '#a2b9c3')
      }
      rect(x, top, w, glass ? 11 : 15, '#193648')
      rect(x, top + 15, w, 3, '#b7cdd2')
      if (tile === 'windows') rect(x, top + 137, w, 55, '#ddcdaf')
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
  const [bx, by, bw, bh] = region('bikeLane')
  rect(bx, by, bw, bh, '#348776')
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

export function cityAtlas() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) return null
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  paint(context)
  const font = '60px "Noto Sans Ethiopic"'
  if (document.fonts && !document.fonts.check(font, 'አዲስ')) {
    void document.fonts.load(font, 'አዲስ').then(() => {
      paint(context)
      texture.needsUpdate = true
    }, () => {})
  }
  return texture
}
