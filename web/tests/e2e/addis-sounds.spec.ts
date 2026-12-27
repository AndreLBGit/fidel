import { test, expect } from '@playwright/test'

test('ride sounds are optional and stay separate from generated pronunciation', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  const requests: string[] = []
  page.on('request', r => { if (r.url().includes('avenue.mp3')) requests.push(r.url()) })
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
  expect(requests).toHaveLength(1)
  expect(errors).toEqual([])
})
