import { expect, test, type Page } from '@playwright/test'
import { corners, meeting, offset, visitingRadius } from '../../src/app/addis/city-plan'
import { fieldStops } from '../../src/app/addis/field-guide'
import { begin } from '../../src/app/addis/journey'
import { dropOff } from '../../src/app/addis/navigation'
import { residents } from '../../src/app/addis/stories'
import { content, openApp, totalXP } from './helpers'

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

test('switching to street view stays at Nahom’s corner when the street model has a lamp there', { tag: '@webgl' }, async ({ page }) => {
  const pose = { ...offset(corners.meskel, -11.46, 19.1), heading: 1 }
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

test('an action offered at the edge of a stop counts from where the rider is standing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const stop = fieldStops[0]!
  const heading = Math.atan2(stop.building.x - stop.point.x, stop.point.z - stop.building.z)
  const back = visitingRadius + .02
  const pose = { x: stop.point.x - Math.sin(heading) * back, z: stop.point.z + Math.cos(heading) * back, heading }
  const state = { ...begin(), pose, mode: 'walk', follow: stop.id, view: 'atlas' }
  await openApp(page)
  await guestSave(page, { revision: 'edge', state })
  await page.goto('./#/addis')
  const scene = page.locator('.ride')
  await expect(scene).toHaveAttribute('data-view', 'atlas', { timeout: 18000 })
  const look = button(page, 'Look closer')
  await expect(button(page, /Guide me to/)).toBeVisible()
  await expect(look).toHaveCount(0)
  await expect(async () => {
    await page.keyboard.press('w', { delay: 20 })
    await expect(look).toBeVisible({ timeout: 150 })
  }).toPass({ timeout: 15000, intervals: [50] })
  await look.click()
  await button(page, stop.options[stop.answer]!).click()
  await expect(page.getByRole('dialog')).toContainText('+6 game XP')
})

test('a string of tiny steps is still there after a reload', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const pose = dropOff(meeting.hana)
  await openApp(page)
  await guestSave(page, { revision: 'steps', state: { ...begin(), pose, mode: 'walk', follow: 'free', view: 'atlas' } })
  await page.goto('./#/addis')
  const scene = page.locator('.ride')
  await expect(scene).toHaveAttribute('data-view', 'atlas', { timeout: 18000 })
  const walked = async () => Math.hypot(Number(await scene.getAttribute('data-x')) - pose.x, Number(await scene.getAttribute('data-z')) - pose.z)
  await expect(async () => {
    await page.keyboard.press('w', { delay: 20 })
    await page.waitForTimeout(60)
    expect(await walked()).toBeGreaterThan(.4)
  }).toPass({ timeout: 40000, intervals: [0] })
  const x = Number(await scene.getAttribute('data-x')), z = Number(await scene.getAttribute('data-z'))
  await expect.poll(async () => {
    const { state } = await guestSave(page) as { state: { pose: { x: number; z: number } } }
    return Math.hypot(state.pose.x - x, state.pose.z - z)
  }).toBeLessThan(.15)
})

test('the last reply after a minibus trip leads to the nearest stop from there', async ({ page }) => {
  const nahom = residents.find(r => r.id === 'nahom')!
  const last = nahom.tasks.at(-1)!
  const state = { ...begin(), done: nahom.tasks.slice(0, -1).map(t => t.id), pose: dropOff(meeting.hana), view: 'atlas' }
  const { phrases } = await content(page)
  await openApp(page)
  await guestSave(page, { revision: 'trip', state })
  await page.goto('./#/addis')
  await button(page, 'City map').click({ timeout: 30000 })
  await button(page, 'Select Nahom').click()
  await button(page, 'Take minibus').click()
  await button(page, 'Talk to Nahom').click()
  await page.locator('.ride-answers').getByRole('button', { name: phrases.find(p => p.id === last.answer)!.amharic }).click()
  await expect(page.getByRole('dialog')).toContainText(last.reply)
  await expect.poll(() => guestSave(page)).toMatchObject({ state: { follow: 'saba' } })
})
