import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { begin } from '../../src/app/addis/journey'
import { keepsakes } from '../../src/app/addis/tales'
import { dropOff, markers } from '../../src/app/addis/navigation'
import { openApp, totalXP } from './helpers'

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const journal = (page: Page) => button(page, /Rider journal/)
const stories = (page: Page) => button(page, /^Open stories/)

async function minibus(page: Page, person: string) {
  await button(page, 'City map').click({ timeout: 30000 })
  await button(page, 'Select ' + person).click()
  await button(page, 'Take minibus').click()
}

async function press(page: Page, ...names: (string | RegExp)[]) {
  for (const name of names) await button(page, name).click()
}

async function set(page: Page, slider: string, value: number) {
  await page.getByRole('slider', { name: slider }).fill(String(value))
}

async function resumeAt(page: Page, person: string, story: string, picks: string[], kept: string[] = []) {
  const saved = { ...begin(), follow: person, tales: { runs: { [story]: picks }, kept, tracked: story } }
  const pose = dropOff(markers(saved).find(site => site.id === person)!)
  await openApp(page)
  await page.evaluate(record => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('fidel')
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('kv', 'readwrite')
      tx.objectStore('kv').put(record, ['addis', 'guest'])
      tx.oncomplete = () => { resolve(); db.close() }
      tx.onabort = () => { reject(tx.error); db.close() }
    }
    request.onerror = () => reject(request.error)
  }), { revision: 'stories', state: { ...saved, pose } })
  await page.goto('./#/addis')
}

async function checkPanel(page: Page) {
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations).toEqual([])
  expect(await page.getByRole('dialog').evaluate(panel => ({
    overflow: Math.max(0, panel.scrollWidth - panel.clientWidth),
    small: [...panel.querySelectorAll('.tale-scene button, .tale-shelf button')]
      .filter(target => target.getBoundingClientRect().height < 43.5).map(target => target.textContent),
  }))).toEqual({ overflow: 0, small: [] })
}

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }))

test('follow the blue notebook on day one, from the first clue to a finished record', async ({ page }) => {
  test.setTimeout(150000)
  const dialog = page.getByRole('dialog')
  await page.goto('./#/addis')
  await expect(stories(page)).toHaveAccessibleName('Open stories New', { timeout: 30000 })
  await stories(page).click()
  await checkPanel(page)
  await press(page, 'Begin · The blue notebook')

  await minibus(page, 'Nahom')
  await press(page, 'Ask what he found', 'Untie it and look for a name')
  await expect(dialog).toContainText('the lines rhyme')
  await expect(dialog.locator('.tale-leads button')).toHaveCount(3)
  await press(page, 'Keep exploring for now')

  await minibus(page, 'Almaz')
  await press(page, 'Show her the thread', '100 g')
  await expect(dialog.getByRole('status')).toHaveText('Too light. The cardamom sits low.')
  await checkPanel(page)
  await press(page, '100 g', '200 g', '50 g', '20 g', 'Go on', 'Ask how the song goes', 'Keep exploring for now')

  await minibus(page, 'Dawit')
  await press(page, 'Ask about the tune', 'Let it play')
  await expect(dialog.getByRole('status')).toHaveText('Not yet. Keep sliding.')
  await set(page, 'Record speed', 45)
  await checkPanel(page)
  await press(page, 'Let it play', 'Go on', '“I’ll ask her to let you finish it.”', 'Keep exploring for now')

  await minibus(page, 'Lily')
  await press(page, 'Ask about Meron', 'Show her the right-hand pages', 'Keep exploring for now')

  await minibus(page, 'Saba')
  await press(page, 'Ask for the baker', 'Set the alarm')
  await expect(dialog.getByRole('status')).toContainText('The cakes will be long gone')
  await set(page, 'Alarm time', 8)
  await checkPanel(page)
  await press(page, 'Set the alarm', 'Go on')
  await expect(button(page, '“No. That’s still your knot.”')).toHaveCount(0)
  await press(page, '“Yes. I’m sorry.”')
  await expect(dialog.locator('.tale-leads')).toContainText('Let Dawit finish the record.')
  await expect(dialog.locator('.tale-leads')).toContainText('Sing it at the café, after closing.')
  await press(page, 'Keep exploring for now')

  await minibus(page, 'Dawit')
  await press(page, 'Finish side B', 'Let the tape run after she stops')
  await expect(dialog.locator('.tale-keepsake')).toContainText('Side B')
  await expect(dialog).toContainText('+24 game XP')
  await checkPanel(page)
  await press(page, 'More stories')
  await expect(dialog).toContainText('Keepsakes · 1 of ' + keepsakes.length)
  await expect(button(page, 'Tell it again · The blue notebook')).toBeVisible()
  await press(page, 'Close')
  await expect(journal(page)).toHaveAccessibleName(/34 XP/)
  expect(await totalXP(page)).toBe(0)
})

