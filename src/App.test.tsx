import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import './styles/tokens.css'

describe('App', () => {
  it('renders and exposes the brand tokens', () => {
    render(<App />)
    expect(screen.getByText('LessonForge')).toBeInTheDocument()
    const root = getComputedStyle(document.documentElement)
    expect(root.getPropertyValue('--atrament').trim()).toBe('#2A3B8F')
    expect(root.getPropertyValue('--zakreslacz').trim()).toBe('#DDF247')
    expect(root.getPropertyValue('--karteczka').trim()).toBe('#F6A6C6')
  })
})
