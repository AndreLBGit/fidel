import { Box3, DirectionalLight, HemisphereLight, OrthographicCamera, Scene, WebGLRenderer } from 'three'
import { makePerson } from './people'

export function makeFitting(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) throw new Error('Rider preview requires WebGL 2')
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setPixelRatio(2)
  renderer.setSize(140, 160, false)

  const scene = new Scene()
  const camera = new OrthographicCamera(-.315, .315, .36, -.36, .1, 4)
  camera.position.z = -2
  camera.rotation.y = Math.PI
  const key = new DirectionalLight(0xfff2de, 2.35)
  key.position.set(3, 4, -5)
  const rim = new DirectionalLight(0xc7e9ff, 2)
  rim.position.set(-3, 2, 3)
  scene.add(key, rim, new HemisphereLight(0xfff8ef, 0xe6d5cd, 1.9))

  let portrait: { styleIndex: number; jacket: string; person: ReturnType<typeof makePerson> } | undefined
  return {
    draw(styleIndex: number, jacket: string, angle: number) {
      if (portrait?.styleIndex !== styleIndex || portrait.jacket !== jacket) {
        portrait?.person.dispose()
        const person = makePerson(0, 'walk', jacket, styleIndex)
        scene.add(person.root)
        const crown = new Box3().setFromObject(person.root, true).max.y
        camera.position.y = crown + .04 - camera.top
        portrait = { styleIndex, jacket, person }
      }
      portrait.person.root.rotation.y = angle
      renderer.render(scene, camera)
    },
    dispose() {
      portrait?.person.dispose()
      portrait = undefined
      key.dispose()
      rim.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
