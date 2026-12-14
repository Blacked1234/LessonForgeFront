import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { byFullText, json, me, mockApi, problem, usage, type Handler } from '../test/api'
import { renderRoute } from '../test/render'

const course = { id: 'c1', name: 'B1 wtorki, dorośli', language: 'EN', cefrLevel: 'B1', learnerGoal: { kind: 'TRAVEL' }, lessonCount: 6, lastLessonNo: 6, defaultDurationMin: 60, nextLessonNo: 7, dueNextCount: 2, pendingFeedback: false, lastLessonId: 'l6', createdAt: '2026-10-01T10:00:00Z' }
const pdf = { id: 'm1', originalName: 'English File B1.pdf', mimeType: 'application/pdf', sizeBytes: 1000, pageCount: 120, createdAt: '2026-12-08T10:00:00Z', expiresAt: '2027-01-07T10:00:00Z' }
const due = { nextLessonNo: 7, items: [{ id: 'r1', kind: 'VOCAB', text: 'hostel', step: 0, dueLessonNo: 7, mastered: false, lastResult: 'NONE' }, { id: 'r2', kind: 'VOCAB', text: 'delay', step: 0, dueLessonNo: 7, mastered: false, lastResult: 'NONE' }] }

function api(overrides: Record<string, Response | Handler> = {}) {
  return mockApi({
    'GET /api/me': json(200, me),
    'GET /api/me/usage': json(200, usage),
    'GET /api/courses': json(200, [course]),
    'GET /api/courses/c1/review-items': json(200, due),
    'GET /api/courses/c1': json(200, { ...course, audience: { ageGroup: 'ADULTS', groupSize: 8, mode: 'IN_PERSON', oneToOne: false }, lessons: [] }),
    'GET /api/materials': json(200, [pdf]),
    'POST /api/materials/selection-check': ({ body }) => {
      const items = (body as { items: Array<{ pageFrom?: number; pageTo?: number }> }).items
      const pages = items.reduce((n, i) => n + (i.pageFrom && i.pageTo ? i.pageTo - i.pageFrom + 1 : 120), 0)
      return pages > 15 ? problem(422, 'TOO_MANY_PAGES', `Wybrano ${pages} stron. W tym planie maksymalnie 15 na lekcję.`)
        : json(200, { files: items.length, pages, filesLimit: 6, pagesLimit: 15 })
    },
    'POST /api/materials/analyze': json(200, { topic: 'Have you ever…? Doświadczenia z podróży', grammar: ['present perfect'], vocabulary: ['been', 'gone'] }),
    'POST /api/lessons': json(202, { id: 'l7', status: 'QUEUED' }),
    ...overrides,
  })
}

beforeEach(() => sessionStorage.clear())
afterEach(() => vi.unstubAllGlobals())

async function toMaterials(path = '/lekcje/nowa?kurs=c1') {
  const r = renderRoute(path)
  await screen.findByRole('heading', { name: 'Z czego przygotować lekcję?' })
  return r
}