test('a lie at Africa Hall can be mended or left alone', async ({ page }) => {
  test.setTimeout(90000)
  const dialog = page.getByRole('dialog')
  await resumeAt(page, 'saba', 'notebook', ['opened', 'hummed', 'safe', 'covered'])
  await button(page, 'Ask for the baker').click({ timeout: 30000 })
  await set(page, 'Alarm time', 8)
  await press(page, 'Set the alarm', 'Go on', '“No. Not a word.”')
  await expect(dialog).toContainText('This has two')
  await expect(dialog.locator('.tale-leads button')).toHaveCount(2)
  await expect(dialog.locator('.tale-leads')).toContainText('Leave it there. Nahom saw her home.')
  await press(page, 'Keep exploring for now')
  await minibus(page, 'Almaz')
  await press(page, 'Ask how to put it right', /ይቅርታ/, 'Go on', 'Send the packet to Meron')
  await expect(dialog.locator('.tale-leads')).toContainText('Sing it on the last run')
})

test('pause a story, follow another, and pick the first one up after a reload', async ({ page }) => {
  test.setTimeout(90000)
  const dialog = page.getByRole('dialog')
  await resumeAt(page, 'nahom', 'notebook', [])
  await button(page, 'Ask what he found').click({ timeout: 30000 })
  await press(page, 'Come back later', 'Ask what he found', 'Just talk to Nahom')
  await expect(dialog.locator('.ride-answers')).toBeVisible()
  await press(page, 'Close', 'Ask what he found', 'Keep it tied and follow the clues', 'Keep exploring for now')
  await expect(stories(page)).toHaveAccessibleName('Open stories · The blue notebook · 3 leads')
  await stories(page).click()
  await press(page, 'Pause story')
  await expect(button(page, 'Resume · The blue notebook')).toBeVisible()
  await press(page, 'Begin · Thirty cups')
  await expect(stories(page)).toHaveAccessibleName('Open stories · Thirty cups')
  await stories(page).click()
  await expect(dialog.getByRole('status')).toHaveText('Saved on this device')
  await page.reload()
  await stories(page).click({ timeout: 30000 })
  await expect(dialog.getByRole('region', { name: 'Thirty cups' })).toBeVisible()
  await press(page, 'Resume · The blue notebook')
  await expect(stories(page)).toHaveAccessibleName('Open stories · The blue notebook · 3 leads')
  await stories(page).click()
  await dialog.getByText('Your choices so far · 1').click()
  await expect(dialog.locator('.tale-sofar')).toContainText('Keep it tied and follow the clues')
  await checkPanel(page)
})

async function serveCoffee(page: Page) {
  await press(page, /^Abol/, /^Tona/, /^Baraka/, 'Go on', 'Pour for everyone')
  await expect(page.getByRole('dialog')).toContainText('+12 game XP')
}

test('the minibus breaks one of Lily’s cups', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  await resumeAt(page, 'almaz', 'cups', ['gentle', 'boxed', 'taken'])
  await button(page, 'Ask for nine cups').click({ timeout: 30000 })
  await press(page, /^Chipped lip/)
  await expect(dialog.getByRole('status')).toContainText('It’s Lily’s')
  await checkPanel(page)
  await press(page, /^Spotless/, 'Go on', 'Wrap them, and take her message', 'Keep exploring for now')
  await minibus(page, 'Lily')
  await expect(page.getByText('Something in the box went crack.')).toBeVisible()
  await press(page, 'Bring the cups home')
  await expect(dialog).toContainText('in three pieces')
  await serveCoffee(page)
  await expect(dialog).toContainText('Twenty-nine cups go around')
})

