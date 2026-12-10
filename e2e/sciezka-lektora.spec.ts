import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { zarejestruj } from './lektor'
import { makePdf } from './makePdf'

test('od rejestracji do oceny po zajęciach', async ({ page }) => {
  await zarejestruj(page)

  // kurs na 60 minut
  await page.getByRole('link', { name: 'Załóż kurs' }).click()
  await page.getByLabel('Nazwa kursu').fill('B1 wtorki, dorośli')
  await page.getByLabel('Potrzeby i cele kursantów').selectOption('TRAVEL')
  await page.getByRole('button', { name: 'Zapisz kurs' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'B1 wtorki, dorośli' })).toBeVisible()

  // materiały: strony 1–2 z trzystronicowego PDF
  await page.getByRole('link', { name: 'Przygotuj lekcję 1' }).click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'unit5.pdf', mimeType: 'application/pdf', buffer: makePdf(['Unit 5 Travel stories', 'Exercise 1', 'Exercise 2']),
  })
  await page.getByRole('button', { name: 'Strona 1' }).click()
  await page.getByRole('button', { name: 'Strona 2' }).click()
  await expect(page.getByText(/wybrane 1–2/)).toBeVisible()
  await expect(page.getByText('Strony: 2 z 5')).toBeVisible()
  await page.getByRole('button', { name: 'Dalej: zajęcia' }).click()
  await expect(page.getByLabel('Temat')).toHaveValue(/Have you ever/) // podpowiedź z materiałów
  await page.getByRole('button', { name: 'Przygotuj lekcję' }).click()
  await expect(page.getByRole('heading', { name: 'Cele lekcji' })).toBeVisible({ timeout: 20_000 })

  // edycja etapu zostaje po odświeżeniu strony
  const warmUp = page.locator('#etap-WARM_UP')
  await warmUp.getByRole('button', { name: 'Edytuj' }).click()
  await warmUp.getByLabel('Tytuł etapu').fill('Moja rozgrzewka')
  await warmUp.getByRole('button', { name: 'Zapisz etap' }).click()
  await expect(warmUp.getByRole('heading', { name: 'Moja rozgrzewka' })).toBeVisible()
  await page.reload()
  await expect(warmUp.getByRole('heading', { name: 'Moja rozgrzewka' })).toBeVisible()

  // poprawka etapu z uwagą
  const production = page.locator('#etap-PRODUCTION')
  await production.getByRole('button', { name: 'Wygeneruj od nowa' }).click()
  await page.getByLabel('Co zmienić?').fill('bez chodzenia po sali')
  await page.getByRole('button', { name: 'Przygotuj nową wersję' }).click()
  await expect(production.getByRole('heading', { name: /Nowa wersja:/ })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('Poprawki: 1 z 3')).toBeVisible()
  await expect(warmUp.getByRole('heading', { name: 'Moja rozgrzewka' })).toBeVisible()

  // trzy wydruki
  for (const name of ['Skrypt lektora', 'Karta ucznia', 'Klucz']) {
    await page.getByRole('button', { name: /Drukuj/ }).click()
    const download = page.waitForEvent('download')
    await page.getByRole('menuitem', { name }).click()
    const file = readFileSync(await (await download).path())
    expect(file.subarray(0, 4).toString(), name).toBe('%PDF')
  }

  // kurs: ostatnie zajęcia i ocena
  await page.getByRole('link', { name: 'Kursy' }).first().click()
  await page.getByRole('link', { name: 'B1 wtorki, dorośli' }).click()
  await expect(page.getByRole('region', { name: 'Ostatnie zajęcia' })).toContainText('lekcja 1')
  const feedback = page.getByRole('region', { name: 'Po lekcji 1: jak poszło?' })
  await feedback.getByRole('radio', { name: /kłopot/ }).first().click()
  await feedback.getByRole('button', { name: 'Zapisz' }).click()
  await expect(feedback.getByText(/Zapisano\./)).toBeVisible()

  // pulpit już nie przypomina o ocenie
  await page.getByRole('link', { name: 'Pulpit', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Lekcja 2' })).toBeVisible()
  await expect(page.getByText(/zaznacz, co sprawiało kłopot/)).toBeHidden()
})
