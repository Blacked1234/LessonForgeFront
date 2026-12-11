import { expect, type Page } from '@playwright/test'

/** Hasło kont testowych; konta powstają tylko w lokalnej bazie. */
export const HASLO = 'lokalne-konto-testowe-1'

export async function zarejestruj(page: Page): Promise<string> {
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`
  await page.goto('/rejestracja')
  if (process.env.E2E_INVITE) await page.getByLabel('Kod zaproszenia').fill(process.env.E2E_INVITE)
  await page.getByLabel('Imię').fill('Ewa')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Hasło').fill(HASLO)
  await page.getByRole('button', { name: 'Załóż konto' }).click()
  await expect(page).toHaveURL(/\/pulpit$/)
  return email
}

/** Pojedyncza lekcja bez materiałów: najkrótsza droga do gotowej lekcji. */
export async function przygotujLekcje(page: Page, temat: string) {
  await page.goto('/lekcje/nowa')
  await page.getByLabel(/Pojedyncza lekcja, bez kursu/).check()
  await page.getByRole('button', { name: 'Dalej: materiały' }).click()
  await page.getByRole('button', { name: 'Pomiń: bez materiałów' }).click()
  await page.getByLabel('Język nauczany').selectOption('EN')
  await page.getByLabel('Poziom').selectOption('B1')
  await page.getByLabel('Temat').fill(temat)
  await page.getByRole('button', { name: 'Przygotuj lekcję' }).click()
  await expect(page.getByRole('heading', { name: 'Cele lekcji' })).toBeVisible({ timeout: 20_000 })
}
