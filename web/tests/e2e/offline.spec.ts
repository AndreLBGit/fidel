import { expect, test } from '@playwright/test'

// Service workers are only exercised in Chromium here; WebKit's Playwright build
// does not run them reliably under automation.
test.use({ serviceWorkers: 'allow' })

test('the app works offline after the first visit, including audio already heard', { tag: '@smoke' }, async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'service worker test runs in Chromium')
  await page.goto('./#/reference/fidel')
  await page.evaluate(() => navigator.serviceWorker.ready)
  // Reload so the page is controlled by the service worker, then hear one clip.
  await page.reload()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const clip = page.waitForResponse((r) => r.url().includes('/audio/fidel/'))
  await page.getByRole('gridcell', { name: /^ሀ ha$/ }).click()
  await clip

  await context.setOffline(true)
  await page.goto('./#/learn')
  await page.reload()
  await expect(page.locator('a.list-item[href^="#/lesson/"]')).toHaveCount(8)
  await page.goto('./#/reference/fidel')
  await expect(page.getByRole('gridcell')).toHaveCount(238)
  const played = await page.evaluate(async () => {
    const response = await fetch(`./audio/fidel/azure/am-ET-AmehaNeural/fidel-00-1-ha.mp3`)
    return response.ok
  })
  expect(played).toBe(true)
  await page.goto('./#/scenes')
  const stills = page.locator('.scene-card img')
  await expect(stills).toHaveCount(20)
  await stills.evaluateAll((all) => Promise.all((all as HTMLImageElement[]).map((img) => { img.loading = 'eager'; return img.decode() })))
  await page.goto('./#/scene/missing-key')
  await page.reload()
  await expect(page.locator('.scene-stage svg')).toBeVisible()
  await page.goto('./app/')
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('installed app starts at the site root and retains its existing identity', async ({ request, baseURL }) => {
  const manifest = await (await request.get('./manifest.webmanifest')).json()
  expect(manifest.start_url).toBe(new URL('./', baseURL).pathname)
  expect(manifest.id).toBe(new URL('./app/', baseURL).pathname)
})

test('save only the game clips, reload offline and play a new reply', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'service worker test runs in Chromium')
  test.setTimeout(90000)
  await page.goto('./#/addis')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.getByRole('button', { name: 'How to play' }).click({ timeout: 30000 })
  const download = page.getByRole('button', { name: /Save \d+ game clips/ })
  const count = Number((await download.innerText()).match(/\d+/)?.[0])
  expect(count).toBeGreaterThan(50)
  await download.click()
  await expect(page.getByText('Game pronunciation saved for offline play.')).toBeVisible({ timeout: 25000 })
  expect(await page.evaluate(async () => (await (await caches.open('fidel-audio')).keys()).length)).toBe(count)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'City map' }).click({ timeout: 22000 })
  await page.getByRole('button', { name: 'Take minibus' }).click()
  await page.getByRole('button', { name: 'Talk to Hana', exact: true }).click()
  const clip = page.getByRole('button', { name: 'Generated pronunciation' }).nth(1)
  const heard = page.waitForResponse(r => r.url().endsWith('phrase-001-hello.mp3'))
  await clip.click()
  const response = await heard
  expect(response.fromServiceWorker()).toBe(true)
  expect(response.ok()).toBe(true)
  await expect(clip).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByText('Audio unavailable')).toHaveCount(0)
  await page.getByRole('button', { name: /ጤና ይስጥልኝ/ }).click()
  await expect(page.getByRole('dialog')).toContainText('+2 Fidel XP')
})
