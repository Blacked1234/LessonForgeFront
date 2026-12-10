import { expect, test } from '@playwright/test'
import { przygotujLekcje, zarejestruj } from './lektor'

test.use({ viewport: { width: 390, height: 844 } })

test('na telefonie nic nie wystaje poza ekran, a menu konta jest dostępne', async ({ page }) => {
  await zarejestruj(page)
  await przygotujLekcje(page, 'Podróże')
  const lekcja = new URL(page.url()).pathname
  for (const adres of ['/pulpit', '/kursy', '/lekcje', '/lekcje/nowa', lekcja, '/konto', '/']) {
    await page.goto(adres)
    await expect(page.getByRole('heading').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), adres).toBeLessThanOrEqual(390)
  }
  await page.goto('/pulpit')
  await page.getByRole('button', { name: /^Ewa/ }).click()
  await expect(page.getByRole('menuitem', { name: 'Wyloguj' })).toBeInViewport()
})
