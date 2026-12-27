import { CanvasTexture, PerspectiveCamera, SRGBColorSpace, Sprite, SpriteMaterial, Vector3 } from 'three'
import { requireContent } from '../store'
import { distance, streetLines, type Point } from './stories'
import type { Gesture } from './people'

export function gestureFor(bond: number): Gesture['kind'] {
  return bond < 0 ? 'nod' : bond < 3 ? 'wave' : 'welcome'
}

export function makeGreeting(groundAt: (point: Point) => number) {
  const card = document.createElement('canvas')
  card.width = 512
  card.height = 216
  const pen = card.getContext('2d')!
  const texture = new CanvasTexture(card)
  texture.colorSpace = SRGBColorSpace
  const balloon = new Sprite(new SpriteMaterial({ map: texture, fog: false, depthTest: false, depthWrite: false, toneMapped: false }))
  balloon.center.set(.5, 0)
  balloon.renderOrder = 2
  const projected = new Vector3()
  let last = ''

  function paint(name: string, id: number, hints: boolean) {
    const key = name + id + hints + document.fonts.status
    if (key === last) return
    last = key
    const words = requireContent().phrases.find(p => p.id === id)!
    pen.clearRect(0, 0, card.width, card.height)
    pen.beginPath()
    pen.roundRect(10, 8, 492, 164, 45)
    pen.moveTo(222, 171)
    pen.lineTo(256, 209)
    pen.lineTo(290, 171)
    pen.fillStyle = '#fff9ea'
    pen.strokeStyle = '#103438'
    pen.lineWidth = 13
    pen.lineJoin = 'round'
    pen.stroke()
    pen.fill()
    pen.textAlign = 'center'
    pen.fillStyle = '#153331'
    pen.font = '700 60px "Noto Sans Ethiopic", sans-serif'
    pen.fillText(words.amharic, 256, 89, 441)
    pen.fillStyle = '#13665e'
    pen.font = '600 40px system-ui, sans-serif'
    const caption = name ? (hints ? name + ' · ' + words.english : name) : (hints ? words.english : words.transliteration)
    pen.fillText(caption, 256, 145, 446)
    texture.needsUpdate = true
  }

  function show(camera: PerspectiveCamera, site: Point, id: number, hints: boolean, width: number, height: number, name = '') {
    balloon.position.set(site.x, groundAt(site) + 2.04, site.z)
    camera.updateMatrixWorld()
    projected.copy(balloon.position).applyMatrix4(camera.matrixWorldInverse)
    const depth = -projected.z
    if (depth < 1.2) return false
    const scale = 2 * depth / (height * camera.projectionMatrix.elements[5]!)
    const pixels = Math.min(182, Math.max(136, width * .39), height * .32)
    projected.applyMatrix4(camera.projectionMatrix)
    if ((1 - Math.abs(projected.x)) * width < pixels || projected.y > .40) return false
    if (!name && (projected.y < -.08 || Math.abs(projected.x) < .14)) return false
    balloon.scale.set(pixels * scale, pixels * scale * card.height / card.width, 1)
    paint(name, id, hints)
    balloon.visible = true
    return true
  }
  let lastLine = 0
  let next = 0
  let speaker: Point | undefined
  let started = 0
  function overhear(camera: PerspectiveCamera, walkers: readonly (Point | undefined)[], at: Point,
    places: Point[], done: string[], hints: boolean, width: number, height: number, time: number) {
    camera.updateMatrixWorld()
    for (const site of places) {
      if (distance(at, site) > 14) continue
      projected.set(site.x, groundAt(site) + 2.2, site.z).project(camera)
      if (projected.z < 1 && Math.abs(projected.x) < 1) return
    }
    if (speaker) {
      if (time - started < 3.5 && walkers.includes(speaker) && distance(at, speaker) < 21 &&
        show(camera, speaker, lastLine, hints, width, height)) return
      speaker = undefined
      next = time + 6
    }
    if (time < next) return
    next = time + .5
    const lines = streetLines(done, at)
    if (!lines.length) return
    const phrase = lines[(lines.indexOf(lastLine) + 1) % lines.length]!
    for (const walker of walkers) {
      if (!walker || distance(at, walker) > 18) continue
      if (!show(camera, walker, phrase, hints, width, height)) continue
      speaker = walker
      started = time
      lastLine = phrase
      break
    }
  }
  return { balloon, show, overhear }
}
