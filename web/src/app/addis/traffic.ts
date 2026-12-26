import * as THREE from 'three'
import type { Block } from './navigation'
import { contact, start, type Point } from './stories'
import { makeFleet, models, type Model } from './traffic-engine'
import { axles, body, signs, train } from './traffic-models'

const sides = [-1, 1]

function routeBoard(place: string) {
  const canvas = typeof document !== 'undefined' && document.createElement('canvas')
  const context = canvas && canvas.getContext('2d')
  if (!canvas || !context) return new THREE.MeshBasicMaterial({ color: 0xffdc75 })
  canvas.width = 512
  canvas.height = 112
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const font = 'bold 84px "Noto Sans Ethiopic", Kefa, sans-serif'
  const paint = () => {
    context.fillStyle = '#fff2ce'
    context.fillRect(0, 0, 512, 112)
    for (const [index, color] of ['#13905e', '#f6b932', '#d03336'].entries()) {
      context.fillStyle = color
      context.fillRect(0, 37 * index, 23, 38)
      context.fillRect(489, 37 * index, 23, 38)
    }
    context.font = font
    context.fillStyle = '#102e64'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(place, 256, 58, 422)
    map.needsUpdate = true
  }
  paint()
  if (document.fonts && !document.fonts.check(font, place)) {
    void document.fonts.load(font, place).then(paint, () => {})
  }
  return new THREE.MeshBasicMaterial({ map })
}

function shadow() {
  const pixels = new Uint8Array(32 * 32 * 4)
  for (let i = 0; i < pixels.length / 4; i++) {
    const x = Math.max(0, Math.abs(i % 32 - 15.5) - 8)
    const z = Math.max(0, Math.abs(Math.floor(i / 32) - 15.5) - 10)
    pixels.set([255, 255, 255, 255 * Math.exp(-x * x / 13 - z * z / 7)], i * 4)
  }
  const map = new THREE.DataTexture(pixels, 32, 32)
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return new THREE.MeshBasicMaterial({ map, color: 0x172331, transparent: true, opacity: 0.48, depthWrite: false })
}

function obstructsCamera(rider: Point, camera: Point, block: Block) {
  const x = block.x - rider.x, z = block.z - rider.z
  const w = block.w / 2 + .16, d = block.d / 2 + .16
  const dx = camera.x - rider.x || 1e-8
  const dz = camera.z - rider.z || 1e-8
  const left = (x - w) / dx, right = (x + w) / dx
  const front = (z - d) / dz, back = (z + d) / dz
  return Math.max(0, Math.min(left, right), Math.min(front, back)) <
    Math.min(1, Math.max(left, right), Math.max(front, back))
}

export function makeTraffic() {
  const root = new THREE.Group()
  const vehicles: Block[] = []
  const { cars, advance } = makeFleet()
  const batches: THREE.InstancedMesh[] = []
  const enamel = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: 0x253341 })
  function batch(name: string, geometry: THREE.BufferGeometry, material: THREE.Material, count: number) {
    const mesh = new THREE.InstancedMesh(geometry, material, count)
    mesh.name = name
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    batches.push(mesh)
    root.add(mesh)
    return mesh
  }
  const shells = new Map<Model, THREE.InstancedMesh>()
  for (const { model } of cars) {
    if (shells.has(model)) continue
    const count = cars.filter(c => c.model === model).length
    shells.set(model, batch(model, body(model), enamel, count))
  }
  const wheels = batch('Wheels', axles(), enamel, cars.length * 2)
  const shades = batch('Shadows', new THREE.PlaneGeometry().rotateX(-Math.PI / 2), shadow(), cars.length)
  const lights = batch('Lamps', new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), cars.length * 4)
  const headlamp = new THREE.Color(0xfff2c8)
  const tail = new THREE.Color(0xb82026)
  const brake = new THREE.Color(0xff4934)
  const buses = cars.filter(c => c.model === 'minibus' || c.model === 'bus')
  const boards = ['dawit', 'almaz', 'lily'].map(id => {
    const place = contact(id).am
    return batch(place, new THREE.PlaneGeometry(), routeBoard(place), buses.length * 2)
  })

  const frame = new THREE.Matrix4()
  const part = new THREE.Object3D()
  const world = new THREE.Matrix4()
  function instance(mesh: THREE.InstancedMesh, x: number, y: number, z: number,
    w: number, h: number, d: number, roll = 0, yaw = 0) {
    part.position.set(x, y, z)
    part.scale.set(w, h, d)
    part.rotation.set(roll, yaw, 0)
    part.updateMatrix()
    mesh.setMatrixAt(mesh.count++, world.multiplyMatrices(frame, part.matrix))
  }

  function draw(rider: Point, camera?: Point) {
    vehicles.length = 0
    for (const mesh of batches) mesh.count = 0
    for (const car of cars) {
      const { model, block, yaw } = car
      const distanceSq = (block.x - rider.x) ** 2 + (block.z - rider.z) ** 2
      if (distanceSq > 180 ** 2) continue
      if (distanceSq < 36 ** 2) vehicles.push(block)
      if (camera && distanceSq < 12 ** 2 && obstructsCamera(rider, camera, block)) continue
      const { width, length, axle, radius } = models[model]
      frame.makeRotationY(yaw).setPosition(block.x, 0, block.z)
      const shell = shells.get(model)!
      shell.setMatrixAt(shell.count++, frame)
      instance(shades, 0, 0.045, 0, width * 1.54, 1, length * 1.29)
      for (const side of sides) {
        instance(wheels, 0, radius, side * axle, width, radius, radius, car.roll)
        lights.setColorAt(lights.count, headlamp)
        instance(lights, side * width * 0.33, radius + 0.37, -length / 2 + 0.04, width * 0.15, 0.16, 0.075)
        lights.setColorAt(lights.count, car.braking ? brake : tail)
        instance(lights, side * width * 0.37, radius + 0.41, length / 2 - 0.04, width * 0.15, 0.24, 0.075)
      }
      if (model === 'minibus' || model === 'bus') {
        const sign = signs[model]
        const board = boards[yaw === 0 ? 0 : yaw === Math.PI / 2 ? 1 : 2]!
        for (const side of sides) {
          instance(board, 0, sign.y, side * (length / 2 - 0.014), sign.width, sign.height, 1, 0, side < 0 ? Math.PI : 0)
        }
      }
    }
    for (const mesh of batches) mesh.instanceMatrix.needsUpdate = true
    if (lights.instanceColor) lights.instanceColor.needsUpdate = true
  }

  draw(start)
  function animate(time: number, rider: Point, camera?: Point) {
    advance(time, rider)
    draw(rider, camera)
  }
  return { root, animate, vehicles }
}

export function makeTrain() {
  const root = new THREE.Group()
  const cars = new THREE.Mesh(train(), new THREE.MeshPhongMaterial({ vertexColors: true }))
  cars.rotation.y = Math.PI / 2
  root.add(cars)
  function animate(time: number) {
    root.position.x = 230 * Math.sin((time - 5) * 0.054)
  }
  animate(0)
  return { root, animate }
}
