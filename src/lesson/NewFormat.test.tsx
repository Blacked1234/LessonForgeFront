import { render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Block, LessonContent } from '../api/types'
import { json, me, mockApi, usage } from '../test/api'
import { exampleContent, lessonResponse, sampleContent } from '../test/lesson'
import { renderRoute } from '../test/render'
import { BlockView } from './HandoutBlocks'
import { RichText } from './RichText'

const lesson = lessonResponse({ courseId: null, lessonNo: null, content: exampleContent, audience: { ageGroup: 'ADULTS', groupSize: 1, mode: 'IN_PERSON', oneToOne: true } })
const api = (l = lesson) => mockApi({
  'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage), 'GET /api/courses': json(200, []),
  'GET /api/lessons/l7': json(200, l),
  'PATCH /api/lessons/l7': ({ body }) => json(200, { ...l, content: (body as { content: LessonContent }).content }),
})
beforeEach(() => vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} }))
afterEach(() => vi.unstubAllGlobals())

describe('lekcja w nowym formacie', () => {
  it('plan has short aims in the singular for one-to-one, bold key words, checks and cards', async () => {
    api()
    renderRoute('/lekcje/l7')
    expect(await screen.findByText('W czasie lekcji uczeń:')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Sprawdź, czy uczeń' })).toBeInTheDocument()
    expect(screen.getByText('Pokaż gestem').tagName).toBe('B')
    expect(screen.getByText('zgadywanka · zad. 2')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Karty do wycięcia' })).toBeInTheDocument()
    expect(document.body.textContent).not.toContain('**')
  })

  it('handout draws the blocks', async () => {
    api()
    const { user } = renderRoute('/lekcje/l7')
    await user.click(await screen.findByRole('radio', { name: 'Karta ucznia' }))
    expect(screen.getByRole('heading', { name: /3\. The coin game/ })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Country' })).toBeInTheDocument()
    expect(screen.getByText('START')).toBeInTheDocument()
    expect(screen.getAllByText('nurse')[0].tagName).toBe('MARK')
    expect(document.body.textContent).not.toContain('Bangkok')
  })

  it('a table cell can be corrected and the rest of the handout is kept', async () => {
    const calls = api()
    const { user } = renderRoute('/lekcje/l7')
    await user.click(await screen.findByRole('radio', { name: 'Karta ucznia' }))
    await user.click(screen.getByRole('button', { name: 'Edytuj kartę' }))
    const table = screen.getByRole('group', { name: 'Tabela, ćwiczenie 2' })
    const cell = within(table).getByRole('textbox', { name: 'Wiersz 1, kolumna 2' })
    await user.clear(cell)
    await user.type(cell, 'a doctor')
    await user.click(screen.getByRole('button', { name: 'Zapisz kartę' }))
    await waitFor(() => expect(calls.some((c) => c.method === 'PATCH')).toBe(true))
    const sent = (calls.find((c) => c.method === 'PATCH')!.body as { content: LessonContent }).content
    expect(sent.studentHandout.exercises[1].blocks[0].rows[0]).toEqual(['Marta (she)', 'a doctor', 'Kraków', 'Poland'])
    expect(sent.studentHandout.exercises[2]).toEqual(exampleContent.studentHandout.exercises[2])
    expect(sent.cards).toEqual(exampleContent.cards)
    expect(sent.format).toBe(2)
  })

  it('old lessons keep their detailed aims and have no new sections', async () => {
    api(lessonResponse({ courseId: null, content: sampleContent }))
    renderRoute('/lekcje/l7')
    await screen.findByRole('heading', { name: 'Cele lekcji' })
    expect(screen.getByText(/co najmniej 6 z 8 zdań/)).toBeInTheDocument()
    expect(screen.queryByText(/W czasie lekcji/)).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Karty do wycięcia' })).not.toBeInTheDocument()
  })
})

describe('klocki karty', () => {
  const show = (type: Block['type'], rows: string[][], headers: string[] = []) => render(<BlockView block={{ type, headers, rows }} />)

  it('the board snakes: the second row runs backwards', () => {
    const { container } = show('BOARD_GAME', Array.from({ length: 8 }, (_, i) => [`pole ${i + 1}`]))
    expect([...container.querySelectorAll('b')].map((b) => b.textContent)).toEqual(['START', '2', '3', '4', 'FINISH', '7', '6', '5'])
  })

  it('matching and word bank show every entry', () => {
    show('MATCHING', [['a cup of', 'bread'], ['a slice of', 'tea']])
    show('WORD_BANK', [['milk', 'eggs']])
    for (const t of ['a cup of', 'tea', 'milk', 'eggs']) expect(screen.getByText(t)).toBeInTheDocument()
  })

  it('markup never becomes html', () => {
    const { container } = render(<RichText text={'<img src=x> **bold** He ____ a pilot.'} />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('b')?.textContent).toBe('bold')
    expect(screen.getByRole('img', { name: 'luka' })).toBeInTheDocument()
  })
})
