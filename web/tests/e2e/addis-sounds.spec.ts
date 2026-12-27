import { test, expect } from '@playwright/test'
import { totalXP } from './helpers'

test('retry a missing spoken reply without repeating the reward', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.route('**/phrase-001-hello.mp3', route => route.fulfill({ status: 503 }), { times: 1 })
  await page.goto('./#/addis')
  await button('City map').click({ timeout: 25000 })
  await button('Take minibus').click()
  await button('Talk to Hana').click()
  await page.getByRole('button', { name: /ጤና ይስጥልኝ/ }).click()
  const speaker = button('Generated pronunciation')
  await expect(speaker).toContainText('Audio unavailable')
  await expect(page.getByRole('dialog')).toContainText('+2 Fidel XP')
  await speaker.click()
  await expect(speaker).toHaveAttribute('aria-pressed', 'true')
  await expect(speaker).toHaveAttribute('aria-pressed', 'false', { timeout: 12000 })
  await expect(speaker).not.toContainText('Audio unavailable')
  await button('Keep talking').click()
  await expect(page.getByRole('dialog')).toContainText('Tell Hana')
  expect(await totalXP(page)).toBe(2)
})

test('ride sounds are optional and stay separate from generated pronunciation', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  const requests: string[] = []
  page.on('request', r => { if (/\/addis\/\w+\.mp3$/.test(r.url())) requests.push(r.url().split('/').at(-1)!) })
  await page.goto('./#/addis')
  await button('How to play').click({ timeout: 25000 })
  expect(requests).toHaveLength(0)
  await button('Ride sounds off').click()
  await expect(button('Ride sounds on')).toHaveAttribute('aria-pressed', 'true', { timeout: 12000 })
  await button('Back to the game').click()
  await button('City map').click()
  await button('Take minibus').click()
  await button('Talk to Hana').click()
  const speech = button('Generated pronunciation').first()
  await speech.click()
  await expect(speech).toHaveAttribute('aria-pressed', 'true')
  await expect(speech).toHaveAttribute('aria-pressed', 'false', { timeout: 12000 })
  await button('Close').click()
  await button('How to play').click()
  await button('Ride sounds on').click()
  await expect(button('Ride sounds off')).toHaveAttribute('aria-pressed', 'false')
  expect(requests.sort()).toEqual(['avenue.mp3', 'market.mp3', 'park.mp3', 'rail.mp3'])
  expect(errors).toEqual([])
})

test('only the train is heard aboard and the street returns on cancellation', async ({ page }) => {
  test.setTimeout(60000)
  await page.addInitScript(() => {
    const levels: { source: AudioBufferSourceNode; value: GainNode }[] = []
    const create = AudioContext.prototype.createBufferSource
    AudioContext.prototype.createBufferSource = function () {
      const node = create.call(this)
      const connect = node.connect.bind(node)
      node.connect = ((to: AudioNode) => {
        if (to instanceof GainNode) levels.push({ source: node, value: to })
        return connect(to)
      }) as typeof node.connect
      return node
    }
    Object.defineProperty(window, 'rideAudio', {
      get: () => levels.filter(l => l.value.gain.value > .025 && l.source.buffer).map(l =>
        Math.round(l.source.loopEnd ? l.source.loopEnd - l.source.loopStart : l.source.buffer!.duration)).sort(),
    })
  })
  const audible = () => page.evaluate(() => Reflect.get(window, 'rideAudio') as number[])
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
  await page.goto('./#/addis')
  await button('How to play').click({ timeout: 25000 })
  await button('Ride sounds off').click()
  await expect(button('Ride sounds on')).toHaveAttribute('aria-pressed', 'true', { timeout: 12000 })
  await button('Back to the game').click()
  await expect.poll(audible).toContain(22)
  await button('Game modes').click()
  await button(/Light rail/).click()
  await page.getByLabel('Board at').selectOption('Menelik II Square')
  await page.getByLabel('Get off at').selectOption('Megenagna')
  await expect.poll(audible).toEqual([])
  await button('Scenic ride').click()
  await expect.poll(audible).toEqual([14])
  await button('Pause ride').click()
  await expect.poll(audible).toEqual([])
  await button('Resume ride').click()
  await expect.poll(audible).toEqual([14])
  await button('Pause ride').click()
  await button('Cancel trip').click()
  await expect.poll(audible).toContain(22)
  expect(await audible()).not.toContain(14)
})
