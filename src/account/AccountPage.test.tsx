import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, me, mockApi, usage } from '../test/api'
import { renderRoute } from '../test/render'

afterEach(() => vi.unstubAllGlobals())

describe('konto i biblioteka', () => {
  it('account shows plan limits and a disabled plan change', async () => {
    mockApi({ 'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage) })
    renderRoute('/konto')
    expect(await screen.findByText('ewa@szkola.pl')).toBeInTheDocument()
    expect(screen.getByText('Standard')).toBeInTheDocument()
    expect(screen.getByText('15 stron')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Zmień plan/ })).toBeDisabled()
  })

  it('library explains what is coming', async () => {
    mockApi({ 'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage) })
    renderRoute('/biblioteka')
    expect(await screen.findByRole('heading', { name: 'Biblioteka lekcji' })).toBeInTheDocument()
    expect(screen.getByText(/nie zużyje limitu/)).toBeInTheDocument()
  })
})
