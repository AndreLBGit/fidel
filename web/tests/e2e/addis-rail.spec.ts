import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { openApp } from './helpers'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const at = (page: Page) => page.locator('.ride').evaluate(el => [Number(el.dataset.x), Number(el.dataset.z)])

async function capture(page: Page, name: string) {
  const dir = process.env.FIDEL_ADDIS_SHOTS
  if (!dir) return
  await mkdir(dir, { recursive: true })
  await page.screenshot({ path: join(dir, test.info().project.name + '-' + name + '.png'), scale: 'css' })
}

async function check(page: Page, selector: string) {
  const { violations } = await new AxeBuilder({ page }).include(selector)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target.join(' '))])).toEqual([])
  expect(await page.locator(selector).evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
}

async function plan(page: Page, from: string, to: string) {
  await button(page, 'Game modes').click({ timeout: 30000 })
  await button(page, /Light rail/).click()
  await page.getByLabel('Board at').selectOption(from)
  await page.getByLabel('Get off at').selectOption(to)
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openApp(page)
  await page.goto('./#/addis')
  await expect(button(page, 'Game modes')).toBeVisible({ timeout: 30000 })
})

test('ride across the two lines, cancel, exit early and return to the saved stop', async ({ page }) => {
  test.setTimeout(95000)
  const origin = await at(page)
  await plan(page, 'Menelik II Square', 'Megenagna')
  const ticket = page.getByRole('dialog')
  await expect(ticket).toContainText('Change at St. Lideta')
  await expect(page.getByLabel('Board at')).toHaveValue('Menelik II Square')
  await capture(page, 'rail-plan')
  await check(page, 'dialog[open]')
  await button(page, 'Swap stations').click()
  await expect(ticket).toContainText('Change at Stadium')
  await button(page, 'Scenic ride').click()
  const progress = page.getByRole('progressbar')
  await expect.poll(() => progress.evaluate(el => Number(el.getAttribute('value')))).toBeGreaterThan(.7)
  await button(page, 'Pause ride').click()
  await capture(page, 'rail-paused')
  const paused = await progress.getAttribute('value')
  await check(page, '.rail-riding')
  expect(await progress.getAttribute('value')).toBe(paused)
  await button(page, 'Cancel trip').click()
  expect(await at(page)).toEqual(origin)
  await plan(page, 'Menelik II Square', 'Megenagna')
  await expect(ticket).toContainText('0 / 24 stops')
  await button(page, 'Scenic ride').click()
  await button(page, 'Pause ride').click()
  await button(page, 'Exit at Atikilt Tera').click()
  await expect(button(page, /Rider journal/)).toContainText('10 XP')
  const [x, z] = await at(page)
  expect(Math.hypot(x! + 181, z! + 196)).toBeLessThan(25)
  await page.reload()
  await expect(button(page, 'Game modes')).toBeVisible({ timeout: 30000 })
  expect(await at(page)).toEqual([x, z])
  await plan(page, 'Atikilt Tera', 'Megenagna')
  await expect(ticket).toContainText('2 / 24 stops')
  await button(page, 'Go now').click()
  await expect(button(page, /Rider journal/)).toContainText('10 XP')
  const [east, north] = await at(page)
  expect(Math.hypot(east! - 377, north! + 46)).toBeLessThan(25)
  await button(page, 'Game modes').click()
  await expect(button(page, /Light rail/)).toContainText('19 / 24 stops')
})

test('pulls into a station automatically without prompts', async ({ page }) => {
  await plan(page, 'Legehar', 'Stadium')
  await button(page, 'Scenic ride').click()
  await button(page, '1×').click()
  await expect(button(page, '2×')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, 'Game modes')).toBeVisible({ timeout: 30000 })
  const [x, z] = await at(page)
  expect(Math.hypot(x! + 72, z! - 30)).toBeLessThan(25)
  await button(page, 'Game modes').click()
  await expect(button(page, /Light rail/)).toContainText('2 / 24 stops')
})

test('watch the train from the platform, cab and above the tracks', { tag: '@webgl' }, async ({ page }) => {
  test.setTimeout(120000)
  await expect(page.locator('.ride')).toHaveAttribute('data-view', 'street')
  await plan(page, 'Legehar', 'Megenagna')
  await button(page, 'Scenic ride').click()
  const progress = page.getByRole('progressbar')
  await expect.poll(() => progress.evaluate(el => Number(el.getAttribute('value'))), { timeout: 15000 }).toBeGreaterThan(1.5)
  await button(page, 'Pause ride').click()
  await capture(page, 'rail-follow')
  await button(page, 'Camera · follow').click()
  await expect(button(page, 'Camera · cab')).toBeVisible()
  await capture(page, 'rail-cab')
  await button(page, 'Camera · cab').click()
  await expect(button(page, 'Camera · above')).toBeVisible()
  await capture(page, 'rail-above')
  await button(page, 'Resume ride').click()
  await button(page, 'Skip to arrival').click()
  await expect(button(page, /Rider journal/)).toContainText('10 XP')
  await expect(page.locator('.ride')).toHaveAttribute('data-view', 'street')
  await capture(page, 'rail-end')
})
