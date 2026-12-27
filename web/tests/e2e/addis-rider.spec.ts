import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

test('choose a rider, turn the preview and keep the look after a reload', async ({ page }, info) => {
  const dir = process.env.FIDEL_ADDIS_SHOTS
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const capture = async (name: string) => {
    if (!dir) return
    await mkdir(dir, { recursive: true })
    await page.waitForTimeout(200)
    await page.screenshot({ path: join(dir, info.project.name + '-' + name + '.png'), scale: 'css' })
  }
  const open = async () => {
    await expect(button('City map')).toBeVisible({ timeout: 20000 })
    await page.getByRole('button', { name: /Rider journal/ }).click()
    await button('Customize rider').click()
  }
  await page.goto('./#/addis')
  await open()
  const looks = page.getByRole('group', { name: 'Rider style' }).getByRole('button')
  await expect(looks).toHaveCount(8)
  const mirror = page.getByRole('slider', { name: 'Turn rider' })
  if (await button('Photo mode').count()) await expect(mirror).toBeVisible()
  for (const look of ['Fade', 'Coils', 'Headscarf', 'Braids']) {
    await button(look).click()
    await expect(button(look)).toHaveAttribute('aria-pressed', 'true')
    await capture(look)
  }
  await button('Teal jacket').click()
  const greeting = page.getByRole('button', { name: /Welcome · feminine/ })
  await greeting.click()
  if (await mirror.isVisible()) {
    await mirror.focus()
    await mirror.press('End')
    await expect(mirror).toHaveValue('180')
    await capture('turned')
  }
  await button('Back to gear').click()
  await button('Close').click()
  await page.reload()
  await open()
  await expect(button('Teal jacket')).toHaveAttribute('aria-pressed', 'true')
  await expect(button('Braids')).toHaveAttribute('aria-pressed', 'true')
  await expect(greeting).toHaveAttribute('aria-pressed', 'true')
  await button('Close').click()
  await capture('restored-look')
  if (await button('Photo mode').count()) {
    await button('Photo mode').click()
    await button('Selfie').click()
    await capture('rider')
  }
  expect(errors).toEqual([])
})
