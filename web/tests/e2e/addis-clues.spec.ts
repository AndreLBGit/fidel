import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { totalXP } from './helpers'

const clues = [
  { title: 'The charter', place: 'Africa Hall', guide: 'Mekdes', clue: 'The hall’s first year',
    answer: 'About two years', mistake: 'About ten years' },
  { title: 'A message from Adwa', place: 'Adwa', guide: 'Aster', clue: 'Beyond the ridge',
    answer: 'Italian rule continued in Eritrea', mistake: 'Italy left the whole region' },
  { title: 'The final stone', place: 'Aksum', guide: 'Yonas', clue: 'The surveyor’s notebook',
    answer: 'It is the second largest', mistake: 'It is the smallest' },
]

test('walk to optional clues from the map and resume the original route', async ({ page }, info) => {
  test.setTimeout(180000)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const dialog = page.getByRole('dialog')
  const journal = page.getByRole('button', { name: /Rider journal/ })
  const dir = process.env.FIDEL_ADDIS_SHOTS
  const capture = async (name: string) => {
    if (!dir) return
    await mkdir(dir, { recursive: true })
    await page.screenshot({ path: join(dir, info.project.name + '-' + name + '.png'), scale: 'css' })
  }
  await page.goto('./#/addis')
  for (const story of clues) {
    await button('City map').click({ timeout: 22000 })
    await button('Select ' + story.title).click()
    await button('Take minibus').click()
    await button('Tune in · ' + story.place).click()
    await button('Travel to ' + story.place).click()
    await button('City map').click({ timeout: 22000 })
    await button('Select ' + story.clue).click()
    await expect(dialog).toContainText('Optional clue')
    await capture(story.guide + '-map')
    await button('Guide me').click()
    await expect(button('Examine clue')).toBeVisible({ timeout: 29000 })
    await capture(story.guide + '-clue')
    await button('Examine clue').click()
    await button(story.mistake).click()
    await button('Try again').click()
    await button(story.answer).click()
    await expect(dialog).toContainText('Clue collected')
    await expect(dialog).toContainText('+8 game XP')
    await capture(story.guide + '-found')
    await button('Close').click()
    await page.reload()
    await button('Examine clue').click({ timeout: 22000 })
    await expect(dialog).toContainText('Clue collected')
    await expect(dialog).not.toContainText('+8 game XP')
    await button('Resume route').click()
    await expect(button('Talk to ' + story.guide)).toBeVisible({ timeout: 26000 })
    await button('Return to Addis').click()
    await expect(button('Tune in · ' + story.place)).toBeVisible({ timeout: 23000 })
  }
  await expect(journal).toHaveAccessibleName(/25 XP/)
  await journal.click()
  await button('Archive').click()
  await expect(dialog).toContainText('0 of 3 broadcasts restored')
  await expect(dialog).toContainText('3 of 3 clues collected')
  await expect(dialog.getByRole('link')).toHaveCount(4)
  await capture('clue-archive')
  expect(await totalXP(page)).toBe(0)
})
