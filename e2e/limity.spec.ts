import { expect, test } from '@playwright/test'
import { przygotujLekcje, zarejestruj } from './lektor'

test('plan Free: druga lekcja w tygodniu jest zablokowana z datą', async ({ page }) => {
  await zarejestruj(page)
  await przygotujLekcje(page, 'Podróże')
  await page.goto('/lekcje/nowa')
  await page.getByLabel(/Pojedyncza lekcja, bez kursu/).check()
  await page.getByRole('button', { name: 'Dalej: materiały' }).click()
  await page.getByRole('button', { name: 'Pomiń: bez materiałów' }).click()
  await expect(page.getByText(/Wykorzystano limit lekcji\. Kolejną lekcję przygotujesz od \d/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Przygotuj lekcję' })).toBeDisabled()
})

test('plan Free: drugi kurs pokazuje komunikat planu', async ({ page }) => {
  await zarejestruj(page)
  for (const name of ['Pierwszy', 'Drugi']) {
    await page.goto('/kursy/nowy')
    await page.getByLabel('Nazwa kursu').fill(name)
    await page.getByRole('button', { name: 'Zapisz kurs' }).click()
    if (name === 'Pierwszy') await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  }
  await expect(page.getByText(/W planie Free możesz mieć 1 kurs/)).toBeVisible()
})
