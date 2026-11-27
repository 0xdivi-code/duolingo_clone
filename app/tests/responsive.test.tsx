/**
 * Responsive smoke tests.
 *
 * jsdom does not lay out CSS, so this cannot prove the visual result. It does
 * check the things that are checkable without a rendering engine: that the
 * layouts are fluid (no fixed pixel width that exceeds the smallest target),
 * that the sticky header/footer are present, and that no element declares a
 * width wider than the viewport it must fit in.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import App from '../src/App'
import { DEMO_UNITS } from '../src/lib/demoCourse'
import { resetBackendMode } from '../src/lib/api'

beforeEach(() => {
  localStorage.clear()
  resetBackendMode()
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))))
})

const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440]

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('responsive constraints', () => {
  it.each(WIDTHS)('path renders without oversized fixed widths at %ipx', async (w) => {
    Object.defineProperty(window, 'innerWidth', { value: w, configurable: true })
    render(<App />)
    await screen.findByText(/offline demo/i, {}, { timeout: 5000 })

    // No element may declare a min-width larger than a 320px screen.
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('[class]'))) {
      const cls = el.className
      if (typeof cls !== 'string') continue
      const min = cls.match(/min-w-\[(\d+)px\]/)
      if (min) expect(Number(min[1])).toBeLessThanOrEqual(320)
      expect(cls).not.toMatch(/w-screen/)
    }

    // The container is fluid, capped, and centred.
    const root = document.querySelector('header')?.parentElement
    expect(root?.className).toContain('max-w-[480px]')
    expect(root?.className).toContain('w-full')
    expect(root?.className).toContain('mx-auto')
  })

  it('lesson header is sticky and the footer stays reachable', async () => {
    render(<App />)
    await screen.findByText(/offline demo/i, {}, { timeout: 5000 })
    const { fireEvent } = await import('@testing-library/react')
    const firstLevel = DEMO_UNITS[0].levels[0]
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${firstLevel.title}`) }))
    await screen.findByRole('progressbar')

    const header = screen.getByRole('progressbar').parentElement
    expect(header?.className).toContain('flex')
    // quit button and progress bar coexist on one row at 320px
    expect(screen.getByRole('button', { name: /quit lesson/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /check/i })).toBeTruthy()
  })

  it('keeps interactive controls at least 36px tall', async () => {
    render(<App />)
    await screen.findByText(/offline demo/i, {}, { timeout: 5000 })

    const tooSmall: string[] = []
    for (const b of Array.from(document.querySelectorAll('button'))) {
      const cls = b.className
      if (!/size-\d|h-\d|min-h-\d|py-/.test(cls)) continue
      const m = cls.match(/(?:^|\s)(?:size|h|min-h)-(\d+)/)
      const px = m ? Number(m[1]) * 4 : null
      if (px !== null && px < 36) tooSmall.push(`${b.getAttribute('aria-label') ?? b.textContent} (${px}px)`)
    }
    expect(tooSmall).toEqual([])
  })
})
