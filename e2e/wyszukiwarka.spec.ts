import { expect, test } from '@playwright/test'
import { przygotujLekcje, zarejestruj } from './lektor'

test('„podroze” bez polskich znaków znajduje lekcję, a strzałka i Enter ją otwierają', async ({ page }) => {
  await zarejestruj(page)
  await przygotujLekcje(page, 'Podróże')
  const lekcja = new URL(page.url()).pathname
  await page.goto('/pulpit')
  const pole = page.getByRole('combobox', { name: 'Szukaj lekcji' })
  await expect(pole).toBeVisible()
  await page.keyboard.press('/')
  await expect(pole).toBeFocused()
  await pole.fill('podroze')
  await expect(page.getByRole('option').first()).toBeVisible()
  await pole.press('ArrowDown')
  await pole.press('Enter')
  await expect(page).toHaveURL(new RegExp(`${lekcja}$`))
})

test('lista lekcji: filtr w adresie przeżywa odświeżenie', async ({ page }) => {
  await zarejestruj(page)
  await przygotujLekcje(page, 'Podróże')
  await page.goto('/lekcje')
  await page.getByLabel('Język').selectOption('DE')
  await expect(page.getByText(/Nie znaleźliśmy lekcji/)).toBeVisible()
  await page.reload()
  await expect(page).toHaveURL(/language=DE/)
  await page.getByRole('button', { name: 'Wyczyść filtry' }).click()
  await expect(page.getByRole('list', { name: 'Lekcje' }).getByRole('link')).toHaveCount(1)
})
