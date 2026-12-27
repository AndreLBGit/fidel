import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

test('frame a rider postcard, save it locally and return to the same street', async ({ page }, info) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const scene = page.locator('.ride')
  const dir = process.env.FIDEL_ADDIS_SHOTS
  const shot = async (name: string) => {
    if (!dir) return
    await mkdir(dir, { recursive: true })
    await page.screenshot({ path: join(dir, info.project.name + '-' + name + '.png'), scale: 'css' })
  }
  await page.goto('./#/addis')
  await expect(button('City map')).toBeVisible({ timeout: 22000 })
  if (await scene.getAttribute('data-view') === 'atlas') {
    await expect(button('Photo mode')).toHaveCount(0)
    return
  }
  const start = await scene.getAttribute('data-z')
  await button('Photo mode').click()
  await shot('landscape')
  await button('Selfie').click()
  await page.keyboard.press('ArrowRight')
  await shot('selfie')
  await button('Take photo').click()
  const print = page.getByRole('img', { name: /Postcard of/ })
  await expect(print).toBeVisible()
  expect(await print.evaluate(img => (img as HTMLImageElement).naturalHeight)).toBeGreaterThan(250)
  await shot('preview')
  await button('Retake').click()
  await button('Street').click()
  await button('Take photo').click()
  const pending = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Save postcard' }).click()
  const download = await pending
  expect(download.suggestedFilename()).toBe('Fidel-Cameroon-Street.jpg')
  expect(await download.failure()).toBeNull()
  if (dir) await download.saveAs(join(dir, info.project.name + '-postcard.jpg'))
  await button('Close camera').click()
  await expect(button('City map')).toBeVisible()
  await expect(scene).toHaveAttribute('data-z', start!)
  await page.keyboard.press('p')
  await expect(button('Take photo')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(button('City map')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.keyboard.press('p')
  await expect(button('Take photo')).toBeVisible()
  await page.keyboard.press('p')
  await expect(button('City map')).toBeVisible()
})
