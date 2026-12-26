// Run from web with BLENDER pointing to a Blender 5 executable.
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const out = resolve(process.argv[2] ?? 'public/addis')
const scratch = mkdtempSync(join(tmpdir(), 'fidel-portraits-'))
try {
  const entry = join(scratch, 'subjects.mjs')
  await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import { Vector3, Color } from 'three'
        import { makePerson } from './src/app/addis/people'
        import { residents, memories } from './src/app/addis/stories'
        export function cast() {
          return [...residents, ...memories].map(({id, seed}) => {
            const actor = makePerson(seed, 'walk')
            actor.animate(.5, 0, 0)
            actor.root.updateMatrixWorld(true)
            const mesh = actor.root.children[0]
            const g = mesh.geometry, xyz = new Vector3(), color = new Color()
            const vertices = [], colors = [], faces = []
            for (let i = 0; i < g.attributes.position.count; i++) {
              mesh.getVertexPosition(i, xyz).applyMatrix4(mesh.matrixWorld)
              vertices.push([xyz.x, -xyz.z, xyz.y])
              colors.push(color.fromBufferAttribute(g.attributes.color, i).toArray().concat(1))
            }
            for (let i = 0; i < g.index.count; i += 3) faces.push(Array.from(g.index.array.slice(i, i+3)))
            return { id, vertices, colors, faces }
          })
        }`,
    },
    platform: 'node', bundle: true, format: 'esm', outfile: entry,
  })
  const { cast } = await import(pathToFileURL(entry))
  const data = join(scratch, 'cast.json')
  writeFileSync(data, JSON.stringify(cast()))
  execFileSync(process.env.BLENDER ?? 'blender', [
    '-b', '--factory-startup', '--disable-autoexec', '-t', '3', '--python-exit-code', '1',
    '-P', 'scripts/addis-portraits.py', '--', data, out, ...process.argv.slice(3),
  ], { stdio: 'inherit' })
} finally {
  rmSync(scratch, { force: true, recursive: true })
}
