import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LessonContent } from '../../api/types'
import { createQueryClient } from '../../app/queryClient'
import { json, mockApi } from '../../test/api'
import { lessonResponse, sampleContent } from '../../test/lesson'
import { useLessonDraft } from './useLessonDraft'

afterEach(() => vi.unstubAllGlobals())
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>

describe('bufor edycji lekcji', () => {
  it('an open stage edit survives a regenerated stage arriving from the server, and saving sends both', async () => {
    const calls = mockApi({ 'PATCH /api/lessons/l7': ({ body }) => json(200, lessonResponse({ content: (body as { content: LessonContent }).content })) })
    const { result } = renderHook(() => useLessonDraft(lessonResponse()), { wrapper })
    act(() => result.current.startEdit('WARM_UP'))
    act(() => result.current.updateEdit('WARM_UP', { ...result.current.editing.WARM_UP!, title: 'Moja rozgrzewka' }))
    expect(result.current.dirty).toBe(true)
    const production = { ...sampleContent.stages[4], title: 'Nowa wersja produkcji' }
    act(() => result.current.applyServerSection('PRODUCTION', production))
    expect(result.current.editing.WARM_UP).toMatchObject({ title: 'Moja rozgrzewka' })

    await act(() => result.current.saveSection('WARM_UP'))
    const sent = (calls.find((c) => c.method === 'PATCH')!.body as { content: LessonContent }).content
    expect(sent.stages[0].title).toBe('Moja rozgrzewka')
    expect(sent.stages[4].title).toBe('Nowa wersja produkcji')
    await waitFor(() => expect(result.current.dirty).toBe(false))
  })

  it('cancel drops the buffer without saving', () => {
    mockApi({})
    const { result } = renderHook(() => useLessonDraft(lessonResponse()), { wrapper })
    act(() => result.current.startEdit('RESERVE_TASK'))
    expect(result.current.dirty).toBe(true)
    act(() => result.current.cancelEdit('RESERVE_TASK'))
    expect(result.current.dirty).toBe(false)
  })
})
