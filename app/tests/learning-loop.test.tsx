/**
 * End-to-end click-through of the learning loop in a real DOM (jsdom).
 *
 * This is not a unit test of helpers: it mounts <App />, forces offline demo
 * mode (the sandbox cannot reach supabase.co), and then drives the UI the way a
 * learner would — open a lesson, answer wrongly on purpose, retry, answer
 * correctly, finish, return to the path, and reload to prove persistence.
 *
 * Run: npm test
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import App from '../src/App'
import { DEMO_UNITS } from '../src/lib/demoCourse'

const LEVEL = DEMO_UNITS[0].levels[0]
const EXERCISES = LEVEL.exercises

// jsdom has no SpeechSynthesis; TranslateTiles guards for it but define a stub
// so the audio button is a no-op rather than a crash.
beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new Error('offline'))),
  )
  if (!('speechSynthesis' in window)) {
    Object.defineProperty(window, 'speechSynthesis', {
      value: { cancel: () => {}, speak: () => {} },
      configurable: true,
    })
  }
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** Read the answer key straight from the seeded plan (client never sees it). */
type Payload = {
  answer?: string[]
  correctId?: string
  pairs?: { id: string; left: string; right: string }[]
  options?: { id: string; text: string }[]
  source?: string
  answerText?: string
}

const keysFor = (id: string) => {
  const ex = EXERCISES.find((e) => e.id === id)
  if (!ex) throw new Error(`unknown exercise ${id}`)
  return ex.payload as Payload
}

/**
 * Answer the exercise at `index`. Several exercises in a lesson share a prompt
 * ("Translate this sentence"), so the position is authoritative — matching on
 * prompt text alone would read the wrong answer key.
 */
async function answerAt(index: number, opts: { wrong?: boolean } = {}) {
  const ex = EXERCISES[index]
  if (!ex) throw new Error(`no exercise at index ${index}`)
  const p = keysFor(ex.id)

  if (ex.type === 'translate_tiles' || ex.type === 'listen_type') {
    const words = opts.wrong ? [...(p.answer ?? [])].reverse() : (p.answer ?? [])!
    for (const w of words) {
      // Skip answer-strip buttons ("Remove X") and already-consumed bank tiles.
      const tile = screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.textContent?.trim() === w &&
            b.className.includes('tile') &&
            !b.className.includes('tile-used') &&
            !(b.getAttribute('aria-label') ?? '').startsWith('Remove'),
        )
      if (!tile) throw new Error(`tile "${w}" not found`)
      fireEvent.click(tile)
    }
    fireEvent.click(screen.getByRole('button', { name: /^check$/i }))
    return
  }

  if (ex.type === 'match_pairs') {
    for (const pair of p.pairs ?? []) {
      const buttons = () =>
        screen.getAllByRole('button').filter((b) => b.className.includes('tile'))
      fireEvent.click(buttons().find((b) => b.textContent?.trim() === pair.left)!)
      fireEvent.click(buttons().find((b) => b.textContent?.trim() === pair.right)!)
    }
    return
  }

  // choice types
  const opts2 = p.options ?? []
  const target = opts2.find((o) => o.id === p.correctId)
  const wrongOpt = opts2.find((o) => o.id !== p.correctId)
  const chosen = opts.wrong ? wrongOpt! : target!
  // select_image cards render an emoji before the label, so the accessible
  // text is "📕the book"; match on the label span rather than the whole node.
  const card = screen.getAllByRole('button').find((b) => {
    if (!b.className.includes('tile')) return false
    const spans = b.querySelectorAll('span')
    if (spans.length > 0) return spans[spans.length - 1].textContent?.trim() === chosen.text
    return b.textContent?.trim() === chosen.text
  })
  if (!card) throw new Error(`option "${chosen.text}" not found`)
  fireEvent.click(card)
}

describe('learning loop (offline demo mode)', () => {
  it('plays a full lesson with a deliberate mistake and unlimited retry', async () => {
    render(<App />)

    // 1. the path loads and is clearly marked as offline
    await screen.findByText(/offline demo/i, {}, { timeout: 5000 })
    expect(screen.getByText(/not signed in/i)).toBeTruthy()

    // 2. the first lesson is available and the second is locked
    const start = await screen.findByText('START')
    expect(start).toBeTruthy()
    const firstNode = screen.getByRole('button', { name: new RegExp(`^${LEVEL.title}`) })
    expect(firstNode.getAttribute('aria-disabled')).toBe('false')

    const nextLevel = DEMO_UNITS[0].levels[1]
    const lockedNode = screen.getByRole('button', { name: new RegExp(`^${nextLevel.title}`) })
    expect(lockedNode.getAttribute('aria-disabled')).toBe('true')

    // 3. open the lesson
    fireEvent.click(firstNode)
    await screen.findByText(EXERCISES[0].prompt, {}, { timeout: 5000 })

    const total = EXERCISES.length

    // 4. first exercise: answer WRONG on purpose
    await answerAt(0, { wrong: true })
    const feedback = await screen.findByText(/correct solution:/i, {}, { timeout: 5000 })
    expect(feedback).toBeTruthy()
    // no penalty language, and a retry is offered
    expect(screen.queryByText(/hearts/i)).toBeNull()
    expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy()

    // 5. retry the same exercise twice more: still allowed, still no penalty
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole('button', { name: /try again/i }))
      await waitFor(() => expect(screen.queryByText(/correct solution:/i)).toBeNull())
      await answerAt(0, { wrong: true })
      await screen.findByText(/correct solution:/i, {}, { timeout: 5000 })
    }

    // 6. now answer it correctly and continue
    fireEvent.click(screen.getByRole('button', { name: /try again/i }))
    await waitFor(() => expect(screen.queryByText(/correct solution:/i)).toBeNull())
    await answerAt(0)
    await screen.findByText(/nicely done!/i, {}, { timeout: 5000 })
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))

    // 7. empty answers on the rest
    for (let i = 1; i < total; i++) {
      await answerAt(i)
      await screen.findByText(/nicely done!/i, {}, { timeout: 5000 })
      const label = i === total - 1 ? /finish/i : /continue/i
      fireEvent.click(screen.getByRole('button', { name: label }))
    }

    // 8. summary awards XP and reports completion
    await screen.findByText(/lesson complete/i, {}, { timeout: 5000 })
    const xpTile = screen.getByText(/xp earned/i).parentElement!
    expect(within(xpTile).getByText(/^\+\d+$/)).toBeTruthy()

    // 9. back to the path: lesson marked done, next level unlocked
    fireEvent.click(screen.getByRole('button', { name: /back to path/i }))
    await screen.findByText(/offline demo/i, {}, { timeout: 5000 })
    await waitFor(() => {
      const node = screen.getByRole('button', { name: new RegExp(`^${nextLevel.title}`) })
      expect(node.getAttribute('aria-disabled')).toBe('false')
    })

    // 10. persistence: remount with the same localStorage
    cleanup()
    render(<App />)
    await screen.findByText(/offline demo/i, {}, { timeout: 5000 })
    const stored = JSON.parse(localStorage.getItem('lingo-demo-v2') ?? '{}')
    expect(stored.totalXp).toBeGreaterThan(0)
    expect(Object.keys(stored.completed)).toContain(LEVEL.id)
    expect(stored.currentStreak).toBe(1)

    // the completed lesson is still done and the next one still unlocked
    const replay = screen.getByRole('button', { name: new RegExp(`^${LEVEL.title}.*replay`) })
    expect(replay).toBeTruthy()
  }, 30000)
})
