import { expect, test } from '@playwright/test'
import { content, openApp, totalXP } from './helpers'

test('a scene credits the displayed XP only on completion, then starts the next round at zero', async ({ page, context }) => {
  const { scenes } = await content(page)
  const scene = scenes.find((s) => s.id === 'at-the-door')!
  const status = page.getByRole('status')
  await openApp(page, 'scene/at-the-door')
  await page.getByRole('button', { name: 'Your turn' }).click()

  for (const expected of [1, 0]) {
    for (let i = 0; i < scene.lines.length; i++) {
      const prompt = await page.getByRole('heading', { level: 2 }).innerText()
      const correct = scene.lines.find((line) => line.english === prompt)!.amharic
      const options = page.locator('button.option')
      const answer = i < expected ? page.getByRole('button', { name: correct, exact: true })
        : options.filter({ hasNotText: correct }).first()
      await answer.click()
      await expect(status).toContainText(i < expected ? 'Correct!' : 'Not quite.')
      if (expected && i === scene.lines.length - 1) {
        const progress = await context.newPage()
        expect(await totalXP(progress)).toBe(0)
        await progress.close()
      }
      const next = page.getByRole('button', { name: /^(Next|See results)$/ })
      if (i === scene.lines.length - 1) {
        await next.evaluate((button: HTMLButtonElement) => { button.click(); button.click() })
      } else {
        await next.click()
      }
    }
    await expect(status).toContainText(`${expected} of ${scene.lines.length} correct`)
    await expect(status).toContainText(`+${expected * 10} XP`)
    if (expected) await page.getByRole('button', { name: 'Again' }).click()
  }
  expect(await totalXP(page)).toBe(10)
})

test('skipping the final clip counts no answer and a restart clears skips', async ({ page }) => {
  await page.route('**/audio/**', (route) => route.abort())
  await openApp(page, 'practice/listening')
  await page.getByRole('button', { name: 'Listen', exact: true }).click()
  for (let i = 0; i < 10; i++) await page.getByRole('button', { name: 'Skip', exact: true }).click()
  const status = page.getByRole('status')
  await expect(status).toContainText('0 of 0 correct, 10 skipped')
  await expect(status).toContainText('+0 XP')
  await page.getByRole('button', { name: 'Again' }).click()
  for (let i = 0; i < 10; i++) {
    await page.locator('.option').first().click()
    await page.getByRole('button', { name: /^(Next|See results)$/ }).click()
  }
  await expect(status).toContainText('of 10 correct')
  await expect(status).not.toContainText('skipped')
})

for (const [mode, length] of [['quiz', 12], ['cloze', 8], ['word-order', 8]] as const) {
  test(`${mode} credits the correct answers and starts again on question one`, async ({ page }) => {
    await openApp(page, `practice/${mode}`)
    if (mode === 'quiz') await page.getByRole('button', { name: /^Multiple Choice/ }).click()
    const status = page.getByRole('status')
    let correct = 0
    for (let i = 0; i < length; i++) {
      if (mode === 'word-order') {
        await page.getByRole('group', { name: 'Word bank' }).locator('button').first().click()
        await page.getByRole('button', { name: 'Check' }).click()
      } else {
        await page.locator('button.option').first().click()
      }
      if ((await status.innerText()).startsWith('Correct!')) correct++
      await page.getByRole('button', { name: /^(Next|See results)$/ }).click()
    }
    await expect(status).toContainText(`${correct} of ${length} correct`)
    await expect(status).toContainText(`+${correct * 10} XP`)
    await page.getByRole('button', { name: 'Again' }).click()
    await expect(page.getByText(`1/${length}`, { exact: true })).toBeVisible()
    expect(await totalXP(page)).toBe(correct * 10)
  })
}
