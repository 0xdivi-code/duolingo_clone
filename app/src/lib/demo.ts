/**
 * Offline demo store.
 *
 * Used only when the Supabase REST endpoint is unreachable from the current
 * origin. It is a local stand-in, not a security boundary: every rule here
 * mirrors public.submit_answer / public.finish_lesson so the demo behaves the
 * same as the real backend.
 *
 * Progress lives in localStorage under a key that is separate from anything
 * auth-related, so demo data can never be written into a signed-in account's
 * rows (those are only ever written by the RPCs in Postgres).
 */
import { DEMO_UNITS, type DemoExercise } from './demoCourse'
import type { AnswerPayload, GradeResult, FinishResult } from './types'

const STORAGE_KEY = 'lingo-demo-v2'
const LEGACY_KEY = 'lingo-demo-v1'

export interface DemoLevelProgress {
  completedAt: string
  bestScore: number
  sessions: number
}

export interface DemoState {
  totalXp: number
  currentStreak: number
  longestStreak: number
  lastActiveOn: string | null
  completed: Record<string, DemoLevelProgress>
  dailyXp: Record<string, number>
}

const empty = (): DemoState => ({
  totalXp: 0,
  currentStreak: 0,
  longestStreak: 0,
  lastActiveOn: null,
  completed: {},
  dailyXp: {},
})

const today = () => new Date().toISOString().slice(0, 10)
const yesterday = () => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)

function migrateLegacy(): DemoState {
  const next = empty()
  try {
    const raw = localStorage.getItem(LEGACY_KEY)
    if (!raw) return next
    const old = JSON.parse(raw) as {
      stats?: { total_xp?: number; current_streak?: number; longest_streak?: number; last_active_on?: string | null }
      completed?: string[]
    }
    next.totalXp = old.stats?.total_xp ?? 0
    next.currentStreak = old.stats?.current_streak ?? 0
    next.longestStreak = old.stats?.longest_streak ?? 0
    next.lastActiveOn = old.stats?.last_active_on ?? null
    for (const id of old.completed ?? []) {
      next.completed[id] = { completedAt: new Date().toISOString(), bestScore: 0, sessions: 1 }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    localStorage.removeItem(LEGACY_KEY)
  } catch {
    /* corrupt legacy payload: start clean rather than break the app */
  }
  return next
}

function read(): DemoState {
  if (typeof localStorage === 'undefined') return empty()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return migrateLegacy()
    const parsed = JSON.parse(raw) as Partial<DemoState>
    return {
      ...empty(),
      ...parsed,
      completed: parsed.completed ?? {},
      dailyXp: parsed.dailyXp ?? {},
    }
  } catch {
    return empty()
  }
}

function write(state: DemoState) {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* quota or private mode: progress stays in memory for this session */
  }
}

// ---------------------------------------------------------------------------
// Content lookup
// ---------------------------------------------------------------------------

export function demoLevels() {
  return DEMO_UNITS.flatMap((u) => u.levels)
}

export function findDemoLevel(levelId: string) {
  for (const u of DEMO_UNITS) for (const l of u.levels) if (l.id === levelId) return l
  return null
}

export function findDemoExercise(levelId: string, exerciseId: string): DemoExercise | null {
  const level = findDemoLevel(levelId)
  return level?.exercises.find((e) => e.id === exerciseId) ?? null
}

// ---------------------------------------------------------------------------
// Grading — same rules as public.submit_answer
// ---------------------------------------------------------------------------

type AnswerKeys = {
  answer?: string[]
  answerText?: string
  correctId?: string
  correctText?: string
  pairs?: { id: string }[]
}

export function gradeDemo(exercise: DemoExercise, answer: AnswerPayload): GradeResult {
  const keys = exercise.payload as AnswerKeys

  if (exercise.type === 'translate_tiles' || exercise.type === 'listen_type') {
    const tokens = (answer as { tokens: string[] }).tokens ?? []
    const correct =
      tokens.length === (keys.answer?.length ?? 0) &&
      tokens.every((t, i) => t === keys.answer?.[i])
    return { correct, expected: keys.answerText ?? null }
  }

  if (exercise.type === 'match_pairs') {
    const given = (answer as { pairs: { id: string }[] }).pairs ?? []
    const expectedIds = new Set((keys.pairs ?? []).map((p) => p.id))
    const correct =
      given.length === expectedIds.size &&
      given.every((p) => expectedIds.has(p.id)) &&
      new Set(given.map((p) => p.id)).size === given.length
    return { correct, expected: null }
  }

  const optionId = (answer as { optionId: string }).optionId
  return { correct: optionId === keys.correctId, expected: keys.correctText ?? null }
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const demo = {
  read,

  reset() {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(LEGACY_KEY)
  },

  /**
   * XP and completion. Mirrors public.finish_lesson:
   *  - every exercise must have been attempted at least once
   *  - first completion pays base + flawless bonus
   *  - a replay pays a flat 5 practice XP
   */
  finish(args: {
    levelId: string
    xpReward: number
    correct: number
    mistakes: number
    attempted: number
    total: number
  }): FinishResult {
    const { levelId, xpReward, correct, mistakes, attempted, total } = args

    if (total > 0 && attempted < total) {
      throw new Error('lesson_incomplete')
    }

    const state = read()
    const existing = state.completed[levelId]
    const practice = Boolean(existing)
    const bonus = mistakes === 0 ? 5 : 0
    const xp = practice ? 5 : xpReward + bonus
    const score =
      total === 0 ? 100 : Math.max(0, Math.round((100 * Math.min(correct, total)) / total))

    const day = today()
    let streak = state.currentStreak
    if (!state.lastActiveOn) streak = 1
    else if (state.lastActiveOn === day) streak = Math.max(streak, 1)
    else if (state.lastActiveOn === yesterday()) streak += 1
    else streak = 1

    state.totalXp += xp
    state.currentStreak = streak
    state.longestStreak = Math.max(state.longestStreak, streak)
    state.lastActiveOn = day
    state.dailyXp[day] = (state.dailyXp[day] ?? 0) + xp
    state.completed[levelId] = {
      completedAt: new Date().toISOString(),
      bestScore: Math.max(existing?.bestScore ?? 0, score),
      sessions: (existing?.sessions ?? 0) + 1,
    }
    write(state)

    return {
      xp_earned: xp,
      base_xp: practice ? 5 : xpReward,
      bonus_xp: practice ? 0 : bonus,
      practice,
      correct,
      mistakes,
      score,
      streak,
      total_xp: state.totalXp,
    }
  },
}
