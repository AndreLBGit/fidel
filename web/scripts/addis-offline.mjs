import { build } from 'esbuild'
import { dirname, join, resolve } from 'node:path'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const output = resolve(process.argv[2] ?? 'build/Echoes-of-Addis.html')
const read = file => readFile(file, 'utf8')
async function asset(path, type) {
  const bytes = await readFile(join('dist', path))
  return 'data:' + type + ';base64,' + bytes.toString('base64')
}

const stories = await build({
  entryPoints: ['src/app/addis/stories.ts'], platform: 'node', bundle: true, write: false, format: 'esm',
})
const source = Buffer.from(stories.outputFiles[0].contents).toString('base64')
const { gamePhrases, gameClips, residents, allMemories } = await import('data:text/javascript;base64,' + source)
const curriculum = JSON.parse(await read('dist/content.json'))
const phrases = curriculum.phrases.filter(p => gamePhrases.includes(p.id))
if (phrases.length !== gamePhrases.length) throw Error('Missing game phrases in the curriculum')

const audio = {}
for (const clip of gameClips) {
  const key = clip.kind + ':' + clip.id
  const path = curriculum.audio[key]
  if (!path) throw Error('Missing pronunciation for ' + key)
  audio[key] = await asset('audio/' + path, 'audio/mpeg')
}
const ambience = {}
for (const name of ['avenue', 'market', 'park', 'rail', 'rain']) ambience[name] = await asset('addis/' + name + '.mp3', 'audio/mpeg')
const pictures = { cover: await asset('addis/cover.webp', 'image/webp') }
for (const { id } of [...residents, ...allMemories]) pictures[id] = await asset('addis/' + id + '.webp', 'image/webp')

const { outputFiles } = await build({
  entryPoints: ['src/app/addis/standalone.tsx'], format: 'iife', bundle: true, write: false, outdir: 'build',
  platform: 'browser', target: 'es2022', minify: true, legalComments: 'inline',
  jsx: 'automatic', jsxImportSource: 'preact',
  define: {
    'import.meta.env': JSON.stringify({ BASE_URL: '', PROD: true, DEV: false }),
    ADDIS_CONTENT: JSON.stringify({ phrases, audio, numbers: curriculum.numbers }),
    ADDIS_ART: JSON.stringify(pictures),
    ADDIS_AMBIENCE: JSON.stringify(ambience),
  },
})

const packages = ['three', 'idb', 'preact', '@preact/signals', '@preact/signals-core']
const map = JSON.parse(await read('src/app/addis/addis-map.json'))
const licenses = [
  await read('../LICENSE'), await read('../curriculum/OFL.txt'),
  [map.source, map.copyright, 'Map data under the Open Database License 1.0', map.license,
    'Download the adapted database from City map → Map data.',
    'Mapzen Terrain Tiles, SRTM data courtesy of the US Geological Survey.',
    'https://registry.opendata.aws/terrain-tiles/'].join('\n'),
]
for (const name of packages) licenses.push(name + '\n' + await read('node_modules/' + name + '/LICENSE'))
const inline = ext => outputFiles.find(file => file.path.endsWith(ext)).text
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#123634">
<title>Echoes of Addis · Fidel</title>
<link rel="icon" href="${await asset('favicon.png', 'image/png')}">
<style>
@font-face {
  font-family: 'Noto Sans Ethiopic';
  src: url('${await asset('fonts/NotoSansEthiopic.woff2', 'font/woff2')}') format('woff2');
  font-display: swap;
  unicode-range: U+1200-139F,U+2D80-2DDF,U+AB00-AB2F;
}
${inline('.css')}
.offline-cover { background: #103937; color: #fff7e4; border-radius: 24px; overflow: hidden; margin: clamp(12px,5vw,80px) auto; width: min(92%,540px); }
.offline-cover img { display: block; width: 100%; }
.offline-cover article { padding: 24px; }
.offline-cover h1 { font-size: clamp(28px,6.5vw,44px); line-height: 1.15; margin: 12px 0; }
.offline-cover b, .offline-cover small { color: #ffe4a3; }
.offline-cover a { display: inline-block; background: #ffca62; color: #132f2b; padding: 12px 22px; border-radius: 32px; text-decoration: none; font-weight: 700; }
</style>
</head>
<body>
<div id="root">Opening Addis…</div>
<script>${inline('.js').replace(/<\/script/gi, '<\\/script')}</script>
<template id="open-source-licenses">${licenses.join('\n\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</template>
</body>
</html>`
await mkdir(dirname(output), { recursive: true })
await writeFile(output, html)
console.log('Wrote', output, 'with', gameClips.length, 'pronunciations')
