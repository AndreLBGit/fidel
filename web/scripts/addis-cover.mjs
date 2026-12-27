import { build } from 'esbuild'
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const out = resolve(process.argv[2] ?? 'public/addis/cover.webp')
const work = mkdtempSync(join(tmpdir(), 'fidel-cover-'))
const parameters = { bundle: true, write: false, logLevel: 'silent' }

async function signs() {
  const result = await build({ ...parameters, stdin: { resolveDir: process.cwd(),
    contents: "import { cityAtlas } from './src/app/addis/city-atlas'; window.signs = () => cityAtlas().image.toDataURL()" } })
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const font = readFileSync('dist/fonts/NotoSansEthiopic.woff2').toString('base64')
    await page.addStyleTag({ content: `@font-face{font-family:'Noto Sans Ethiopic';src:url(data:font/woff2;base64,${font})}` })
    await page.addScriptTag({ content: result.outputFiles[0].text })
    const image = await page.evaluate(async () => {
      await document.fonts.load('60px "Noto Sans Ethiopic"', 'አዲስ')
      return window.signs()
    })
    writeFileSync(join(work, 'signs.png'), Buffer.from(image.split(',')[1], 'base64'))
  } finally {
    await browser.close()
  }
}

async function street() {
  const entry = join(work, 'street.mjs')
  const result = await build({ ...parameters, platform: 'node', format: 'esm', stdin: {
    resolveDir: process.cwd(), contents: `
      import { Box3, Color, Vector3, Mesh, Group } from 'three'
      import { makePerson } from './src/app/addis/people'
      import { makeCity } from './src/app/addis/city'
      import { axles, body } from './src/app/addis/traffic-models'
      import { models } from './src/app/addis/traffic-engine'
      const city = makeCity().root
      const scene = new Group()
      scene.add(city)
      function streetUser(id, x, z, yaw, speed) {
        const actor = makePerson(id, id === 0 ? 'bike' : 'walk')
        actor.animate(.55, speed, 0, id === 1 ? { kind: 'wave', elapsed: .8 } : undefined)
        actor.root.position.set(x, .03, z)
        actor.root.rotation.y = yaw
        scene.add(actor.root)
      }
      function transport(model, x, z, yaw) {
        const car = new Group()
        const { width, radius, axle } = models[model]
        car.add(new Mesh(body(model)))
        for (const side of [-1, 1]) {
          const wheels = new Mesh(axles())
          wheels.position.set(0, radius, side * axle)
          wheels.scale.set(width, radius, radius)
          car.add(wheels)
        }
        car.position.set(x, .03, z)
        car.rotation.y = yaw
        scene.add(car)
      }
      streetUser(0, 106.7, 147.8, 2.39, 4.9)
      streetUser(1, 108.55, 145.6, 2.48, 0)
      streetUser(6, 90.8, 127, 3.04, 1)
      streetUser(3, 91, 142, .15, 1.2)
      streetUser(8, 109.4, 123, 2.93, 1.4)
      transport('minibus', 103.4, 140.5, Math.PI - .05)
      transport('taxi', 96.5, 135, Math.PI)
      transport('coral', 103.5, 118, 0)
      transport('minibus', 96.5, 111, Math.PI)
      scene.updateMatrixWorld(true)
      export function geometry() {
        const solids = []
        const zone = new Box3(new Vector3(25, -1, -40), new Vector3(173, 96, 168))
        const p = new Vector3(), c = new Color()
        scene.traverse(mesh => {
          if (!mesh.isMesh || mesh.material.transparent || !zone.intersectsBox(new Box3().setFromObject(mesh))) return
          const g = mesh.geometry
          const { position, color, uv } = g.attributes
          const data = { xyz: [], rgb: [], uv: [], faces: [] }
          const building = mesh.parent === city && uv && color
          for (let i = 0; i < position.count; i++) {
            mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld)
            data.xyz.push([p.x - 106, 150 - p.z, p.y])
            if (color) c.fromBufferAttribute(color, i)
            else c.setHex(0xffffff)
            data.rgb.push(c.r, c.g, c.b, 1)
            if (building) data.uv.push([uv.getX(i), uv.getY(i)])
          }
          for (let i = 0; i < (g.index?.count ?? position.count); i += 3) {
            data.faces.push(g.index ? [g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)] : [i,i+1,i+2])
          }
          solids.push(data)
        })
        return solids
      }
    `,
  } })
  writeFileSync(entry, result.outputFiles[0].text)
  const { geometry } = await import(pathToFileURL(entry))
  writeFileSync(join(work, 'street.json'), JSON.stringify(geometry()))
}

try {
  await signs()
  await street()
  execFileSync(process.env.BLENDER ?? 'blender', [
    '-b', '--factory-startup', '--disable-autoexec', '-t', '3', '--python-exit-code', '1',
    '-P', 'scripts/addis-cover.py', '--', work, out, ...process.argv.slice(3),
  ], { stdio: 'inherit' })
} finally {
  rmSync(work, { recursive: true, force: true })
}
