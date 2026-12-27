import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { canAffordMove, selectMove, startBattle, submitAnswer, type MoveId } from '../../src/app/addis/battle-engine'
import { openApp, totalXP } from './helpers'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const dialog = (page: Page) => page.getByRole('dialog')
const modes = (page: Page) => button(page, 'Game modes')

async function capture(page: Page, name: string) {
  const dir = process.env.FIDEL_ADDIS_SHOTS
  if (!dir) return
  await mkdir(dir, { recursive: true })
  await page.screenshot({ path: join(dir, test.info().project.name + '-' + name + '.png'), scale: 'css' })
}

async function check(page: Page) {
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target.join(' '))])).toEqual([])
  expect(await dialog(page).evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openApp(page)
  await page.goto('./#/addis')
  await expect(modes(page)).toBeVisible({ timeout: 30000 })
})

test('choose a radio rival and win on the air without changing course XP', async ({ page }) => {
  test.setTimeout(90000)
  const xp = await totalXP(page)
  await page.goto('./#/addis')
  await modes(page).click({ timeout: 30000 })
  await expect(dialog(page).locator('[data-mode]')).toHaveCount(13)
  await expect(button(page, 'Free ride')).toBeInViewport({ ratio: 1 })
  await expect(button(page, /City stories/)).toHaveAccessibleDescription(/lost song/)
  await capture(page, 'modes')
  await check(page)
  await button(page, /Airwave Clash/).click()
  await expect(dialog(page)).toContainText('0 / 5 defeated')
  await capture(page, 'roster')
  await check(page)
  await button(page, /Nahom/).click()
  await capture(page, 'duel')
  await check(page)
  let fight = startBattle('nahom', { seed: 0 })
  for (let i = 0; fight.phase === 'active' && i < 15; i++) {
    await expect(dialog(page).locator('.battle-prompt-title')).toHaveText(fight.prompt.prompt)
    let choice: MoveId = 'broadcast'
    if (['charge', 'hype', 'wall'].includes(fight.intent.kind) && canAffordMove(fight, 'jam')) choice = 'jam'
    else if (['unleash', 'surge', 'hex'].includes(fight.intent.kind)) choice = 'filter'
    else if (canAffordMove(fight, 'anthem') && (fight.rival.signal <= 45 || fight.player.signal <= 55)) choice = 'anthem'
    const move = dialog(page).locator('.battle-move.' + choice)
    await move.click()
    await expect(move).toHaveAttribute('aria-pressed', 'true')
    const answer = fight.prompt.options.indexOf(fight.prompt.phraseId)
    const replies = dialog(page).locator('.battle-choice-btn, .battle-decode-btn')
    await expect(replies).toHaveCount(3)
    await replies.nth(answer).click()
    fight = submitAnswer(selectMove(fight, choice), fight.prompt.phraseId)
  }
  await expect(dialog(page)).toContainText('First victory')
  await capture(page, 'duel-win')
  await check(page)
  await button(page, 'Close').click()
  await expect(button(page, /Rider journal/)).toContainText('28 XP')
  await page.reload()
  await modes(page).click({ timeout: 30000 })
  await expect(button(page, /Airwave Clash/)).toContainText('1 / 5 rivals beaten')
  expect(await totalXP(page)).toBe(xp)
})

test('pause a manual ride, finish the gates and save the time back at the story location', async ({ page }) => {
  test.setTimeout(90000)
  const ride = page.locator('.ride')
  const original = await ride.evaluate(el => [el.dataset.x, el.dataset.z])
  const xp = await totalXP(page)
  await page.goto('./#/addis')
  await modes(page).click({ timeout: 30000 })
  await button(page, /Time trials/).click()
  await expect(dialog(page)).toContainText('Cameroon dash')
  await capture(page, 'courses')
  await check(page)
  await button(page, 'Start time trial').click()
  await expect(ride).toHaveAttribute('data-trial', 'cameroon')
  await expect(ride).toContainText('Start pedaling')
  await capture(page, 'gate')
  await page.keyboard.down('w')
  await expect(ride).toContainText('Gate 2', { timeout: 14000 })
  await page.keyboard.up('w')
  await page.keyboard.press('m')
  await expect(dialog(page)).toHaveAccessibleName('Time trial paused')
  const time = await dialog(page).locator('.ride-eyebrow').innerText()
  await page.keyboard.press('j')
  await expect(dialog(page).locator('.ride-eyebrow')).toHaveText(time, { ignoreCase: true })
  await button(page, 'Resume trial').click()
  await page.keyboard.down('w')
  await expect(dialog(page)).toHaveAccessibleName('Time trial results', { timeout: 23000 })
  await page.keyboard.up('w')
  await expect(dialog(page)).toContainText('Personal best')
  await capture(page, 'finish')
  await check(page)
  await button(page, 'Return to my ride').click()
  await expect(button(page, /Rider journal/)).toContainText('18 XP')
  expect(await ride.evaluate(el => [el.dataset.x, el.dataset.z])).toEqual(original)
  await page.reload()
  await modes(page).click({ timeout: 30000 })
  await expect(button(page, /Time trials/)).toContainText('1 / 5 courses')
  expect(await totalXP(page)).toBe(xp)
})

