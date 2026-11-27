import { supabase, SUPABASE_KEY, SUPABASE_URL } from './supabase'
import { demo } from './demo'
import type {
  AnswerPayload,
  Course,
  FinishResult,
  GradeResult,
  ProgressRow,
  Unit,
  UserStats,
} from './types'

/**
 * Connectivity probe. If the Supabase REST endpoint is unreachable from this
 * origin we fall back to a local demo store so the UI stays usable. With the
 * backend reachable, all state comes from Postgres under RLS.
 */
let backendReachable: boolean | null = null

async function attemptProbe(): Promise<boolean> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 5000)
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/courses?select=id&limit=1`, {
      headers: { apikey: SUPABASE_KEY },
      signal: ctrl.signal,
    })
    return res.ok
  } catch {
    return false
  } finally {
    clearTimeout(t)
  }
}

export async function probeBackend(): Promise<boolean> {
  if (backendReachable !== null) return backendReachable
  // One retry: a single dropped request should not silently downgrade a
  // signed-in user with real progress into the local demo store.
  let ok = await attemptProbe()
  if (!ok) {
    await new Promise((r) => setTimeout(r, 600))
    ok = await attemptProbe()
  }
  backendReachable = ok
  return ok
}

export function isDemoMode(): boolean {
  return backendReachable === false
}

export async function fetchCourse(): Promise<Course | null> {
  if (isDemoMode()) return DEMO_COURSE
  const { data, error } = await supabase.from('courses').select('*').eq('code', 'es-en').maybeSingle()
  if (error) throw error
  return data as Course | null
}

export async function fetchPath(courseId: string): Promise<Unit[]> {
  if (isDemoMode()) return DEMO_UNITS
  const { data, error } = await supabase
    .from('units')
    .select(
      `id, course_id, position, title, goal, color,
       levels ( id, unit_id, position, title, kind, xp_reward,
                exercises ( id, position, type, prompt, payload ) )`,
    )
    .eq('course_id', courseId)
    .order('position', { ascending: true })
  if (error) throw error

  return (data as unknown as Unit[]).map((u) => ({
    ...u,
    levels: [...u.levels]
      .sort((a, b) => a.position - b.position)
      .map((l) => ({
        ...l,
        exercises: [...l.exercises].sort((a, b) => a.position - b.position),
      })),
  }))
}

export async function fetchStats(): Promise<UserStats | null> {
  if (isDemoMode()) {
    const s = demo.stats()
    return {
      user_id: 'demo',
      total_xp: s.total_xp,
      gems: s.gems,
      hearts: s.hearts,
      hearts_updated_at: new Date(s.hearts_updated_at).toISOString(),
      current_streak: s.current_streak,
      longest_streak: s.longest_streak,
      last_active_on: s.last_active_on,
      daily_goal_xp: 20,
    }
  }
  const { data, error } = await supabase.from('user_stats').select('*').maybeSingle()
  if (error) throw error
  return data as UserStats | null
}

export async function fetchProgress(): Promise<ProgressRow[]> {
  if (isDemoMode()) {
    return [...demo.completed()].map((level_id) => ({
      user_id: 'demo',
      level_id,
      crowns: 1,
      best_score: 100,
      completed_at: new Date().toISOString(),
    }))
  }
  const { data, error } = await supabase.from('user_progress').select('*')
  if (error) throw error
  return (data ?? []) as ProgressRow[]
}

export async function startLesson(levelId: string): Promise<{ session_id: string; hearts: number }> {
  if (isDemoMode()) return { session_id: 'demo', hearts: demo.start().hearts }
  const { data, error } = await supabase.rpc('start_lesson', { p_level: levelId })
  if (error) throw error
  return data as { session_id: string; hearts: number }
}

export async function submitAnswer(
  sessionId: string,
  exerciseId: string,
  answer: AnswerPayload,
): Promise<GradeResult> {
  if (isDemoMode()) {
    const ex = findDemoExercise(exerciseId)
    if (!ex) throw new Error('Unknown exercise')
    const { correct, expected } = gradeLocally(ex.type, ex.payload, answer)
    return demo.grade(correct, expected)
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
  demoCtx?: { levelId: string; xpReward: number; correct: number; mistakes: number },
): Promise<FinishResult> {
  if (isDemoMode()) {
    if (!demoCtx) throw new Error('Missing demo context')
    return demo.finish(demoCtx.levelId, demoCtx.xpReward, demoCtx.correct, demoCtx.mistakes) as FinishResult
  }
  const { data, error } = await supabase.rpc('finish_lesson', { p_session: sessionId })
  if (error) throw error
  return data as FinishResult
}

export async function refillHearts(): Promise<{ hearts: number; gems: number }> {
  if (isDemoMode()) {
    const s = demo.stats()
    if (s.gems < 350) throw new Error('insufficient_gems')
    throw new Error('Heart refill with gems is not available in local demo mode.')
  }
  const { data, error } = await supabase.rpc('refill_hearts')
  if (error) throw error
  return data as { hearts: number; gems: number }
}

export function heartsNow(stats: UserStats | null): number {
  if (!stats) return 5
  const elapsed = Date.now() - new Date(stats.hearts_updated_at).getTime()
  const regenerated = Math.floor(elapsed / (4 * 60 * 60 * 1000))
  return Math.min(5, stats.hearts + Math.max(0, regenerated))
}

// ---------------------------------------------------------------------------
// Demo fixtures — a compact copy of the seeded Spanish course. Kept small on
// purpose; the authoritative content lives in Postgres.
// ---------------------------------------------------------------------------

import type { Exercise, Level, Payload } from './types'

const DEMO_COURSE: Course = {
  id: 'demo',
  code: 'es-en',
  name: 'Spanish',
  native_name: 'Español',
  flag_emoji: '🇪🇸',
  from_language: 'en',
  to_language: 'es',
}

let counter = 0
const ex = (type: Exercise['type'], prompt: string, payload: Payload): Exercise => ({
  id: `demo-ex-${++counter}`,
  position: counter,
  type,
  prompt,
  payload,
})

const tiles = (source: string, en: string[], extra: string[]): Payload => ({
  source,
  direction: 'es-en',
  tokens: [
    ...en.map((t, i) => ({ id: `t${i + 1}`, text: t })),
    ...extra.map((t, i) => ({ id: `d${i + 1}`, text: t })),
  ],
  answer: en,
  answerText: en.join(' ') + '.',
})

function level(title: string, exercises: Exercise[]): Level {
  return {
    id: `demo-${title.toLowerCase().replace(/\W+/g, '-')}`,
    unit_id: 'demo',
    position: 0,
    title,
    kind: 'lesson',
    xp_reward: 10,
    exercises: exercises.map((e, i) => ({ ...e, position: i + 1 })),
  }
}

const DEMO_UNITS: Unit[] = [
  {
    id: 'demo-u1',
    course_id: 'demo',
    position: 1,
    title: 'Unit 1',
    goal: 'Use basic phrases, greet people',
    color: '#58CC02',
    levels: [
      level('Basics 1', [
        ex('translate_tiles', 'Translate this sentence', tiles('El niño bebe agua.', ['The', 'boy', 'drinks', 'water'], ['eats', 'milk'])),
        ex('multiple_choice', 'Which one of these is "la mujer"?', {
          word: 'la mujer',
          options: [{ id: 'o1', text: 'the woman' }, { id: 'o2', text: 'the man' }, { id: 'o3', text: 'the girl' }],
          correctId: 'o1',
          correctText: 'the woman',
        }),
        ex('match_pairs', 'Tap the matching pairs', {
          pairs: [
            { id: 'p1', left: 'el pan', right: 'the bread' },
            { id: 'p2', left: 'la leche', right: 'the milk' },
            { id: 'p3', left: 'el agua', right: 'the water' },
            { id: 'p4', left: 'la niña', right: 'the girl' },
          ],
        }),
        ex('fill_blank', 'Fill in the blank', {
          sentenceBefore: 'Yo',
          sentenceAfter: 'un hombre.',
          options: [{ id: 'o1', text: 'soy' }, { id: 'o2', text: 'es' }, { id: 'o3', text: 'eres' }],
          correctId: 'o1',
          correctText: 'soy',
          translation: 'I am a man.',
        }),
        ex('select_image', 'Which one of these is "el gato"?', {
          word: 'el gato',
          options: [
            { id: 'o1', text: 'the cat', emoji: '🐱' },
            { id: 'o2', text: 'the dog', emoji: '🐶' },
            { id: 'o3', text: 'the horse', emoji: '🐴' },
          ],
          correctId: 'o1',
          correctText: 'the cat',
        }),
      ]),
      level('Basics 2', [
        ex('translate_tiles', 'Translate this sentence', tiles('La casa es grande.', ['The', 'house', 'is', 'big'], ['small', 'car'])),
        ex('multiple_choice', 'Which one of these is "el perro"?', {
          word: 'el perro',
          options: [{ id: 'o1', text: 'the dog' }, { id: 'o2', text: 'the cat' }, { id: 'o3', text: 'the horse' }],
          correctId: 'o1',
          correctText: 'the dog',
        }),
        ex('match_pairs', 'Tap the matching pairs', {
          pairs: [
            { id: 'p1', left: 'la casa', right: 'the house' },
            { id: 'p2', left: 'el perro', right: 'the dog' },
            { id: 'p3', left: 'el libro', right: 'the book' },
            { id: 'p4', left: 'la mesa', right: 'the table' },
          ],
        }),
      ]),
      level('Greetings', [
        ex('translate_tiles', 'Translate this sentence', tiles('Buenas noches.', ['Good', 'night'], ['morning', 'day'])),
        ex('fill_blank', 'Fill in the blank', {
          sentenceBefore: 'Yo',
          sentenceAfter: 'bien.',
          options: [{ id: 'o1', text: 'estoy' }, { id: 'o2', text: 'está' }, { id: 'o3', text: 'eres' }],
          correctId: 'o1',
          correctText: 'estoy',
          translation: 'I am well.',
        }),
      ]),
    ],
  },
]

function findDemoExercise(id: string): Exercise | null {
  for (const u of DEMO_UNITS) for (const l of u.levels) for (const e of l.exercises) if (e.id === id) return e
  return null
}

function gradeLocally(type: Exercise['type'], payload: Payload, answer: AnswerPayload) {
  if (type === 'translate_tiles' || type === 'listen_type') {
    const p = payload as import('./types').TranslatePayload
    const a = answer as { tokens: string[] }
    const correct = JSON.stringify(a.tokens) === JSON.stringify(p.answer)
    return { correct, expected: p.answerText }
  }
  if (type === 'match_pairs') {
    const p = payload as import('./types').MatchPayload
    const a = answer as { pairs: { id: string }[] }
    const correct =
      a.pairs.length === p.pairs.length &&
      a.pairs.every((x) => p.pairs.some((y) => y.id === x.id))
    return { correct, expected: null }
  }
  const p = payload as import('./types').ChoicePayload
  const a = answer as { optionId: string }
  return { correct: p.correctId === a.optionId, expected: p.correctText }
}
