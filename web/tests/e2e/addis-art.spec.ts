import { expect, test } from '@playwright/test'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

test('a rider can open the map and recognize the street and a returning speaker', async ({ page }, info) => {
  test.setTimeout(90000)
  const target = process.env.FIDEL_ADDIS_SHOTS
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => {
    if (msg.type() === 'error') console.log('Page error:', msg.text().slice(0, 280))
  })
  async function capture(name: string) {
    if (!target) return
    await mkdir(target, { recursive: true })
    await page.screenshot({ path: join(target, info.project.name + '-' + name + '.png'), scale: 'css' })
  }

  await page.goto('./#/')
  const invite = page.getByRole('link', { name: /Explore Addis/ })
  await expect(invite).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await capture('today')
  await invite.click()
  await expect(page.getByRole('button', { name: 'City map' })).toBeVisible({ timeout: 30000 })
  const city = page.locator('[data-era=today]')
  const active = await city.getAttribute('data-view')
  console.log('Active renderer', active)
  await expect(city.locator('canvas').first()).toBeVisible()
  await page.waitForTimeout(400)
  await capture('street')
  await page.getByRole('button', { name: 'City map' }).click()
  await capture('map')
  await page.getByRole('button', { name: 'Take minibus' }).click()
  await expect(page.getByRole('button', { name: 'Talk to Hana', exact: true })).toBeVisible()
  await capture('arrival')
  await page.getByRole('button', { name: 'Talk to Hana', exact: true }).click()
  const face = page.getByRole('dialog').locator('img')
  await expect(face).toBeVisible()
  await face.evaluate(el => (el as HTMLImageElement).decode())
  await capture('greeting')
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('button', { name: /Rider journal/ }).click()
  await capture('gear')
  await page.getByRole('button', { name: 'People' }).click()
  await capture('people')
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('button', { name: 'How to play' }).click()
  await expect(page.getByRole('dialog', { name: 'How to play' })).toBeVisible()
  const aerial = page.getByRole('button', { name: 'Use aerial view' })
  if (await aerial.isVisible()) {
    await aerial.click()
    await expect(city).toHaveAttribute('data-view', 'atlas')
    await expect(page.getByRole('button', { name: 'City map' })).toBeVisible()
    await capture('aerial')
  }
  expect(errors).toEqual([])
})

test('each destination on the map can be selected without hitting another pin', async ({ page }) => {
  await page.goto('./#/addis')
  await page.getByRole('button', { name: 'City map' }).click({ timeout: 30000 })
  const map = page.getByRole('dialog', { name: 'Map' })
  const pins = map.getByRole('button', { name: /^Select / })
  await expect(pins).toHaveCount(11)
  for (const pin of await pins.all()) {
    await pin.click()
    await expect(pin).toHaveAttribute('aria-pressed', 'true')
    await expect(map.getByRole('heading', { level: 3 })).toHaveText((await pin.getAttribute('aria-label'))!.slice(7))
  }
})
