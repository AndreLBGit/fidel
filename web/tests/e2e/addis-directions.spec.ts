import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
async function capture(page: Page, name: string) {
  const dir = process.env.FIDEL_ADDIS_SHOTS
  if (!dir) return
  await mkdir(dir, { recursive: true })
  await page.screenshot({ path: join(dir, test.info().project.name + '-' + name + '.png'), scale: 'css' })
}

test('read a bilingual route, mark it and keep or hide direction cues', async ({ page }) => {
  await page.goto('./#/addis')
  await button(page, 'City map').click({ timeout: 30000 })
  await button(page, 'Select Almaz').click()
  const card = page.locator('.ride-destination')
  const distance = (await card.innerText()).match(/(\d+ m) by route/)![1]!
  await page.locator('.ride-directions summary').click()
  await expect(page.locator('.ride-directions li').last()).toContainText('Almaz')
  await expect(page.locator('.ride-directions')).toContainText('ናሚቢያ')
  await expect(page.locator('.ride-directions')).toContainText('Ghana Street')
  await page.locator('.ride-directions').scrollIntoViewIfNeeded()
  await capture(page, 'steps')
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]')
    .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target.join(' '))])).toEqual([])
  await button(page, 'Mark on my map').click()
  await expect(page.locator('.ride-turn')).toContainText('Turn around')
  await expect(page.locator('.ride-objective')).toContainText(distance)
  await capture(page, 'turn')
  await button(page, 'How to play').click()
  await button(page, 'Route arrows on').click()
  await expect(button(page, 'Route arrows off')).toHaveAttribute('aria-pressed', 'false')
  await button(page, 'Close').click()
  await page.reload()
  await expect(button(page, /Guide me to Almaz/)).toBeVisible()
  await expect(page.locator('.ride-turn')).toHaveCount(0)
  await button(page, 'How to play').click()
  await button(page, 'Route arrows off').click()
  await button(page, 'Close').click()
  await expect(page.locator('.ride-turn')).toContainText('Cameroon Street')
  await button(page, /Guide me to Almaz/).click()
  await expect(page.locator('.ride-turn')).toContainText('Namibia Avenue', { timeout: 12000 })
  await button(page, 'Stop guidance').click()
  await expect(page.locator('.ride-turn')).toBeVisible()
})

test('render road arrows on the lane and leave the photo view clear', { tag: '@webgl' }, async ({ page }) => {
  test.setTimeout(65000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('./#/addis')
  await button(page, 'City map').click({ timeout: 30000 })
  await button(page, 'Select Lily').click()
  await button(page, 'Mark on my map').click()
  await expect(page.locator('.ride-turn')).toContainText('Cameroon Street')
  await expect(page.locator('.ride')).toHaveAttribute('data-view', 'street')
  await capture(page, 'lane')
  await page.keyboard.press('p')
  await expect(page.locator('.ride-turn')).toHaveCount(0)
  await capture(page, 'clear')
  await page.keyboard.press('Escape')
  await expect(page.locator('.ride-turn')).toBeVisible()
  expect(errors).toEqual([])
})
