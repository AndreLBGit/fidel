import { chromium, webkit, devices } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { stat } from 'node:fs/promises'
import { cpus, loadavg } from 'node:os'

const profiles = {
  desktop: [chromium, devices['Desktop Chrome']],
  phone: [chromium, devices['Pixel 7']],
  webkit: [webkit, devices['iPhone 15']],
}
const files = process.argv.slice(2)
if (!files.length) files.push('build/Echoes-of-Addis.html')
const origin = process.env.ORIGIN ?? 'edna'
if (!['edna', 'merkato'].includes(origin)) throw Error('Choose edna or merkato for ORIGIN')
const trials = Number(process.env.TRIALS ?? 5)
const warmupMs = 650
const sampleMs = Number(process.env.SAMPLE_MS ?? 3200)
if (!Number.isSafeInteger(sampleMs) || sampleMs <= 0) throw Error('SAMPLE_MS must be a positive integer')
if (!Number.isSafeInteger(trials) || trials <= 0) throw Error('TRIALS must be a positive integer')
const views = (process.env.VIEWS ?? 'street,atlas').split(',')
const weather = (process.env.WEATHER ?? 'clear').split(',')
const targets = (process.env.PROFILES ?? Object.keys(profiles).join(',')).split(',')
const emit = row => process.stdout.write(JSON.stringify(row) + '\n')
const percentile = (a, p) => a.toSorted((x, y) => x - y)[Math.floor((a.length - 1) * p)]

function longFrames(intervals) {
  const pauses = []
  let elapsed = 0
  for (const gap of intervals) {
    elapsed += gap
    if (gap > 90) pauses.push({ ms: Math.round(elapsed), gap: Math.round(gap) })
  }
  return pauses
}

