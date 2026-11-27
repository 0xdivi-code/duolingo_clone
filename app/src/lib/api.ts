import { supabase, SUPABASE_KEY, SUPABASE_URL } from './supabase'
import { demo, findDemoExercise, findDemoLevel, gradeDemo } from './demo'
import { DEMO_COURSE_META, DEMO_UNITS } from './demoCourse'
import type {
  AnswerPayload,
  Course,
  FinishResult,
  GradeResult,
  ProgressRow,
  StartResult,
  Unit,
  UserStats,
} from './types'

/**
 * Backend mode resolution.
 *
 * `unknown` until the first probe finishes, then either `backend` or `demo`.
 * Demo mode is only ever entered when the Supabase REST endpoint is genuinely
 * unreachable — a reachable backend with an expired session is an auth
 * problem, not a demo, and must not silently swallow the user's account.
 */
export type BackendMode = 'unknown' | 'backend' | 'demo'

let mode: BackendMode = 'unknown'
let probeReason: string | null = null

export function backendMode(): BackendMode {
  return mode
}

export function demoReason(): string | null {
  return probeReason
}

async function attemptProbe(): Promise<{ ok: boolean; reason?: string }> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 5000)
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/courses?select=id&limit=1`, {
      headers: { apikey: SUPABASE_KEY },
      signal: ctrl.signal,
    })
    if (res.ok) return { ok: true }
    return { ok: false, reason: `Backend responded ${res.status}` }
  } catch {
    return { ok: false, reason: 'Backend is unreachable from this browser' }
  } finally {
    clearTimeout(timer)
  }
}

/** Resolve the mode once. Retries once so a dropped request is not fatal. */
export async function probeBackend(): Promise<BackendMode> {
  if (mode !== 'unknown') return mode
  let attempt = await attemptProbe()
  if (!attempt.ok) {
    await new Promise((r) => setTimeout(r, 600))
    attempt = await attemptProbe()
  }
  mode = attempt.ok ? 'backend' : 'demo'
  probeReason = attempt.ok ? null : (attempt.reason ?? 'Backend is unreachable')
  return mode
}

/** Forget the resolved mode so the next probe runs again. */
export function resetBackendMode() {
  mode = 'unknown'
  probeReason = null
}

/**
 * A request that fails *after* the probe succeeded means the network dropped
 * mid-session. Fall back to demo rather than leaving the UI stuck, but keep the
 * message honest — callers surface `demoReason`.
 */
export function degradeToDemo(reason: string) {
  if (mode === 'demo') return
  mode = 'demo'
  probeReason = reason
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export async function fetchCourse(): Promise<Course | null> {
  if (mode === 'demo') {
    return {
      id: 'demo',
      code: DEMO_COURSE_META.code,
      name: DEMO_COURSE_META.name,
      native_name: DEMO_COURSE_META.nativeName,
      flag_emoji: DEMO_COURSE_META.flagEmoji,
      from_language: DEMO_COURSE_META.fromLanguage,
      to_language: DEMO_COURSE_META.toLanguage,
    }
  }
  const { data, error } = await supabase.from('courses').select('*').eq('code', 'es-en').maybeSingle()
  if (error) throw error
  return data as Course | null
}

interface PathRow {
  id: string
  course_id: string
  position: number
  title: string
  goal: string
  color: string
  levels: {
    id: string
    unit_id: string
    position: number
    title: string
    kind: 'lesson' | 'story' | 'checkpoint'
    xp_reward: number
    exercises: {
      id: string
      position: number
      type: string
      prompt: string
      payload_public: unknown
    }[]
  }[]
}

export async function fetchPath(courseId: string): Promise<Unit[]> {
  if (mode === 'demo') {
    return DEMO_UNITS.map((u) => ({
      id: u.id,
      course_id: 'demo',
      position: u.position,
      title: u.title,
      goal: u.goal,
      color: u.color,
      levels: u.levels.map((l) => ({
        id: l.id,
        unit_id: u.id,
        position: l.position,
        title: l.title,
        kind: 'lesson' as const,
        xp_reward: l.xpReward,
        exercises: l.exercises.map((e) => ({
          id: e.id,
          position: e.position,
          type: e.type,
          prompt: e.prompt,
          payload: e.payload as Unit['levels'][number]['exercises'][number]['payload'],
        })),
      })),
    }))
  }

  // `payload_public` is the answer-free view: the raw payload column is not
  // granted to the client at all.
  const { data, error } = await supabase
    .from('units')
    .select(
      `id, course_id, position, title, goal, color,
       levels ( id, unit_id, position, title, kind, xp_reward,
                exercises ( id, position, type, prompt, payload_public ) )`,
    )
    .eq('course_id', courseId)
    .order('position', { ascending: true })
  if (error) throw error

  return (data as unknown as PathRow[]).map((u) => ({
    id: u.id,
    course_id: u.course_id,
    position: u.position,
    title: u.title,
    goal: u.goal,
    color: u.color,
    levels: [...u.levels]
      .sort((a, b) => a.position - b.position)
      .map((l) => ({
        id: l.id,
        unit_id: l.unit_id,
        position: l.position,
        title: l.title,
        kind: l.kind,
        xp_reward: l.xp_reward,
        exercises: [...l.exercises]
          .sort((a, b) => a.position - b.position)
          .map((e) => ({
            id: e.id,
            position: e.position,
            type: e.type as Unit['levels'][number]['exercises'][number]['type'],
            prompt: e.prompt,
            payload: e.payload_public as Unit['levels'][number]['exercises'][number]['payload'],
          })),
      })),
  }))
}

export async function fetchStats(): Promise<UserStats | null> {
  if (mode === 'demo') {
    const s = demo.read()
    return {
      user_id: 'demo',
      total_xp: s.totalXp,
      current_streak: s.currentStreak,
      longest_streak: s.longestStreak,
      last_active_on: s.lastActiveOn,
      daily_goal_xp: 20,
    }
  }
  const { data, error } = await supabase.from('user_stats').select('*').maybeSingle()
  if (error) throw error
  return data as UserStats | null
}

export async function fetchProgress(): Promise<ProgressRow[]> {
  if (mode === 'demo') {
    return Object.entries(demo.read().completed).map(([level_id, p]) => ({
      user_id: 'demo',
      level_id,
      crowns: 1,
      best_score: p.bestScore,
      completed_at: p.completedAt,
    }))
  }
  const { data, error } = await supabase.from('user_progress').select('*')
  if (error) throw error
  return (data ?? []) as ProgressRow[]
}

// ---------------------------------------------------------------------------
// Lesson lifecycle
// ---------------------------------------------------------------------------

export async function startLesson(levelId: string): Promise<StartResult> {
  if (mode === 'demo') {
    const level = findDemoLevel(levelId)
    if (!level) throw new Error('unknown level')
    return { session_id: `demo-${levelId}-${Date.now()}`, exercise_count: level.exercises.length }
  }
  const { data, error } = await supabase.rpc('start_lesson', { p_level: levelId })
  if (error) throw error
  return data as StartResult
}

export async function submitAnswer(
  sessionId: string,
  levelId: string,
  exerciseId: string,
  answer: AnswerPayload,
): Promise<GradeResult> {
  if (mode === 'demo') {
    const exercise = findDemoExercise(levelId, exerciseId)
    if (!exercise) throw new Error('exercise_not_in_session')
    return gradeDemo(exercise, answer)
  }
  const { data, error } = await supabase.rpc('submit_answer', {
    p_session: sessionId,
    p_exercise: exerciseId,
    p_answer: answer,
  })
  if (error) throw error
  return data as GradeResult
}

export async function finishLesson(
  sessionId: string,
  args: {
    levelId: string
    xpReward: number
    correct: number
    mistakes: number
    attempted: number
    total: number
  },
): Promise<FinishResult> {
  if (mode === 'demo') {
    return demo.finish(args)
  }
  const { data, error } = await supabase.rpc('finish_lesson', { p_session: sessionId })
  if (error) throw error
  return data as FinishResult
}