test('a restart is local to the trial and cannot transport the rider or grant an award', async ({ page }) => {
  const ride = page.locator('.ride')
  await page.keyboard.press('g')
  await button(page, /Time trials/).click()
  await button(page, /Market circuit/).click()
  await button(page, 'Start time trial').click()
  await expect(ride).toHaveAttribute('data-trial', 'market')
  await button(page, 'Pause time trial').click()
  await button(page, 'Restart').click()
  await expect(ride).toContainText('Start pedaling')
  await page.reload()
  await expect(modes(page)).toBeVisible({ timeout: 30000 })
  await expect(ride).not.toHaveAttribute('data-trial')
  await expect(ride).toContainText('Cameroon Street')
  await expect(button(page, /Rider journal/)).toContainText('10 XP')
  await modes(page).click()
  await button(page, /Free ride/).click()
  await expect(button(page, 'Explore the city')).toBeVisible()
  await button(page, 'City map').click()
  await button(page, 'Select Saba').click()
  await button(page, 'Mark on my map').click()
  await expect(button(page, /Guide me to Saba/)).toBeVisible()
})

test('conduct all three routes, switch sign language and save first clears', async ({ page }) => {
  test.setTimeout(140000)
  const xp = await totalXP(page)
  await page.goto('./#/addis')
  await modes(page).click({ timeout: 30000 })
  await button(page, /Minibus conductor/).click()
  await capture(page, 'shifts')
  await check(page)
  await button(page, 'Rules').click()
  await expect(button(page, 'Hide rules')).toHaveAttribute('aria-expanded', 'true')
  await button(page, 'Hide rules').click()
  const itineraries = [
    { name: 'Bole Corridor', score: 472, reward: 14, passengers: [
      ['Match crowd', 'Elder & niece'], ['Pastry bakers', 'Office crew', 'Students'], ['Elder', 'Radio crew'],
      ['Coffee roasters', 'Print runners'], ['Grandmother', 'Musicians', 'Traveling family'],
    ] },
    { name: 'East-West Line', score: 514, reward: 18, passengers: [
      ['Clinic staff', 'Bookbinders'], ['Students', 'Spice traders'], ['Clerks', 'Shop runners'],
      ['Elder couple', 'Café staff'], ['Elder', 'Photographers', 'Evening crowd', 'Fruit sellers'],
    ] },
    { name: 'Hilltop Climb', score: 469, reward: 22, passengers: [
      ['Elder', 'Office crew'], ['Press crew', 'Couriers'], ['Elder', 'Record buyers', 'Book fair trio'],
      ['Elder', 'Pottery carrier', 'Students'], ['Elder', 'Lab students', 'Study group'],
    ] },
  ]
  for (const [i, run] of itineraries.entries()) {
    if (i === 2) await button(page, 'Amharic signs').click()
    await button(page, new RegExp(run.name)).click()
    await expect(dialog(page)).toHaveAccessibleName(run.name + ' conductor shift')
    if (i === 0) {
      await button(page, /Match crowd/).click()
      await capture(page, 'bus')
      await check(page)
      await button(page, 'Clear selected groups').click()
    }
    if (i === 2) {
      await expect(dialog(page).locator('.conductor-sign small')).toHaveCount(0)
      await capture(page, 'amharic-bus')
    }
    for (const groups of run.passengers) {
      for (const label of groups) {
        const party = dialog(page).locator('.conductor-group').filter({ has: page.getByText(label, { exact: true }) })
        await party.click()
        await expect(party).toHaveAttribute('aria-pressed', 'true')
      }
      await button(page, /^(Depart to|Finish at)/).click()
    }
    await expect(dialog(page)).toHaveAccessibleName('Shift results')
    await expect(page.getByRole('heading', { name: 'Shift cleared' })).toBeFocused()
    await expect(dialog(page)).toContainText('+' + run.reward + ' game XP')
    await expect(dialog(page)).toContainText(String(run.score))
    if (!i) {
      await capture(page, 'shift-result')
      await check(page)
    }
    await button(page, 'All shifts').click()
  }
  await expect(dialog(page)).toContainText('3 / 3 shifts cleared')
  await button(page, 'Close').click()
  await expect(button(page, /Rider journal/)).toContainText('64 XP')
  await page.reload()
  await modes(page).click({ timeout: 30000 })
  await expect(button(page, /Minibus conductor/)).toContainText('3 / 3 shifts')
  expect(await totalXP(page)).toBe(xp)
})

for (const street of [false, true]) {
  test('race a ghost to the finish in ' + (street ? 'street view' : 'aerial view'),
    { tag: street ? '@webgl' : '@ghost' }, async ({ page }) => {
      test.setTimeout(90000)
      const ride = page.locator('.ride')
      if (!street && await ride.getAttribute('data-view') === 'street') {
        await button(page, 'How to play').click()
        await button(page, 'Use aerial view').click()
      }
      await expect(ride).toHaveAttribute('data-view', street ? 'street' : 'atlas')
      await modes(page).click()
      await button(page, /Time trials/).click()
      await button(page, 'Sprint').click()
      await expect(button(page, 'Sprint')).toHaveAttribute('aria-pressed', 'true')
      await check(page)
      await capture(page, 'races')
      await button(page, 'Race Sprint ghost').click()
      await expect(ride).toContainText('Sprint ghost')
      await button(page, 'Pause time trial').click()
      await button(page, 'Restart').click()
      await expect(ride).toContainText('Sprint ghost')
      await page.keyboard.down('w')
      await expect(ride).toContainText('Gate 2', { timeout: 14000 })
      await expect(page.locator('.ride-rival-time')).toContainText('behind')
      await capture(page, 'race')
      await expect(dialog(page)).toHaveAccessibleName('Time trial results', { timeout: 23000 })
      await page.keyboard.up('w')
      await expect(page.locator('.trial-gap')).toContainText('Sprint ghost')
      await expect(page.locator('.ride-splits li')).toHaveCount(3)
      await capture(page, 'race-result')
      await check(page)
      await button(page, 'Return to my ride').click()
      await expect(ride).toHaveAttribute('data-view', street ? 'street' : 'atlas')
      await expect(button(page, /Rider journal/)).toContainText('18 XP')
    })
}