describe('kreator nowej lekcji', () => {
  it('starts from step 1 with the teacher courses and the plan sheet fills in', async () => {
    api()
    const { user } = renderRoute('/lekcje/nowa')
    expect(await screen.findByRole('heading', { name: 'Dla której grupy przygotowujesz lekcję?' })).toBeInTheDocument()
    await user.click(await screen.findByRole('radio', { name: /B1 wtorki, dorośli/ }))
    const sheet = screen.getByRole('complementary', { name: 'Plan lekcji' })
    expect(await within(sheet).findByText('B1 wtorki, dorośli, lekcja 7')).toBeInTheDocument()
    expect(await within(sheet).findByText('hostel')).toBeInTheDocument()
    expect(within(sheet).getByText('+ praca domowa z lekcji 6')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Dalej: materiały' }))
    expect(await screen.findByRole('heading', { name: 'Z czego przygotować lekcję?' })).toBeInTheDocument()
  })

  it('opening with ?kurs= skips straight to materials', async () => {
    api()
    await toMaterials()
  })

  it('selecting a page range updates the counter and too many pages blocks the next step', async () => {
    api()
    const { user } = await toMaterials()
    await user.click(await screen.findByRole('button', { name: 'Dodaj English File B1.pdf' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wybrano 120 stron')
    expect(screen.getByRole('button', { name: 'Dalej: zajęcia' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Strona 3' }))
    await user.click(screen.getByRole('button', { name: 'Strona 6' }))
    expect(await screen.findByText(byFullText('Strony: 4 z 15'))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dalej: zajęcia' })).toBeEnabled()
  })

  it('loads page thumbnails of a long PDF ten at a time', async () => {
    api()
    const { user } = await toMaterials()
    await user.click(await screen.findByRole('button', { name: 'Dodaj English File B1.pdf' }))
    const thumbs = () => screen.getAllByRole('img', { name: /^Miniatura strony/ })
    expect(thumbs()).toHaveLength(10)
    expect(thumbs()[0]).toHaveAttribute('src', '/api/materials/m1/pages/1/thumbnail')
    await user.click(screen.getByRole('button', { name: 'Pokaż kolejne strony' }))
    expect(thumbs()).toHaveLength(20)
  })

  it('uploads a file and shows a rejection next to it', async () => {
    api({ 'POST /api/materials': problem(422, 'PDF_PASSWORD_PROTECTED', 'Ten PDF jest chroniony hasłem.') })
    const { user } = await toMaterials()
    await user.upload(screen.getByLabelText(/wybierz z komputera/), new File(['%PDF'], 'zaszyfrowany.pdf', { type: 'application/pdf' }))
    expect(await screen.findByText('zaszyfrowany.pdf: Ten PDF jest chroniony hasłem.')).toBeInTheDocument()
  })

  it('keeps every file when several are uploaded at once', async () => {
    let n = 0
    const list: unknown[] = []
    api({
      'GET /api/materials': () => json(200, list),
      'POST /api/materials': () => { const m = { ...pdf, id: `u${++n}`, originalName: `strona-${n}.pdf`, pageCount: 1 }; list.push(m); return json(201, m) },
      'POST /api/materials/selection-check': ({ body }) => { const k = (body as { items: unknown[] }).items.length; return json(200, { files: k, pages: k, filesLimit: 6, pagesLimit: 15 }) },
    })
    const { user } = await toMaterials()
    await user.upload(screen.getByLabelText(/wybierz z komputera/), [1, 2, 3].map((i) => new File(['%PDF'], `strona-${i}.pdf`, { type: 'application/pdf' })))
    expect(await screen.findByText(byFullText('Pliki: 3 z 6'))).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'usuń' })).toHaveLength(3)
  })

  it('a suggestion arriving late does not overwrite what the teacher already typed', async () => {
    let answer: (r: Response) => void = () => {}
    api({ 'POST /api/materials/analyze': () => new Promise<Response>((r) => { answer = r }) })
    const { user } = await toMaterials()
    await user.click(await screen.findByRole('button', { name: 'Dodaj English File B1.pdf' }))
    await user.click(screen.getByRole('button', { name: 'Strona 3' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Dalej: zajęcia' })).toBeEnabled())
    await user.click(screen.getByRole('button', { name: 'Dalej: zajęcia' }))
    await user.type(await screen.findByLabelText('Temat'), 'Mój temat')
    answer(json(200, { topic: 'Temat z materiałów', grammar: ['present perfect'], vocabulary: ['been'] }))
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Gramatyka' })).toHaveValue('present perfect'))
    expect(screen.getByLabelText('Temat')).toHaveValue('Mój temat')
  })

  it('choosing an existing course after "Nowy kurs" closes the new course form', async () => {
    api()
    const { user } = renderRoute('/lekcje/nowa')
    await user.click(await screen.findByRole('radio', { name: /Nowy kurs/ }))
    await user.click(screen.getByRole('radio', { name: /B1 wtorki, dorośli/ }))
    expect(screen.queryByLabelText('Nazwa kursu')).not.toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /B1 wtorki, dorośli/ })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Dalej: materiały' })).toBeEnabled()
  })

  it('grammar suggestions with commas inside stay whole when the lesson is sent', async () => {
    const grammar = ['Present Perfect: have/has + past participle, doświadczenia', 'Past Simple z datą, np. in 2019']
    const calls = api({ 'POST /api/materials/analyze': json(200, { topic: 'Podróże', grammar, vocabulary: ['been', 'gone'] }) })
    const { user } = await toMaterials()
    await user.click(await screen.findByRole('button', { name: 'Dodaj English File B1.pdf' }))
    await user.click(screen.getByRole('button', { name: 'Strona 3' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Dalej: zajęcia' })).toBeEnabled())
    await user.click(screen.getByRole('button', { name: 'Dalej: zajęcia' }))
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Gramatyka' })).toHaveValue(grammar.join('; ')))
    await user.click(screen.getByRole('button', { name: 'Przygotuj lekcję' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.path === '/api/lessons')?.body).toMatchObject({ grammarFocus: grammar, vocabFocus: ['been', 'gone'] }))
  })

  it('a rejected field is shown next to that field', async () => {
    api({ 'POST /api/lessons': problem(400, 'VALIDATION_FAILED', 'Popraw zaznaczone pola.', { errors: { grammarFocus: 'size must be between 0 and 10' } }) })
    const { user } = await toMaterials()
    await user.click(screen.getByRole('button', { name: 'Pomiń: bez materiałów' }))
    await user.click(await screen.findByRole('button', { name: 'Przygotuj lekcję' }))
    expect(await screen.findByText('Najwyżej 10 struktur gramatycznych.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Gramatyka' })).toHaveAttribute('aria-invalid', 'true')
  })

  it('fills topic, grammar and vocabulary from the materials and does not block when that fails', async () => {
    api()
    const { user } = await toMaterials()
    await user.click(await screen.findByRole('button', { name: 'Dodaj English File B1.pdf' }))
    await user.click(screen.getByRole('button', { name: 'Strona 3' }))
    await screen.findByText(byFullText('Strony: 1 z 15'))
    await user.click(screen.getByRole('button', { name: 'Dalej: zajęcia' }))
    expect(await screen.findByDisplayValue('Have you ever…? Doświadczenia z podróży')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Gramatyka' })).toHaveValue('present perfect')
    expect(screen.getByRole('textbox', { name: 'Słownictwo' })).toHaveValue('been, gone')
  })

  it('empty suggestion fields stay editable when analysis fails', async () => {
    api({ 'POST /api/materials/analyze': problem(503, 'AI_UNAVAILABLE', 'Podpowiedzi są chwilowo niedostępne.') })
    const { user } = await toMaterials()
    await user.click(await screen.findByRole('button', { name: 'Dodaj English File B1.pdf' }))
    await user.click(screen.getByRole('button', { name: 'Strona 3' }))
    await screen.findByText(byFullText('Strony: 1 z 15'))
    await user.click(screen.getByRole('button', { name: 'Dalej: zajęcia' }))
    expect(await screen.findByText(/Podpowiedzi są chwilowo niedostępne/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Temat' })).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Przygotuj lekcję' })).toBeEnabled()
  })

  it('a double click creates exactly one lesson and opens it', async () => {
    const calls = api()
    const { user, router } = await toMaterials()
    await user.click(screen.getByRole('button', { name: 'Pomiń: bez materiałów' }))
    const submit = await screen.findByRole('button', { name: 'Przygotuj lekcję' })
    expect(screen.getByText('Zużyje 1 z 5 pozostałych lekcji')).toBeInTheDocument()
    await user.dblClick(submit)
    await waitFor(() => expect(router.state.location.pathname).toBe('/lekcje/l7'))
    const posts = calls.filter((c) => c.method === 'POST' && c.path === '/api/lessons')
    expect(posts).toHaveLength(1)
    expect(posts[0].body).toMatchObject({ courseId: 'c1', language: 'EN', cefrLevel: 'B1', durationMin: 60, scriptLanguage: 'PL', materials: [] })
  })

  it('a single lesson asks for language, level and group and sends them', async () => {
    const calls = api()
    const { user } = renderRoute('/lekcje/nowa')
    await user.click(await screen.findByRole('radio', { name: /Pojedyncza lekcja, bez kursu/ }))
    await user.click(screen.getByRole('button', { name: 'Dalej: materiały' }))
    await user.click(await screen.findByRole('button', { name: 'Pomiń: bez materiałów' }))
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Język nauczany' }), 'DE')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Poziom' }), 'A2')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Grupa' }), 'TEENS')
    await user.clear(screen.getByRole('spinbutton', { name: 'Liczba osób' }))
    await user.type(screen.getByRole('spinbutton', { name: 'Liczba osób' }), '12')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Forma' }), 'ONLINE')
    expect(within(screen.getByRole('complementary', { name: 'Plan lekcji' })).getByText('młodzież, 12 os., online')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Przygotuj lekcję' }))
    await waitFor(() => expect(calls.some((c) => c.path === '/api/lessons' && c.method === 'POST')).toBe(true))
    expect(calls.find((c) => c.path === '/api/lessons' && c.method === 'POST')!.body).toMatchObject({
      courseId: null, language: 'DE', cefrLevel: 'A2', audience: { ageGroup: 'TEENS', groupSize: 12, mode: 'ONLINE', oneToOne: false },
    })
  })

  it('no quota left disables the button and says when the next lesson is possible', async () => {
    api({ 'GET /api/me/usage': json(200, { ...usage, lessons: { used: 8, limit: 8, nextSlotAt: '2026-12-14T09:00:00Z' } }) })
    const { user } = await toMaterials()
    await user.click(screen.getByRole('button', { name: 'Pomiń: bez materiałów' }))
    expect(await screen.findByRole('button', { name: 'Przygotuj lekcję' })).toBeDisabled()
    expect(screen.getByText(/Kolejną lekcję przygotujesz od 14 grudnia 2026/)).toBeInTheDocument()
  })
})
