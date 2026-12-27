import { expect, test, type Page } from '@playwright/test'
import { begin } from '../../src/app/addis/journey'
import { openApp, totalXP } from './helpers'

async function guestSave(page: Page, insert?: unknown) {
  return page.evaluate(record => new Promise((resolve, reject) => {
    const request = indexedDB.open('fidel')
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('kv', record ? 'readwrite' : 'readonly')
      const store = tx.objectStore('kv')
      const slot = ['addis', 'guest']
      if (record) store.put(record, slot)
      const result = store.get(slot)
      tx.oncomplete = () => { resolve(result.result); db.close() }
      tx.onabort = () => { reject(tx.error); db.close() }
    }
    request.onerror = () => reject(request.error)
  }), insert)
}

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })

test('switching to street view stays at Nahom’s counter when the street model has a wall there', { tag: '@webgl' }, async ({ page }) => {
  const pose = { x: -11.7, z: 19.5, heading: 1 }
  const state = { ...begin(), pose, follow: 'nahom', view: 'atlas' }
  await openApp(page)
  await guestSave(page, { revision: 'transfer', state })
  await page.goto('./#/addis')
  const scene = page.locator('.ride')
  const talk = button(page, 'Talk to Nahom')
  await expect(scene).toHaveAttribute('data-view', 'atlas', { timeout: 18000 })
  await expect(talk).toBeVisible()
  await button(page, 'How to play').click()
  await button(page, 'Try street view').click()
  await expect(scene).toHaveAttribute('data-view', 'street', { timeout: 18000 })
  await expect(talk).toBeVisible()
  const x = await scene.getAttribute('data-x')
  const z = await scene.getAttribute('data-z')
  expect(Math.hypot(Number(x) - pose.x, Number(z) - pose.z)).toBeLessThan(2.1)
  await page.reload()
  await expect(scene).toHaveAttribute('data-view', 'street', { timeout: 18000 })
  await expect(scene).toHaveAttribute('data-x', x!)
  await expect(scene).toHaveAttribute('data-z', z!)
  await expect(talk).toBeVisible()
})

test('a reload immediately after a reply keeps the answer and the course reward together', async ({ page }) => {
  await page.goto('./#/addis')
  await button(page, 'City map').click({ timeout: 25000 })
  await button(page, 'Take minibus').click()
  await button(page, 'Talk to Hana').click()
  await button(page, /ጤና ይስጥልኝ/).click()
  for (let i = 0; i < 2; i++) {
    await page.reload()
    await expect(button(page, /Rider journal/)).toHaveAccessibleName(/22 XP/, { timeout: 18000 })
  }
  await button(page, 'Talk to Hana').click()
  await expect(page.getByRole('dialog')).toContainText('Tell Hana')
  expect(await totalXP(page)).toBe(2)
})

test('a newer save remains untouched while a guest plays a temporary session', async ({ page }) => {
  await openApp(page)
  const future = { revision: 'unexpected', state: { v: 2, xp: 17 } }
  await guestSave(page, future)
  await page.goto('./#/addis')
  await expect(page.getByRole('alert')).toContainText('previous save is untouched', { timeout: 20000 })
  await button(page, 'City map').click()
  await button(page, 'Take minibus').click()
  await button(page, 'Talk to Hana').click()
  await button(page, /ጤና ይስጥልኝ/).click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('temporary')
  await expect(page.getByRole('dialog')).not.toContainText('+2 Fidel XP')
  await button(page, 'Close').click()
  expect(await totalXP(page)).toBe(0)
  expect(await guestSave(page)).toEqual(future)
})

test('two guest tabs cannot duplicate the same first reward', async ({ page, context }) => {
  test.setTimeout(90000)
  await page.goto('./#/addis')
  await button(page, 'City map').click({ timeout: 30000 })
  await button(page, 'Take minibus').click()
  await button(page, 'Talk to Hana').click()
  const other = await context.newPage()
  await other.goto('./#/addis')
  await button(other, 'Talk to Hana').click({ timeout: 30000 })
  await button(page, /ጤና ይስጥልኝ/).click()
  await expect(page.getByRole('dialog')).toContainText('That works!')
  await expect.poll(() => guestSave(page)).toMatchObject({ state: { done: ['hello'] } })
  await button(other, /ጤና ይስጥልኝ/).click()
  await expect(other.getByRole('dialog').getByRole('alert')).toContainText('Another tab')
  await expect(other.getByRole('dialog')).not.toContainText('+2 Fidel XP')
  await button(other, 'Reload').click()
  await expect(button(other, /Rider journal/)).toHaveAccessibleName(/22 XP/, { timeout: 22000 })
  await button(other, 'Talk to Hana').click()
  await expect(other.getByRole('dialog')).toContainText('Tell Hana')
  await other.close()
  expect(await totalXP(page)).toBe(2)
})

test('showing English on one reply leaves the street caption preference alone', async ({ page }) => {
  await page.goto('./#/addis')
  const how = button(page, 'How to play')
  await how.click({ timeout: 25000 })
  await button(page, 'Street translations on').click()
  await expect(button(page, 'Street translations off')).toHaveAttribute('aria-pressed', 'false')
  await button(page, 'Close').click()
  await button(page, 'City map').click()
  await button(page, 'Take minibus').click()
  await button(page, 'Talk to Hana').click()
  await button(page, 'Hide English').click()
  await button(page, 'Show English').click()
  await button(page, /ጤና ይስጥልኝ/).click()
  await button(page, 'Keep talking').click()
  await expect(button(page, 'Show English')).toBeVisible()
  await button(page, 'Close').click()
  await expect.poll(() => guestSave(page)).toMatchObject({ state: { hints: false, done: ['hello'] } })
  await page.reload()
  await how.click({ timeout: 20000 })
  await expect(button(page, 'Street translations off')).toHaveAttribute('aria-pressed', 'false')
  await button(page, 'Street translations off').click()
  await expect.poll(() => guestSave(page)).toMatchObject({ state: { hints: true } })
})

test('keeps the chosen view and reduced motion after a reload and return from Fidel', { tag: '@webgl' }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#/addis')
  const how = button(page, 'How to play')
  const scene = page.locator('.ride')
  await how.click({ timeout: 25000 })
  await button(page, 'Reduced motion off').click()
  await how.click({ timeout: 16000 })
  await button(page, 'Use aerial view').click()
  await expect(scene).toHaveAttribute('data-view', 'atlas')
  await expect.poll(() => guestSave(page)).toMatchObject({ state: { view: 'atlas', reducedMotion: true } })
  await page.reload()
  await expect(scene).toHaveAttribute('data-view', 'atlas', { timeout: 18000 })
  await page.getByRole('link', { name: 'Exit to Fidel' }).click()
  await page.getByRole('link', { name: /Explore Addis/ }).click()
  await expect(scene).toHaveAttribute('data-view', 'atlas', { timeout: 18000 })
  await how.click()
  await expect(button(page, 'Reduced motion on')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Try street view').click()
  await expect(scene).toHaveAttribute('data-view', 'street', { timeout: 18000 })
  await expect.poll(() => guestSave(page)).toMatchObject({ state: { view: 'street', reducedMotion: true } })
})
