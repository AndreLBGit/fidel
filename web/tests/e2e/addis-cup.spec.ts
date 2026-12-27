import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { openApp, totalXP } from './helpers'

const dialog = (page: Page) => page.getByRole('dialog', { name: 'Sunday shootout' })
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })

async function open(page: Page) {
  await button(page, 'Game modes').click({ timeout: 30000 })
  await button(page, /Sunday shootout/).click()
  await expect(dialog(page)).toBeVisible()
}

async function check(page: Page, name: string) {
  const dir = process.env.FIDEL_ADDIS_SHOTS
  if (dir) {
    await mkdir(dir, { recursive: true })
    await page.screenshot({ path: join(dir, test.info().project.name + '-' + name + '.png'), scale: 'css' })
  }
  expect(await dialog(page).evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target.join(' '))])).toEqual([])
}

async function start(page: Page, team: string, seed: number) {
  await button(page, new RegExp('^' + team + ' ·')).click()
  await button(page, 'Kick off').evaluate((button, seed) => {
    const original = Math.random
    Math.random = () => seed / 0x100000000
    try { (button as HTMLButtonElement).click() } finally { Math.random = original }
  }, seed)
}

test('shoot, guard, win the three team prizes and return after a pause', async ({ page }) => {
  test.setTimeout(95000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openApp(page)
  const xp = await totalXP(page)
  await page.goto('./#/addis')
  await open(page)
  await check(page, 'teams')
  for (const [team, seed, targets] of [
    ['Lost Luggage', 2, [0, 4, 0, 1]],
    ['Platform Two', 3, [0, 1, 2, 4]],
    ['Spice Row', 5, [2, 4, 0, 1]],
  ] as const) {
    await start(page, team, seed)
    for (const [i, target] of targets.entries()) {
      if (i) await button(page, i % 2 ? 'Go in goal' : 'Next kick').click()
      if (team === 'Lost Luggage' && i === 1) {
        await button(page, 'Pause match').click()
        await page.reload()
        await open(page)
        await button(page, /Lost Luggage ·/).click()
        await expect(dialog(page)).toContainText('Guard the goal')
        await check(page, 'defend')
      }
      if (i % 2) await dialog(page).locator('.cup-targets button').nth(target).click()
      else await page.keyboard.press(String(target + 1))
      if (!i && team === 'Lost Luggage') await check(page, 'aim')
      await button(page, i % 2 ? /^Dive ·/ : /^Shoot ·/).click()
      if (team === 'Lost Luggage' && i === 0) await check(page, 'goal')
      await expect(button(page, 'Replay shot')).toHaveCount(0)
    }
    await expect(dialog(page)).toContainText('Last Stop win')
    await expect(dialog(page)).toContainText('+14 game XP')
    if (team === 'Spice Row') {
      await check(page, 'victory')
      await button(page, 'See Hiwot’s score').click()
      await expect(dialog(page)).toContainText('And Mimi takes it')
      await check(page, 'finale')
    }
    await button(page, 'All teams').click()
  }
  await page.reload()
  await open(page)
  await expect(dialog(page)).toContainText('3 / 3 teams beaten')
  await button(page, 'Close').click()
  await expect(button(page, /Rider journal/)).toContainText('52 XP')
  expect(await totalXP(page)).toBe(xp)
})

test('small touch zones, keyboard aim, shot replays, restart and the city pitch', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await openApp(page)
  await page.goto('./#/addis')
  await open(page)
  await start(page, 'Lost Luggage', 2)
  await page.setViewportSize({ width: 320, height: 568 })
  const spots = dialog(page).locator('.cup-targets button')
  await expect(spots).toHaveCount(6)
  for (const spot of await spots.all()) {
    const bounds = await spot.boundingBox()
    expect(bounds!.width).toBeGreaterThanOrEqual(44)
    expect(bounds!.height).toBeGreaterThanOrEqual(44)
  }
  await button(page, '6 · Low right').click()
  await page.keyboard.press('ArrowUp')
  await expect(button(page, '3 · High right')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Drive').click()
  await check(page, 'small')
  await page.setViewportSize({ width: 740, height: 360 })
  await check(page, 'landscape')
  await button(page, /Shoot ·/).click()
  await expect(button(page, 'Replay shot')).toBeVisible()
  const board = page.locator('.cup-board')
  const score = await board.innerText()
  await button(page, 'Replay shot').click()
  await button(page, 'Skip animation').click()
  await expect(board).toHaveText(score.replace(/\s+/g, ' '), { useInnerText: true })
  await button(page, 'Go in goal').click()
  await button(page, 'Restart').click()
  await button(page, 'Restart match').click()
  await expect(dialog(page)).toContainText('Take the kick')
  await button(page, 'Pause match').click()
  await button(page, 'Find the pitch').click()
  await expect(page.getByRole('dialog')).toContainText('Youth sports grounds')
  await button(page, 'Take minibus').click()
  await button(page, 'Look closer').click()
  await button(page, 'Play the Sunday shootout').click()
  await expect(dialog(page)).toContainText('Resume')
})
