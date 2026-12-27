import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { totalXP } from './helpers'

const outings = [
  { person: 'Hana', responses: [/ጤና ይስጥልኝ/, /አማርኛ እማራለሁ/, /ቡና እንጠጣ/], choice: 'Make it a date',
    place: 'Bole Skylight', answer: /ከሻይ ይልቅ/, reply: 'I was hoping you’d ask me out' },
  { person: 'Dawit', responses: [/ሙዚቃ መስማት/, /የት እንገናኝ/, /ምን ያህል ቆንጆ/], choice: 'Go as friends',
    place: 'Meskel Square', answer: /በግር እንሂድ/, reply: 'sketch the curve' },
]

for (const trip of outings) {
  test('meet ' + trip.person + ' at ' + trip.place + ' after a reload', async ({ page, browserName }, info) => {
    test.setTimeout(120000)
    const shots = process.env.FIDEL_ADDIS_SHOTS
    const capture = async (name: string) => {
      if (!shots) return
      await mkdir(shots, { recursive: true })
      await page.screenshot({ path: join(shots, info.project.name + '-' + trip.person + '-' + name + '.png'), scale: 'css' })
    }
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
    const dialog = page.getByRole('dialog')
    const talk = button('Talk to ' + trip.person)
    await page.goto('./#/addis')
    await button('City map').click({ timeout: 25000 })
    await button('Select ' + trip.person).click()
    await button('Take minibus').click()
    await talk.click()
    for (const [i, phrase] of trip.responses.entries()) {
      if (i) await button('Keep talking').click()
      await button(phrase).click()
    }
    await expect(dialog).toContainText('Mutual spark')
    await expect(button('Make plans')).toBeInViewport({ ratio: .98 })
    await capture('offer')
    await button('Make plans').click()
    await expect(dialog).toContainText(trip.person === 'Hana' ? 'two stools at Lily’s' : 'bring my sketchbook')
    await expect(button('Go as friends')).toBeInViewport({ ratio: .98 })
    await expect(button('Make it a date')).toBeInViewport({ ratio: .98 })
    await capture('plans')
    await button(trip.choice).click()
    await page.reload()
    await button('City map').click({ timeout: 25000 })
    await expect(dialog.locator('.ride-destination')).toContainText(trip.place)
    await button('Guide me').click()
    await expect(talk).toBeVisible({ timeout: 85000 })
    if (browserName === 'webkit') await expect(page.locator('.ride')).toHaveAttribute('data-view', 'street')
    await expect(button('Stop guidance')).not.toBeVisible()
    if (shots) await page.waitForTimeout(650)
    await capture('reunion')
    await talk.click()
    await expect(dialog).toContainText(trip.choice === 'Go as friends' ? 'Close friends' : 'Mutual spark')
    await button(trip.answer).click()
    await expect(dialog).toContainText(trip.reply)
    await expect(dialog).toContainText('+2 Fidel XP')
    await capture('answer')
    await button('Close').click()
    await expect(talk).not.toBeVisible()
    await expect(button(/Rider journal/)).toHaveAccessibleName(/58 XP/)
    await button(/Rider journal/).click()
    await button('People').click()
    await expect(dialog).toContainText(trip.choice === 'Go as friends' ? '✓ A ride with Dawit · Friends' : '✓ Coffee with Hana · Date')
    await button('Close').click()
    expect(await totalXP(page)).toBe(8)
  })
}
