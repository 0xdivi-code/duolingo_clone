/**
 * Mode selection: the app must never pretend to be signed in when it is not,
 * and must not fall into demo mode while a real backend is answering.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import App from '../src/App'
import { resetBackendMode } from '../src/lib/api'

// api.ts memoises the resolved mode at module scope, so a previous test (or a
// reconnect attempt) can leave it pinned. Each case starts from a clean probe.
beforeEach(() => {
  localStorage.clear()
  resetBackendMode()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('offline', () => {
  it('enters demo mode and says it is not signed in', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))))
    render(<App />)

    await screen.findByText(/offline demo/i, {}, { timeout: 6000 })
    expect(screen.getByText(/you are not signed in/i)).toBeTruthy()
    // no fake account chrome: the auth form is not shown in demo mode
    expect(screen.queryByLabelText(/email/i)).toBeNull()
  })

  it('never bills demo mode as synced', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))))
    render(<App />)
    await screen.findByText(/offline demo/i, {}, { timeout: 6000 })
    expect(screen.getByText(/saved in this browser only/i)).toBeTruthy()
    expect(screen.queryByText(/synced/i)).toBeNull()
  })
})

describe('reachable backend, no session', () => {
  it('shows the real sign-in form rather than demo mode', async () => {
    // probe succeeds, auth endpoints return "no session"
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/rest/v1/courses')) {
          return Promise.resolve(new Response('[]', { status: 200 }))
        }
        return Promise.resolve(new Response('{}', { status: 200 }))
      }),
    )
    render(<App />)

    // the mode-switch buttons are "Sign in" / "Create account"
    await waitFor(() => {
      const names = screen.getAllByRole('button').map((b) => b.textContent?.trim())
      expect(names).toContain('Create account')
    }, { timeout: 6000 })
    expect(document.querySelector('input[type="email"]')).toBeTruthy()
    expect(document.querySelector('input[type="password"]')).toBeTruthy()
    expect(screen.queryByText(/offline demo/i)).toBeNull()
    const buttons = screen.getAllByRole('button').map((b) => b.textContent?.trim())
    expect(buttons.filter((n) => n === 'Sign in').length).toBeGreaterThan(0)
  })
})
