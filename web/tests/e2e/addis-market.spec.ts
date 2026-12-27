import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { orders } from '../../src/app/addis/market'
import { goods } from '../../src/app/addis/market-stock'
import { openApp, totalXP } from './helpers'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const dialog = (page: Page) => page.getByRole('dialog')
const modes = async (page: Page) => {
  await button(page, 'Game modes').click({ timeout: 30000 })
  await button(page, /Worku’s stall/).click()
}

async function capture(page: Page, name: string) {
  const dir = process.env.FIDEL_ADDIS_SHOTS
  if (!dir) return
  await mkdir(dir, { recursive: true })
  await page.screenshot({ path: join(dir, test.info().project.name + '-' + name + '.png'), scale: 'css' })
}

async function verify(page: Page) {
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target.join(' '))])).toEqual([])
  expect(await dialog(page).evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
}

test('shop for all three orders, keeping the basket across a reload without awarding course XP', async ({ page }) => {
  test.setTimeout(95000)
  await openApp(page)
  const xp = await totalXP(page)
  await page.goto('./#/addis')
  await modes(page)
  await capture(page, 'market')
  await verify(page)
  await expect(button(page, 'Order 2')).toBeDisabled()
  for (const [index, order] of orders.entries()) {
    await expect(dialog(page)).toContainText(order.title)
    for (const [slot, seller] of order.sellers.entries()) {
      await button(page, 'Skip to the stall').click()
      await expect(dialog(page)).toContainText(seller.name + '’s stall')
      if (!index && !slot) {
        await capture(page, 'market-labels')
        await verify(page)
        const speaker = button(page, 'Generated pronunciation')
        await speaker.click()
        await expect(speaker).toHaveAttribute('aria-pressed', 'true')
        await button(page, goods[seller.choices.find(c => c !== seller.need)!].am).click()
        await expect(dialog(page)).toContainText('Try another label.')
      }
      await button(page, goods[seller.need].am).click()
      await expect(dialog(page)).toContainText('Packed ' + goods[seller.need].am)
      if (!index && !slot) {
        await page.reload()
        await button(page, 'Bag · 1').click({ timeout: 30000 })
        await expect(page.getByRole('group', { name: 'Shopping list' }).getByRole('button', { name: /Mekdes/ })).toBeDisabled()
        await expect(page.getByRole('group', { name: 'Shopping list' }).getByRole('button', { name: /Mulu/ })).toHaveAttribute('aria-pressed', 'true')
      }
    }
    await button(page, 'Skip to the stall').click()
    await button(page, 'Hand over the bag').click()
    await expect(dialog(page)).toContainText(order.ending)
    await expect(dialog(page)).toContainText('+14 game XP')
    if (!index) {
      await capture(page, 'market-receipt')
      await verify(page)
    }
    if (index + 1 < orders.length) await button(page, 'Next order').click()
  }
  await button(page, 'Explore Merkato').click()
  await page.reload()
  await modes(page)
  await expect(dialog(page)).toContainText('3/3 orders')
  await expect(button(page, /Order 1/)).toBeEnabled()
  expect(await totalXP(page)).toBe(xp)
})

test('step off the minibus and follow the market aisle to the chosen seller', { tag: '@webgl' }, async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('./#/addis')
  await modes(page)
  await page.getByRole('group', { name: 'Shopping list' }).getByRole('button', { name: /Mulu/ }).click()
  await button(page, 'Minibus to Merkato').click()
  const street = page.locator('.ride[data-view=street]')
  await expect(street).toBeVisible({ timeout: 20000 })
  await expect(button(page, 'Shop with Mulu')).toBeVisible({ timeout: 30000 })
  await capture(page, 'market-walk')
  await button(page, 'Shop with Mulu').click()
  await button(page, 'ካሮት').click()
  await expect(page.getByRole('group', { name: 'Shopping list' }).getByRole('button', { name: /Mulu/ })).toBeDisabled()
  await button(page, 'Walk to Mekdes').click()
  await expect(button(page, 'Shop with Mekdes')).toBeVisible({ timeout: 25000 })
  await button(page, 'Shop with Mekdes').click()
  await expect(dialog(page)).toContainText('1/3 packed')
})
