import { expect, test, type Page } from '@playwright/test'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

async function ride(page: Page, street: boolean) {
  test.setTimeout(90000)
  const errors: string[] = [], rain: string[] = [], streets: string[] = []
  page.on('request', r => {
    if (/\/assets\/(street|people)-[^/]+\.js$/.test(r.url())) streets.push(r.url())
  })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error' || /shader error|GL_INVALID/.test(message.text())) errors.push(message.text().slice(0, 900))
  })
  page.on('request', r => { if (r.url().endsWith('/addis/rain.mp3')) rain.push(r.url()) })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#/addis')
  const city = page.locator('.ride[data-era=today]')
  await button(page, 'How to play').click({ timeout: 30000 })
  await expect(city).toHaveAttribute('data-weather', 'clear')
  if (!street && await city.getAttribute('data-view') === 'atlas') expect(streets).toEqual([])
  if (!street && await city.getAttribute('data-view') === 'street') {
    await button(page, 'Use aerial view').click()
    await button(page, 'How to play').click({ timeout: 30000 })
  }
  const x = await city.getAttribute('data-x'), z = await city.getAttribute('data-z')
  await button(page, 'Kiremt rain off').click()
  await expect(button(page, 'Kiremt rain on')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Back to the game').click()
  await expect(button(page, 'City map')).toBeVisible({ timeout: 20000 })
  await expect(city).toHaveAttribute('data-weather', 'rain')
  await expect(city).toHaveAttribute('data-view', street ? 'street' : 'atlas')
  expect(await city.getAttribute('data-x')).toBe(x)
  expect(await city.getAttribute('data-z')).toBe(z)
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
  const dir = process.env.FIDEL_ADDIS_SHOTS
  if (dir) {
    await mkdir(dir, { recursive: true })
    const name = test.info().project.name + (street ? '-rain.png' : '-cloud.png')
    await page.screenshot({ path: join(dir, name), scale: 'css' })
  }
  expect(rain).toEqual([])
  if (street) {
    await button(page, 'City map').click()
    await button(page, 'Take minibus').click()
    await button(page, 'Talk to Hana').click()
    if (dir) await page.screenshot({ path: join(dir, test.info().project.name + '-rain-hana.png'), scale: 'css' })
    await button(page, 'Close').click()
  }
  await page.reload()
  await button(page, 'How to play').click({ timeout: 30000 })
  await expect(button(page, 'Kiremt rain on')).toBeVisible()
  await button(page, 'Ride sounds off').click()
  await expect(button(page, 'Ride sounds on')).toBeVisible({ timeout: 15000 })
  await button(page, 'Back to the game').click()
  await expect.poll(() => rain.length).toBe(1)
  await button(page, 'How to play').click()
  await button(page, 'Kiremt rain on').click()
  await button(page, 'Back to the game').click()
  await expect(button(page, 'City map')).toBeVisible({ timeout: 20000 })
  await expect(city).toHaveAttribute('data-weather', 'clear')
  await expect(city).toHaveAttribute('data-view', street ? 'street' : 'atlas')
  expect(errors).toEqual([])
}

test('Kiremt changes the street and keeps the bike in place', { tag: '@webgl' }, ({ page }) => ride(page, true))
test('Kiremt on the aerial fallback works offline after the sound loads', async ({ page }) => {
  await ride(page, false)
  await page.context().setOffline(true)
  await button(page, 'How to play').click()
  await button(page, 'Kiremt rain off').click()
  await button(page, 'Back to the game').click()
  await expect(page.locator('.ride[data-weather=rain]')).toBeVisible()
})

test('failed rain audio leaves street sounds playing and retries only when requested', async ({ page }) => {
  let attempts = 0
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/addis/rain.mp3', route => {
    attempts++
    return attempts === 1 ? route.fulfill({ status: 503 }) : route.continue()
  })
  await page.goto('./#/addis')
  await button(page, 'How to play').click({ timeout: 30000 })
  await button(page, 'Kiremt rain off').click()
  await button(page, 'Ride sounds off').click()
  await expect(button(page, 'Ride sounds on')).toBeVisible({ timeout: 15000 })
  await button(page, 'Back to the game').click()
  await expect.poll(() => attempts).toBe(1)
  await button(page, 'How to play').click()
  await expect(page.getByText(/Rain sound unavailable/)).toBeVisible()
  await expect(button(page, 'Ride sounds on')).toHaveAttribute('aria-pressed', 'true')
  expect(attempts).toBe(1)
  await button(page, 'Retry rain sound').click()
  await expect(button(page, 'Retry rain sound')).toHaveCount(0)
  await button(page, 'Back to the game').click()
  await expect(page.locator('.ride[data-weather=rain]')).toBeVisible()
  expect(attempts).toBe(2)
  expect(errors).toEqual([])
})
