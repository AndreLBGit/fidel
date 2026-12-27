import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const routes = [
  ['about', './about/'],
  ['today', './#/'],
  ['learn', './#/learn'],
  ['lesson', './#/lesson/1'],
  ['conversation', './#/conversation/1'],
  ['scenes', './#/scenes'],
  ['scene', './#/scene/how-much'],
  ['practice', './#/practice'],
  ['flashcards', './#/practice/flashcards'],
  ['quiz', './#/practice/quiz'],
  ['listening', './#/practice/listening'],
  ['match', './#/practice/match'],
  ['word order', './#/practice/word-order'],
  ['tracing', './#/practice/tracing/0-1'],
  ['reading', './#/practice/reading'],
  ['fidel chart', './#/reference/fidel'],
  ['phrases', './#/reference/phrases'],
  ['selam', './#/selam'],
  ['you', './#/you'],
  ['alphabet guide', './guide/alphabet/'],
  ['scenes guide', './guide/scenes/'],
  ['numbers guide', './guide/numbers/'],
  ['not found', './404.html'],
] as const

for (const [name, url] of routes) {
  test(`${name} has no serious accessibility violations`, async ({ page }) => {
    await page.goto(url)
    await expect(page.locator('h1').first()).toBeVisible()
    await page.waitForTimeout(300)
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([])
  })
}

test.describe('dark mode', () => {
  test.use({ colorScheme: 'dark' })
  for (const [name, url] of routes) {
    test(`${name} keeps sufficient contrast in dark mode`, async ({ page }) => {
      await page.goto(url)
      await expect(page.locator('h1').first()).toBeVisible()
      await page.waitForTimeout(300)
      const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([])
    })
  }
})

test('the Addis street, map, conversation and journal have accessible controls', async ({ page }) => {
  test.setTimeout(90000)
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
  await page.goto('./#/addis')
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
  const audit = async () => {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    const serious = results.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
    expect(serious.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([])
  }
  await expect(button('City map')).toBeVisible({ timeout: 30000 })
  await audit()
  await button('City map').click()
  await expect(button('Take minibus')).toBeVisible()
  await audit()
  await button('Take minibus').click()
  await button('Talk to Hana').click()
  await expect(page.getByRole('heading', { name: 'Hana', exact: true })).toBeVisible()
  await audit()
  await button('Close').click()
  await button(/Rider journal/).click()
  await button('People').click()
  await audit()
  await button('Gear').click()
  await button('Customize rider').click()
  await audit()
  await button('Close').click()
  if (await button('Photo mode').count()) {
    await button('Photo mode').click()
    await audit()
    await button('Take photo').click()
    await audit()
    await button('Close camera').click()
  }
})
