import { expect, test } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

test('the single file runs offline, remembers the rider and handles storage restrictions', async ({ page, context }, info) => {
  test.setTimeout(90000)
  const file = info.outputPath('Echoes-of-Addis.html')
  execFileSync(process.execPath, ['scripts/addis-offline.mjs', file])
  await context.setOffline(true)
  const network: string[] = []
  const errors: string[] = []
  page.on('request', request => { if (/^https?:/.test(request.url())) network.push(request.url()) })
  page.on('pageerror', error => errors.push(error.message))
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
  await page.goto(pathToFileURL(file).href)
  await button('How to play').click({ timeout: 25000 })
  await button('Ride sounds off').click()
  await expect(button('Ride sounds on')).toHaveAttribute('aria-pressed', 'true', { timeout: 12000 })
  await button('Back to the game').click()
  await button('City map').click()
  await button('Take minibus').click()
  await button('Talk to Hana').click()
  await page.getByRole('dialog').locator('img').evaluate(img => (img as HTMLImageElement).decode())
  const clip = button('Generated pronunciation').nth(1)
  await clip.click()
  await expect(clip).toHaveAttribute('aria-pressed', 'true')
  await expect(clip).toHaveAttribute('aria-pressed', 'false', { timeout: 12000 })
  await expect(page.getByText('Audio unavailable')).toHaveCount(0)
  await button(/ጤና ይስጥልኝ/).click()
  await expect(page.getByText('+2 Fidel XP')).toBeVisible()
  await button('Close').click()
  await page.reload()
  await expect(button(/Rider journal/)).toHaveAccessibleName(/22 XP/, { timeout: 22000 })
  await expect(button('Talk to Hana')).toBeVisible()
  await page.getByRole('link', { name: 'Exit to Fidel' }).click()
  await expect(page.getByText('Fidel XP earned here · 2')).toBeVisible()
  await page.getByRole('link', { name: /Resume your ride/ }).click()
  await expect(button('City map')).toBeVisible()
  await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', {
    get() { throw new DOMException('Storage unavailable', 'SecurityError') },
  }))
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('temporary', { timeout: 22000 })
  await expect(button('City map')).toBeVisible()
  expect(network).toEqual([])
  expect(errors).toEqual([])
})
