import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { openApp, totalXP } from './helpers'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const desk = (page: Page) => page.getByRole('dialog', { name: 'Borrowed parts' })

async function capture(page: Page, title: string) {
  const dir = process.env.FIDEL_ADDIS_SHOTS
  if (!dir) return
  await mkdir(dir, { recursive: true })
  await page.screenshot({ path: join(dir, test.info().project.name + '-' + title + '.png'), scale: 'css' })
}

async function inspect(page: Page) {
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target.join(' '))])).toEqual([])
  expect(await desk(page).evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openApp(page)
})

async function start(page: Page) {
  await page.goto('./#/addis')
  await button(page, 'Game modes').click({ timeout: 30000 })
  await expect(button(page, /Borrowed parts/)).toBeVisible()
  await capture(page, 'modes')
  await button(page, /Borrowed parts/).click()
  await expect(desk(page)).toBeVisible()
}

async function visit(page: Page, name: string) {
  await desk(page).getByRole('button', { name: new RegExp(name) }).first().click()
  await button(page, 'Take minibus').click()
  await button(page, 'Record in ' + name).click()
}

test('report in four districts, follow the repair trail and replay a saved broadcast', async ({ page }) => {
  test.setTimeout(95000)
  const xp = await totalXP(page)
  await start(page)
  await inspect(page)
  await capture(page, 'assignments')
  await visit(page, 'Megenagna')
  await expect(desk(page)).toContainText('Mahlet')
  await expect(desk(page)).toContainText(/finish Chase the tram/i)
  await inspect(page)
  await button(page, 'Air the bell').click()
  await expect(desk(page)).toContainText('Ding!')
  await button(page, 'Choose the next report').click()
  await visit(page, 'Gullele')
  await expect(desk(page)).toContainText('It sounds happier there')
  await button(page, 'Leave it on the kettle').click()
  await expect(desk(page)).toContainText('2 / 4 filed')
  await page.reload()
  await button(page, /Desk · 2/).click({ timeout: 30000 })
  await visit(page, 'Lideta')
  await expect(desk(page)).toContainText('door handle is in Gullele')
  await button(page, 'Cut it for him').click()
  await button(page, 'Choose the next report').click()
  await visit(page, 'Gotera')
  await expect(desk(page)).toContainText('repairman’s glasses')
  await button(page, 'Say “personal items”').click()
  await button(page, 'Find the studio').click()
  await button(page, 'Take minibus').click()
  await button(page, 'Mix the broadcast').click()
  await inspect(page)
  await capture(page, 'repair-puzzle')
  for (const part of [/Door handle/, /Bicycle bell/, /Cup holder/, /Crochet hook/]) await button(page, part).click()
  await button(page, 'Go on').click()
  await expect(desk(page)).toContainText('Tsion')
  await expect(button(page, 'Send every part home')).toHaveCount(0)
  await button(page, 'Leave everything where it is').click()
  await expect(desk(page)).toContainText('On loan')
  await expect(desk(page)).toContainText('+32 game XP')
  await inspect(page)
  await capture(page, 'on-loan')
  await button(page, 'Close').click()
  await expect(button(page, /Rider journal/)).toContainText('42 XP')
  await page.reload()
  await button(page, 'Game modes').click({ timeout: 30000 })
  await expect(button(page, /Borrowed parts/)).toContainText('1 / 4 endings')
  await button(page, /Borrowed parts/).click()
  await button(page, 'On loan').click()
  await desk(page).getByText('Your four reports').click()
  await expect(desk(page)).toContainText('Ding!')
  await expect(desk(page)).not.toContainText('+32 game XP')
  await button(page, 'Back to the news desk').click()
  await expect(desk(page)).toContainText('0 / 4')
  expect(await totalXP(page)).toBe(xp)
})

test('street interviews follow the speakers through a close-up and back to the ride', { tag: '@webgl' }, async ({ page }) => {
  test.setTimeout(90000)
  await start(page)
  await expect(page.locator('.ride')).toHaveAttribute('data-view', 'street')
  for (const [name, reply] of [['Megenagna', 'Air the complaint'], ['Lideta', 'Keep the pause'],
    ['Gullele', 'Return it to its door'], ['Gotera', 'Say it’s wool']] as const) {
    await visit(page, name)
    await expect(page.locator('.ride')).toHaveAttribute('data-speaking', 'true')
    await inspect(page)
    await capture(page, 'talk-' + name)
    await button(page, reply).click()
    await expect(desk(page)).toContainText('On air')
    await button(page, name === 'Gotera' ? 'Find the studio' : 'Choose the next report').click()
  }
  await expect(page.locator('.ride')).toHaveAttribute('data-view', 'street')
  await expect(desk(page)).toContainText('Bole studio')
})
