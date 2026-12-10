import { expect, test } from '@playwright/test'
import { HASLO, przygotujLekcje, zarejestruj } from './lektor'

test('sesja wygasa w trakcie edycji: zmiany zostają i zapisują się po ponownym zalogowaniu', async ({ page, context }) => {
  const email = await zarejestruj(page)
  await przygotujLekcje(page, 'Podróże')
  const warmUp = page.locator('#etap-WARM_UP')
  await warmUp.getByRole('button', { name: 'Edytuj' }).click()
  await warmUp.getByLabel('Tytuł etapu').fill('Po przerwie')
  await context.clearCookies()
  await warmUp.getByRole('button', { name: 'Zapisz etap' }).click()
  const okno = page.getByRole('dialog', { name: 'Sesja wygasła' })
  await okno.getByLabel('E-mail').fill(email)
  await okno.getByLabel('Hasło').fill(HASLO)
  await okno.getByRole('button', { name: 'Zaloguj i zapisz' }).click()
  await expect(warmUp.getByRole('heading', { name: 'Po przerwie' })).toBeVisible()
  await page.reload()
  await expect(warmUp.getByRole('heading', { name: 'Po przerwie' })).toBeVisible()
})

test('bez sesji: logowanie, a potem powrót na żądaną stronę', async ({ page, context }) => {
  const email = await zarejestruj(page)
  await context.clearCookies()
  await page.goto('/kursy')
  await expect(page).toHaveURL(/\/zaloguj\?dalej=/)
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Hasło').fill(HASLO)
  await page.getByRole('button', { name: 'Zaloguj się' }).click()
  await expect(page).toHaveURL(/\/kursy$/)
})
