import { CanvasTexture, PerspectiveCamera, SRGBColorSpace, Sprite, SpriteMaterial, Vector3 } from 'three'
import { requireContent } from '../store'
import type { Spot } from './navigation'
import type { Gesture } from './people'

export function gestureFor(bond: number): Gesture['kind'] {
  return bond < 0 ? 'nod' : bond < 3 ? 'wave' : 'welcome'
}

export function makeGreeting() {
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

  function paint(name: string, kind: Gesture['kind'], hints: boolean) {
    const key = name + kind + hints + document.fonts.status
    if (key === last) return
    last = key
    const id = kind === 'welcome' ? 75 : kind === 'nod' ? 4 : 1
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
    pen.fillText(hints ? name + ' · ' + words.english : name, 256, 145, 446)
    texture.needsUpdate = true
  }

  function show(camera: PerspectiveCamera, site: Spot, kind: Gesture['kind'], hints: boolean, width: number, height: number) {
    balloon.position.set(site.x, 2.04, site.z)
    camera.updateMatrixWorld()
    projected.copy(balloon.position).applyMatrix4(camera.matrixWorldInverse)
    const depth = -projected.z
    if (depth < 1.2) return false
    const scale = 2 * depth / (height * camera.projectionMatrix.elements[5]!)
    const pixels = Math.min(182, Math.max(136, width * .39), height * .32)
    projected.applyMatrix4(camera.projectionMatrix)
    if ((1 - Math.abs(projected.x)) * width < pixels || projected.y > .40) return false
    balloon.scale.set(pixels * scale, pixels * scale * card.height / card.width, 1)
    paint(site.name, kind, hints)
    balloon.visible = true
    return true
  }
  return { balloon, show }
}
