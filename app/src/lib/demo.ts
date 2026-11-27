/**
 * Local fallback used ONLY when Supabase is unreachable from the current
 * origin (e.g. this sandbox blocks outbound TLS to *.supabase.co). It mirrors
 * the server rules in `public.submit_answer` / `finish_lesson` so the UI can be
 * demonstrated end to end without network access.
 *
 * This is NOT a security boundary. With Supabase reachable, every grading and
 * progression decision happens in Postgres; nothing here is consulted.
 */

export interface DemoStats {
  total_xp: number
  gems: number
  hearts: number
  hearts_updated_at: number
  current_streak: number
  longest_streak: number
  last_active_on: string | null
}

const KEY = 'lingo-demo-v1'

interface DemoState {
  stats: DemoStats
  completed: string[]
  dailyXp: Record<string, number>
}

const fresh = (): DemoState => ({
  stats: {
    total_xp: 0,
    gems: 500,
    hearts: 5,
    hearts_updated_at: Date.now(),
    current_streak: 0,
    longest_streak: 0,
    last_active_on: null,
  },
  completed: [],
  dailyXp: {},
})

function read(): DemoState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh()
    const parsed = JSON.parse(raw) as DemoState
    return { ...fresh(), ...parsed }
  } catch {
    return fresh()
  }
}

function write(s: DemoState) {
  localStorage.setItem(KEY, JSON.stringify(s))
}

/** 1 heart per 4 hours, capped at 5 — same rule as the SQL helper. */
export function demoHearts(stats: DemoStats): number {
  const regen = Math.floor((Date.now() - stats.hearts_updated_at) / (4 * 60 * 60 * 1000))
  return Math.min(5, stats.hearts + Math.max(0, regen))
}

export const demo = {
  stats(): DemoStats {
    const s = read()
    const h = demoHearts(s.stats)
    if (h !== s.stats.hearts) {
      s.stats = { ...s.stats, hearts: h, hearts_updated_at: h >= 5 ? Date.now() : s.stats.hearts_updated_at }
      write(s)
    }
    return s.stats
  },

  completed(): Set<string> {
    return new Set(read().completed)
  },

  start(): { hearts: number } {
    const st = demo.stats()
    if (demoHearts(st) <= 0) throw new Error('You are out of hearts.')
    return { hearts: demoHearts(st) }
  },

  grade(isCorrect: boolean, expected: string | null) {
    const s = read()
    if (!isCorrect) {
      s.stats.hearts = Math.max(0, demoHearts(s.stats) - 1)
      s.stats.hearts_updated_at = Date.now()
      write(s)
    }
    return { correct: isCorrect, expected, hearts: demoHearts(s.stats) }
  },

  finish(levelId: string, xpReward: number, correct: number, mistakes: number) {
    const s = read()
    const today = new Date().toISOString().slice(0, 10)
    const xp = xpReward + (mistakes === 0 ? 5 : 0)
    const gems = mistakes === 0 ? 5 : 2

    // streak: same calendar-day rules as finish_lesson
    let streak = s.stats.current_streak
    const last = s.stats.last_active_on
    if (!last) streak = 1
    else if (last === today) streak = streak || 1
    else {
      const y = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)
      streak = last === y ? streak + 1 : 1
    }

    s.stats = {
      ...s.stats,
      total_xp: s.stats.total_xp + xp,
      gems: s.stats.gems + gems,
      current_streak: streak,
      longest_streak: Math.max(s.stats.longest_streak, streak),
      last_active_on: today,
    }
    if (!s.completed.includes(levelId)) s.completed.push(levelId)
    s.dailyXp[today] = (s.dailyXp[today] ?? 0) + xp
    write(s)

    return {
      xp_earned: xp,
      gems_earned: gems,
      correct,
      mistakes,
      streak,
      total_xp: s.stats.total_xp,
    }
  },

  reset() {
    localStorage.removeItem(KEY)
  },
}
