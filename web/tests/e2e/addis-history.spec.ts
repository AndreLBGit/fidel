import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { totalXP } from './helpers'

const stories = [
  { title: 'The charter', place: 'Africa Hall', guide: 'Mekdes', answer: /ቀድመው ይግቡ/,
    event: 'Read the charter', record: 'The OAU Charter' },
  { title: 'A message from Adwa', place: 'Adwa', guide: 'Aster', answer: /ውሃ እፈልጋለሁ/,
    event: 'Send the signal', record: 'Ethiopia defended its independence' },
  { title: 'The final stone', place: 'Aksum', guide: 'Yonas', answer: /መቼ ነው/,
    event: 'Record the lift', record: 'The final section going back into place' },
]

test('restore all three recordings, return to the same streets and read the archive', async ({ page }, info) => {
  test.setTimeout(240000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  const dir = process.env.FIDEL_ADDIS_SHOTS
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const world = page.locator('.ride')
  const capture = async (name: string, after = 240) => {
    if (!dir) return
    await mkdir(dir, { recursive: true })
    await page.waitForTimeout(after)
    await page.screenshot({ path: join(dir, info.project.name + '-' + name + '.png'), scale: 'css' })
  }
  await page.goto('./#/addis')
  for (const story of stories) {
    await button('City map').click({ timeout: 22000 })
    await button('Select ' + story.title).click()
    await button('Take minibus').click()
    const tune = button('Tune in · ' + story.place)
    await expect(tune).toBeVisible()
    const x = await world.getAttribute('data-x')
    const z = await world.getAttribute('data-z')
    await tune.click()
    await button('Travel to ' + story.place).click()
    await expect(page.getByRole('button', { name: 'Guide me to ' + story.guide })).toBeVisible({ timeout: 16000 })
    await capture(story.guide + '-entry')
    await page.getByRole('button', { name: 'Guide me to ' + story.guide }).click()
    await button('Talk to ' + story.guide).click({ timeout: 18000 })
    await page.getByRole('button', { name: story.answer }).click()
    if (story.guide === 'Aster') {
      await button('Practice again with Aster').click()
      await expect(page.getByRole('dialog')).toContainText('Practice 1 of 1')
      await page.getByRole('button', { name: story.answer }).click()
      await expect(page.getByRole('dialog')).toContainText('+1 bond')
      await expect(page.getByRole('dialog')).not.toContainText('Fidel XP')
      await button('Finish practice').click()
      await button('Continue').click()
    } else await button('Find the event').click()
    await expect(button(story.event)).toBeVisible({ timeout: 30000 })
    await capture(story.guide + '-site', 900)
    await button(story.event).click()
    await button(story.record).click()
    await expect(page.getByRole('dialog')).toContainText('Broadcast restored')
    await button('See the moment').click()
    await capture(story.guide + '-first', 600)
    await capture(story.guide + '-final', 3050)
    await expect(page.getByRole('region', { name: story.title })).toBeVisible()
    await button('Play again').click()
    await button('Keep exploring').click()
    await button(story.event).click()
    await button('See the moment').click()
    if (story.guide === 'Mekdes') await page.waitForTimeout(5000)
    await button('Return to Addis').click()
    await expect(tune).toBeVisible({ timeout: 22000 })
    await expect(world).toHaveAttribute('data-x', x!)
    await expect(world).toHaveAttribute('data-z', z!)
  }
  await page.reload()
  const journal = page.getByRole('button', { name: /Rider journal/ })
  await expect(journal).toHaveAccessibleName(/121 XP/, { timeout: 16000 })
  await journal.click()
  await button('Archive').click()
  await expect(page.getByRole('dialog')).toContainText('3 of 3 broadcasts restored')
  await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(3)
  await capture('archive')
  await button('Close').click()
  await button('City map').click()
  await expect(page.locator('.ride-destination h3')).toHaveText('Hana')
  await button('Take minibus').click()
  await button('Talk to Hana').click()
  await expect(page.getByText('Live from Addis · Final broadcast')).toBeVisible()
  await capture('radio')
  await page.getByRole('button', { name: /ሌላ ጊዜ እንገናኛለን/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Echoes of Addis · On air')
  await capture('broadcast')
  await page.getByRole('button', { name: /Evening ride unlocked/ }).click()
  await expect(world).toHaveAttribute('data-light', 'evening')
  await expect(button('City map')).toBeVisible()
  await capture('evening', 750)
  await page.reload()
  await expect(journal).toHaveAccessibleName(/133 XP/, { timeout: 20000 })
  await journal.click()
  await button('Archive').click()
  await expect(page.getByRole('dialog')).toContainText('You and Hana shared')
  await capture('after-show')
  await expect(world).toHaveAttribute('data-light', 'evening')
  await button('Gear').click()
  await expect(button('Evening')).toHaveAttribute('aria-pressed', 'true')
  await button('Daylight').click()
  await button('Close').click()
  await expect(button('City map')).toBeVisible()
  await expect(world).toHaveAttribute('data-light', 'day')
  expect(await totalXP(page)).toBe(23)
  expect(errors).toEqual([])
})
