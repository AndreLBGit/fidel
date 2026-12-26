import { expect, test, type Page } from '@playwright/test'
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
