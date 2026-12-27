import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { circuits, paceNames } from '../../src/app/addis/open-streets'
import { openApp, totalXP } from './helpers'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const panel = (page: Page) => page.getByRole('dialog')
async function open(page: Page) {
  await button(page, 'Game modes').click({ timeout: 30000 })
  await button(page, /Open Streets/).click()
  await expect(panel(page)).toHaveAccessibleName('Open Streets')
}

async function inspect(page: Page, name: string, root = 'dialog[open]') {
  const dir = process.env.FIDEL_ADDIS_SHOTS
  if (dir) {
    await mkdir(dir, { recursive: true })
    await page.screenshot({ path: join(dir, test.info().project.name + '-' + name + '.png'), scale: 'css' })
  }
  const { violations } = await new AxeBuilder({ page }).include(root)
    .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target.join(' '))])).toEqual([])
  expect(await page.locator(root).evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
}

test('practice the calls and finish three club runs in any order without moving the rider', async ({ page }) => {
  test.setTimeout(85000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openApp(page)
  const before = await totalXP(page)
  await page.goto('./#/addis')
  await open(page)
  const start = await page.locator('.ride').getAttribute('data-x')
  await inspect(page, 'club')
  await page.locator('.club-practice summary').click()
  const heard = page.waitForResponse(r => r.url().includes('vocab-984-running-jogging'))
  await button(page, /ሩጫ Running/).click()
  expect((await heard).ok()).toBeTruthy()
  await page.locator('.club-practice summary').click()
  await button(page, 'See course on map').click()
  await expect(panel(page).getByRole('img', { name: /north up/ })).toBeVisible()
  await button(page, 'Hide course').click()
  await button(page, 'English hints on').click()
  await button(page, 'Generated pronunciation on').click()
  const picks = [2, 0, 1, 0]
  for (const [i, index] of picks.entries()) {
    const route = circuits[index]!
    await panel(page).getByRole('group', { name: 'Club runs' }).getByRole('button').nth(index).click()
    await button(page, 'Join the run').click()
    for (const [n, pace] of route.calls.entries()) {
      await expect(page.locator('.club-cue')).toContainText('Call ' + (n + 1) + ' /')
      if (!i && n === 3) await inspect(page, 'open-bole', '.club-course')
      if (n % 2) await page.keyboard.press(String(pace + 1))
      else await button(page, paceNames[pace]).click()
    }
    await expect(panel(page)).toContainText('Together at the finish')
    if (i < 3) await expect(panel(page)).toContainText('+16 game XP')
    else await expect(panel(page)).not.toContainText('game XP')
    if (i === 2) {
      await inspect(page, 'clear')
      await button(page, 'Join the club for breakfast').click()
      await expect(panel(page)).toContainText('Three resignations')
      await inspect(page, 'breakfast')
    }
    await button(page, 'All runs').click()
    if (i === 0) {
      await page.reload()
      await open(page)
      await expect(panel(page)).toContainText('1 / 3')
    }
  }
  await button(page, 'Close').click()
  await expect(page.locator('.ride')).toHaveAttribute('data-x', start!)
  await expect(button(page, /Rider journal/)).toContainText('58 XP')
  expect(await totalXP(page)).toBe(before)
})

test('the live group holds for the first call, pauses, starts over and leaves the course', { tag: '@webgl' }, async ({ page }) => {
  test.setTimeout(70000)
  const errors: string[] = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('console', item => { if (item.type() === 'error') errors.push(item.text()) })
  await page.goto('./#/addis')
  await open(page)
  await button(page, 'Live').click()
  await button(page, 'Join the run').click()
  await expect(page.locator('.club-cue')).toContainText('Tap a pace to start')
  await inspect(page, 'line', '.club-course')
  await button(page, 'Walk').click()
  await expect(page.locator('.club-cue')).toContainText('Together')
  await expect(page.locator('.club-cue')).toContainText('Call 2', { timeout: 16500 })
  await page.keyboard.press('2')
  await inspect(page, 'jog', '.club-course')
  await page.keyboard.press('Escape')
  await expect(panel(page)).toContainText('1 call matched')
  await page.setViewportSize({ width: 720, height: 360 })
  await button(page, 'Keep running').click()
  await inspect(page, 'landscape', '.club-course')
  await button(page, 'Pause run').click()
  await button(page, 'Start over').click()
  await expect(page.locator('.club-cue')).toContainText('Tap a pace to start')
  await button(page, 'Pause run').click()
  await button(page, 'Leave the run').click()
  await button(page, 'Close').click()
  await expect(page.locator('.ride')).toHaveAttribute('data-view', 'street')
  await expect(button(page, /Guide me to Hana/)).toBeVisible()
  expect(errors).toEqual([])
})