test('riding Lily’s cups home keeps them whole', async ({ page }) => {
  test.setTimeout(150000)
  const dialog = page.getByRole('dialog')
  await resumeAt(page, 'saba', 'cups', ['gentle', 'counted', 'taken'])
  await button(page, 'Ask for twelve cups').click({ timeout: 30000 })
  await press(page, 'Show English')
  await checkPanel(page)
  await press(page, /መስተንግዶዉ/, 'Go on', 'Pack them for the ride')
  await dialog.locator('.tale-leads button').click()
  await button(page, 'Bring the cups home').click({ timeout: 85000 })
  await expect(dialog).toContainText('There isn’t a chip that wasn’t there before')
  await serveCoffee(page)
  await expect(dialog).toContainText('Thirty cups go around')
})

test('put a roll of film back in order', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  await resumeAt(page, 'eli', 'notebook', ['opened'])
  await button(page, 'Show him the strip').click({ timeout: 30000 })
  await press(page, /^A woman singing/, /^Chairs going out/, /^An empty stool/, /^People at the gate/)
  await expect(dialog.getByRole('status')).toHaveText('Look at the sky. The light only goes one way.')
  await checkPanel(page)
  await press(page, 'Clear the order', /^Chairs going out/, /^People at the gate/, /^A woman singing/, /^An empty stool/, 'Go on')
  await expect(button(page, 'Ask for the frame of her singing')).toBeVisible()
})

test('hear a station tape before naming the question', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  await resumeAt(page, 'dawit', 'frame', ['carried'])
  await button(page, 'Hear the station tape').click({ timeout: 30000 })
  await expect(dialog.locator('.ride-answer').first()).toBeDisabled()
  await press(page, 'Play tape')
  await expect(button(page, 'Replay tape')).toBeVisible({ timeout: 14000 })
  await expect(dialog.locator('.ride-answer').first()).toBeEnabled()
  await checkPanel(page)
})

test('hearing an ending again keeps one keepsake and pays no more XP', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  await resumeAt(page, 'dawit', 'notebook', ['tied', 'hummed', 'pressed', 'covered', 'sealed'], ['side-b'])
  await button(page, 'Finish side B').click({ timeout: 30000 })
  await press(page, 'Stop the tape on the last note')
  await expect(dialog).toContainText('You already have this keepsake')
  await expect(dialog).toContainText('Keepsake · 1 of ' + keepsakes.length)
  await press(page, 'Back to Addis')
  await expect(journal(page)).toHaveAccessibleName(/10 XP/)
})

test('the talking goalkeeper can take the microphone onto the pitch', async ({ page }) => {
  test.setTimeout(120000)
  const dialog = page.getByRole('dialog')
  await page.goto('./#/addis')
  await stories(page).click({ timeout: 30000 })
  await press(page, 'Begin · The talking goalkeeper')

  await minibus(page, 'Nahom')
  await press(page, 'Ask about the final', '“I’ll take it, and I won’t tell Nahom.”', 'Keep exploring for now')
  await minibus(page, 'Hana')
  await press(page, 'Play her the cassette', 'Read Amharic', /Please sit down/, 'Go on',
    '“Play it to the city, and let them guess.”', 'Keep exploring for now')
  await minibus(page, 'Nahom')
  await press(page, 'Ask about the team sheet', 'Ask Hiwot what she wants')
  await expect(dialog.locator('.tale-leads button')).toHaveCount(5)
  await checkPanel(page)
  await press(page, 'Keep exploring for now')
  await minibus(page, 'Almaz')
  await press(page, 'Ask for her signature', /ተመጣጣኝ/, 'Go on',
    '“If we win, your nephew washes the minibus.”', 'Keep exploring for now')
  await minibus(page, 'Dawit')
  await press(page, 'Ask for a long cable')
  await checkPanel(page)
  await press(page, /^The microphone/, /^The cable/, /^Hana’s desk/, /^The aerial/, 'Go on',
    'Put a loudspeaker by the goal as well', 'Keep exploring for now')
  await minibus(page, 'Eli')
  await press(page, 'Study the penalties', /^His standing foot/, 'Go on',
    '“Hiwot. She’s the one diving.”', 'Keep exploring for now')
  await minibus(page, 'Saba')
  await press(page, 'Walk out with the referee', '“Say left. Then go right.”')
  await expect(dialog.locator('.tale-keepsake')).toContainText('Left is left')
  await expect(dialog).toContainText('+24 game XP')
  await checkPanel(page)
  await press(page, 'Back to Addis')
  await page.reload()
  await stories(page).click({ timeout: 30000 })
  await expect(dialog).toContainText('Keepsakes · 1 of ' + keepsakes.length)
})
