import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { fieldStops } from '../../src/app/addis/field-guide'
import { openApp, totalXP } from './helpers'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const dialog = (page: Page) => page.getByRole('dialog')

async function capture(page: Page, name: string) {
  const dir = process.env.FIDEL_ADDIS_SHOTS
  if (!dir) return
  await mkdir(dir, { recursive: true })
  await page.screenshot({ path: join(dir, test.info().project.name + '-' + name + '.png'), scale: 'css' })
}

async function check(page: Page) {
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target.join(' '))])).toEqual([])
  expect(await dialog(page).evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openApp(page)
  await page.goto('./#/addis')
  await button(page, 'Game modes').click({ timeout: 30000 })
  await button(page, /City walks/).click()
})

test('a walk can be taken in any order, saved and revisited without extra XP', async ({ page }) => {
  test.setTimeout(130000)
  await capture(page, 'walks')
  await check(page)
  await button(page, 'People & radio').click()
  await expect(button(page, 'Select Hana')).toBeVisible()
  await button(page, 'City walks').click()
  const pins = dialog(page).getByRole('button', { name: /^Select / })
  await expect(pins).toHaveCount(16)
  for (const pin of await pins.all()) {
    await pin.click()
    await expect(pin).toHaveAttribute('aria-pressed', 'true')
    await expect(dialog(page).getByRole('heading', { level: 3 })).toHaveText((await pin.getAttribute('aria-label'))!.slice(7))
  }
  await button(page, /Bole to the Union/).click()
  for (const i of [0, 2, 1, 3]) {
    const entry = fieldStops[i]!
    await button(page, 'Select ' + entry.name).click()
    await button(page, 'Take minibus').click()
    await button(page, 'Look closer').click()
    await expect(dialog(page)).toHaveAccessibleName('Field note')
    await expect(dialog(page)).toContainText(entry.am)
    if (!i) {
      await capture(page, 'note')
      await check(page)
      await button(page, entry.options[(entry.answer + 1) % 3]!).click()
      await expect(dialog(page)).toContainText('try again')
    }
    await button(page, entry.options[entry.answer]!).click()
    await expect(dialog(page)).toContainText(i === 3 ? '+18 game XP' : '+6 game XP')
    if (i === 3) {
      await expect(dialog(page)).toContainText('Trail complete')
      await capture(page, 'walk-complete')
      await check(page)
    } else await button(page, 'City walks').click()
  }
  await button(page, 'Close').click()
  await expect(button(page, /Rider journal/)).toContainText('46 XP')
  await page.reload()
  await button(page, 'Read field note').click({ timeout: 30000 })
  await expect(dialog(page)).toContainText('4 / 16 places')
  await expect(dialog(page)).not.toContainText('game XP')
  await button(page, 'City walks').click()
  await expect(dialog(page)).toContainText('Yekatit 12')
  await button(page, 'Close').click()
  await expect(button(page, /Rider journal/)).toContainText('46 XP')
  expect(await totalXP(page)).toBe(0)
})

test('street notes capture the local view at every landmark', { tag: '@webgl' }, async ({ page }) => {
  test.setTimeout(150000)
  await expect(page.locator('.ride')).toHaveAttribute('data-view', 'street')
  for (const entry of fieldStops) {
    await button(page, 'Select ' + entry.name).click()
    await button(page, 'Take minibus').click()
    await button(page, 'Look closer').click()
    const image = dialog(page).locator('.ride-stamp canvas')
    await expect(image).toBeVisible()
    expect(await image.evaluate((el: HTMLCanvasElement) => {
      const { data } = el.getContext('2d')!.getImageData(0, 0, el.width, el.height)
      const palette = new Set<number>()
      for (let i = 0; i < data.length; i += 292) palette.add(data[i]! * 256 + data[i + 1]!)
      return palette.size
    })).toBeGreaterThan(24)
    const small = await image.evaluate(el => el.clientWidth)
    await button(page, 'Enlarge ' + entry.name).click()
    await expect(button(page, 'Shrink ' + entry.name)).toHaveAttribute('aria-expanded', 'true')
    await expect.poll(() => image.evaluate(el => el.clientWidth)).toBeGreaterThan(small * 1.4)
    await capture(page, 'walk-' + entry.key)
    await button(page, 'Shrink ' + entry.name).click()
    await button(page, 'Close').click()
    await button(page, 'City map').click()
  }
})
