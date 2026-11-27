/**
 * Boots the app the way the browser does at the preview origin (offline) and
 * asserts the path actually renders — the closest check available without a
 * real rendering engine.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import App from '../src/App'
import { resetBackendMode } from '../src/lib/api'

beforeEach(() => {
  localStorage.clear()
  resetBackendMode()
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('blocked'))))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('preview boot', () => {
  it('paints the learning path, not a blank root', async () => {
    const { container } = render(<App />)
    await screen.findByText(/offline demo/i, {}, { timeout: 6000 })
    expect(container.innerHTML.length).toBeGreaterThan(500)
    // every unit header and the START bubble are present
    expect(screen.getByText('Unit 1')).toBeTruthy()
    expect(screen.getByText('START')).toBeTruthy()
    // lesson-count footer reflects the generated content
    expect(screen.getByText(/0 \/ \d+ lessons complete/i)).toBeTruthy()
  })

  it('has no hearts or gems anywhere in the rendered tree', async () => {
    const { container } = render(<App />)
    await screen.findByText(/offline demo/i, {}, { timeout: 6000 })
    const text = container.textContent ?? ''
    expect(text).not.toMatch(/hearts?/i)
    expect(text).not.toMatch(/gems?/i)
    expect(text).not.toMatch(/💎/)
    expect(text).not.toMatch(/❤/)
  })
})