async function ride(browser, device, file, view, condition) {
  const context = await browser.newContext({ ...device, offline: true })
  const errors = []
  try {
    const page = await context.newPage()
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (/Shader Error|GL_INVALID/i.test(m.text())) errors.push(m.text()) })
    page.on('request', r => { if (/^https?:/.test(r.url())) errors.push('Network request in offline build') })
    await page.addInitScript(() => {
      let draws = 0, calls = 0, tris = 0
      const intervals = [], resizes = []
      let world, size = '', since = 0
      const gl = globalThis.WebGL2RenderingContext?.prototype
      const canvas = CanvasRenderingContext2D.prototype
      function count(proto, key) {
        const original = proto[key]
        proto[key] = function (...args) {
          if (this.canvas.parentElement?.classList.contains('ride-world')) {
            draws++
            world = this.canvas
          }
          return original.apply(this, args)
        }
      }
      if (gl) {
        count(gl, 'clear')
        for (const [key, count, instances] of [['drawElements', 1], ['drawArrays', 2],
          ['drawElementsInstanced', 1, 4], ['drawArraysInstanced', 2, 3]]) {
          const draw = gl[key]
          gl[key] = function (...args) {
            calls++
            if (args[0] === this.TRIANGLES) tris += args[count] / 3 * (args[instances] ?? 1)
            return draw.apply(this, args)
          }
        }
      }
      count(canvas, 'setTransform')
      let last = 0
      function frame(now) {
        if (draws) {
          const current = world.width + '×' + world.height
          if (size !== current) {
            size = current
            resizes.push({ ms: Math.round(now - since), size })
          }
          if (last) intervals.push(now - last)
          last = now
          draws = 0
        }
        requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
      window.framesDrawn = () => {
        const frames = { intervals: intervals.splice(0), resizes: resizes.splice(0), calls, tris }
        since = last
        tris = calls = 0
        return frames
      }
    })
    const button = name => page.getByRole('button', { name, exact: true })
    const world = page.locator('.ride')
    await page.goto(pathToFileURL(file).href)
    await button('City map').waitFor()
    const startMs = await page.evaluate(() => performance.now())
    if (view === 'atlas' && await world.getAttribute('data-view') === 'street') {
      await button('How to play').click()
      await button('Use aerial view').click()
      await button('City map').waitFor()
    }
    if (condition === 'rain') {
      await button('How to play').click()
      await button('Kiremt rain off').click()
      await button('Back to the game').click()
      await button('City map').waitFor()
      if (await world.getAttribute('data-weather') !== 'rain') throw Error('Weather did not change')
    }
    const actual = await world.getAttribute('data-view')
    if (view !== actual) throw Error('Expected ' + view + ', got ' + actual)
    if (origin === 'merkato') {
      await button('City map').click()
      await button('Select Almaz').click()
      await button('Take minibus').click()
      await button('Talk to Almaz').waitFor()
    }
    const position = () => world.evaluate(el => [Number(el.dataset.x), Number(el.dataset.z)])
    const [x, z] = await position()
    const canvas = page.locator('.ride-world canvas')
    const renderer = await canvas.evaluate(c => {
      const gl = c.getContext('webgl2')
      const info = gl?.getExtension('WEBGL_debug_renderer_info')
      return gl ? gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) : 'Canvas2D'
    })
    const screen = await canvas.evaluate(c => [c.width, c.height])
    await page.evaluate(() => window.framesDrawn())
    await page.keyboard.down('w')
    await page.waitForTimeout(warmupMs)
    const warm = await page.evaluate(() => window.framesDrawn())
    await page.waitForTimeout(sampleMs)
    const { intervals, resizes, calls, tris } = await page.evaluate(() => window.framesDrawn())
    await page.keyboard.up('w')
    const [endX, endZ] = await position()
    const moved = Math.hypot(endX - x, endZ - z)
    if (intervals.length < 3 || !(moved > 1)) throw Error('No measurable ride, ' + moved + ' m over ' + intervals.length + ' frames')
    await page.keyboard.press('m')
    const destination = origin === 'merkato' ? 'Hana' : 'Almaz'
    await button('Select ' + destination).waitFor()
    const routeMs = await page.evaluate(async name => {
      const then = performance.now()
      document.querySelector('[aria-label="Select ' + name + '"]').click()
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return performance.now() - then
    }, destination)
    const route = await page.locator('.ride-destination').innerText()
    if (!route.includes(destination) || !route.includes('m by route')) throw Error('No route to ' + destination)
    if (errors.length) throw Error(errors.join(', '))
    const finalSize = await canvas.evaluate(c => [c.width, c.height])
    return { renderer, screen, finalSize, warmResizes: warm.resizes, resizes,
      warmFrames: warm.intervals.length, warmWorst: warm.intervals.length ? Math.max(...warm.intervals) : null,
      warmPauses: longFrames(warm.intervals), pauses: longFrames(intervals), calls: Math.round(calls / intervals.length),
      tris: Math.round(tris / intervals.length), startMs, routeMs, moved, frames: intervals.length, p50: percentile(intervals, .5),
      p95: percentile(intervals, .95), worst: Math.max(...intervals), over50: intervals.filter(n => n > 50).length, errors: 0 }
  } finally {
    await context.close()
  }
}

emit({ cores: cpus().length, load: loadavg(), trials, warmupMs, sampleMs, files, bytes: await Promise.all(files.map(async f => (await stat(f)).size)) })
for (const profile of targets) {
  const [engine, device] = profiles[profile]
  const browser = await engine.launch()
  try {
    const pairs = files.flatMap(file => weather.map(condition => ({ file, condition })))
    for (const view of views) for (let trial = 1; trial <= trials; trial++) {
      for (const { file, condition } of trial % 2 ? pairs : pairs.toReversed()) {
        const sample = { profile, browser: browser.version(), origin, view, file, trial, condition }
        try {
          emit({ ...sample, ...await ride(browser, device, file, view, condition) })
        } catch (e) {
          emit({ ...sample, errors: 1, reason: e.message.slice(0, 300) })
          process.exitCode = 1
        }
      }
    }
  } finally {
    await browser.close()
  }
}
