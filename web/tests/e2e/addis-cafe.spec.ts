import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { openApp, totalXP } from './helpers'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Café gebeta' })
const home = (page: Page, name: string) => button(page, new RegExp('^' + name + ', '))
const open = async (page: Page) => {
  await button(page, 'Game modes').click({ timeout: 30000 })
  await button(page, /Café gebeta/).click()
  await expect(dialog(page)).toBeVisible()
}

async function check(page: Page, name: string) {
  const dir = process.env.FIDEL_ADDIS_SHOTS
  if (dir) {
    await mkdir(dir, { recursive: true })
    await page.screenshot({ path: join(dir, test.info().project.name + '-' + name + '.png'), scale: 'css' })
  }
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target.join(' '))])).toEqual([])
  expect(await dialog(page).evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openApp(page)
  await page.goto('./#/addis')
  await open(page)
})

test('play local gebeta on one device, switch sides, reload and resume the same board', async ({ page }) => {
  await check(page, 'league')
  await button(page, /Two players/).click()
  await button(page, 'Start match').click()
  await expect(dialog(page)).toContainText('Player 1’s turn')
  await expect(home(page, 'Top 1')).toBeDisabled()
  await check(page, 'table')
  await home(page, 'Bottom 1').focus()
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toContainText('Bottom 1 → Bottom 3')
  await check(page, 'preview')
  await button(page, 'Sow 4 stones').click()
  await expect(dialog(page)).toContainText('Player 2’s turn')
  const labels = () => dialog(page).locator('.cafe-home').evaluateAll(nodes => nodes.map(n => n.getAttribute('aria-label')))
  const before = await labels()
  await button(page, 'Pause match').click()
  await expect(button(page, /Two players/)).toContainText('Resume · Turn 2')
  await page.reload()
  await open(page)
  await button(page, /Two players/).click()
  await expect(dialog(page)).toContainText('Player 2’s turn')
  expect(await labels()).toEqual(before)
  await page.setViewportSize({ width: 320, height: 568 })
  await check(page, 'compact')
  const bounds = await home(page, 'Top 1').boundingBox()
  expect(bounds?.width).toBeGreaterThanOrEqual(44)
  expect(bounds?.height).toBeGreaterThanOrEqual(44)
  await dialog(page).getByRole('button', { name: 'How to play' }).click()
  await expect(dialog(page)).toContainText('Take 28 stones to win')
  await button(page, 'Hide rules').click()
  await button(page, 'Restart').click()
  await button(page, 'Keep playing').click()
  expect(await labels()).toEqual(before)
  await page.setViewportSize({ width: 740, height: 360 })
  await check(page, 'landscape')
  expect(await dialog(page).evaluate(el => el.scrollHeight - el.clientHeight)).toBe(0)
  await dialog(page).locator('.cafe-home:enabled').first().click()
  await button(page, /^Sow /).click()
  await expect(dialog(page)).toContainText('Player 1’s turn')
  await button(page, 'Restart').click()
  await button(page, 'Start over').click()
  await expect(dialog(page).locator('[aria-label$=", 4 stones"]')).toHaveCount(12)
})

test('win at three café tables, file the Tuesday scores and reread the ending without course XP', async ({ page }) => {
  test.setTimeout(100000)
  const xp = await totalXP(page)
  await page.goto('./#/addis')
  await open(page)
  const matches = [
    { name: 'Lily', seed: 35, moves: [1, 4, 2, 1, 3], score: 'Lily beat Almaz' },
    { name: 'Eli', seed: 8, moves: [1, 4, 4, 3, 1, 1, 3], score: 'Eli beat Lily' },
    { name: 'Almaz', seed: 5, moves: [1, 2, 1, 2, 5, 5, 3, 6, 6, 4, 3, 1, 4, 4, 1, 2, 3], score: 'Almaz beat Eli' },
  ]
  for (const match of matches) {
    await button(page, new RegExp('^' + match.name + ' ·')).click()
    if (match.name === 'Lily') await check(page, 'invite')
    await button(page, 'Start match').evaluate((button, seed) => {
      const original = Math.random
      Math.random = () => seed / 0x100000000
      try { (button as HTMLButtonElement).click() } finally { Math.random = original }
    }, match.seed)
    for (const column of match.moves) {
      await home(page, 'Bottom ' + column).click()
      await button(page, /^Sow /).click()
    }
    await expect(dialog(page)).toContainText('You win')
    if (match.name === 'Lily') {
      await check(page, 'winner')
      await page.reload()
      await open(page)
      await button(page, /^Lily ·/).click()
    }
    await button(page, match.score).click()
    await expect(dialog(page)).toContainText('+12 game XP')
    if (match.name === 'Almaz') {
      await expect(dialog(page)).toContainText('Nobody brought a board')
      await check(page, 'ending')
    }
    await button(page, 'All tables').click()
  }
  await page.reload()
  await open(page)
  await button(page, 'Nobody brought a board').click()
  await expect(dialog(page)).toContainText('Lily orders tea')
  await button(page, 'Close').click()
  await expect(page.getByRole('button', { name: /Rider journal/ })).toContainText('46 XP')
  expect(await totalXP(page)).toBe(xp)
})

test('closing mid-sow preserves the committed move and cancels the animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  await open(page)
  await button(page, /Two players/).click()
  await button(page, 'Start match').click()
  await home(page, 'Bottom 1').click()
  await button(page, /^Sow /).click()
  await expect(dialog(page)).toContainText('Sowing stones')
  await button(page, 'Close').click()
  await open(page)
  await button(page, /Two players/).click()
  await expect(dialog(page)).toContainText('Player 2’s turn')
  await expect(home(page, 'Bottom 1')).toBeDisabled()
})
