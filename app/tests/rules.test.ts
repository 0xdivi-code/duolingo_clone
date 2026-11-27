/**
 * Rule-level tests for the offline store and unlock logic. These mirror the SQL
 * assertions in scripts/tests/backend-progression.sql so a regression in either
 * implementation shows up on both sides.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { demo, gradeDemo, findDemoLevel } from '../src/lib/demo'
import { DEMO_UNITS } from '../src/lib/demoCourse'
import { isLevelUnlocked } from '../src/lib/types'
import type { Level, Unit } from '../src/lib/types'

const L1 = DEMO_UNITS[0].levels[0]
const L2 = DEMO_UNITS[0].levels[1]
const UNIT2_FIRST = DEMO_UNITS[1].levels[0]
const ALL_EXERCISES = L1.exercises.length

const finishAll = (levelId: string, xp: number, wrong = 0) =>
  demo.finish({
    levelId,
    xpReward: xp,
    correct: ALL_EXERCISES - wrong,
    mistakes: wrong,
    attempted: ALL_EXERCISES,
    total: ALL_EXERCISES,
  })

beforeEach(() => localStorage.clear())

describe('grading', () => {
  it('grades word tiles by exact token order', () => {
    const ex = L1.exercises.find((e) => e.type === 'translate_tiles')!
    const answer = (ex.payload as { answer: string[] }).answer
    expect(gradeDemo(ex, { tokens: answer }).correct).toBe(true)
    expect(gradeDemo(ex, { tokens: [...answer].reverse() }).correct).toBe(false)
    expect(gradeDemo(ex, { tokens: answer.slice(0, 2) }).correct).toBe(false)
  })

  it('grades choice types by option id and reveals the solution on failure', () => {
    const ex = L1.exercises.find((e) => e.type === 'multiple_choice')!
    const p = ex.payload as { correctId: string; correctText: string }
    expect(gradeDemo(ex, { optionId: p.correctId }).correct).toBe(true)
    const wrong = gradeDemo(ex, { optionId: 'o2' })
    expect(wrong.correct).toBe(false)
    expect(wrong.expected).toBe(p.correctText)
  })

  it('never throws on a wrong answer', () => {
    for (const ex of L1.exercises) {
      expect(() =>
        gradeDemo(
          ex,
          ex.type === 'translate_tiles' ? { tokens: ['nonsense'] } : { optionId: 'nope' },
        ),
      ).not.toThrow()
    }
  })
})

describe('unlimited retries', () => {
  it('does not change state when an exercise is failed repeatedly', () => {
    const ex = L1.exercises.find((e) => e.type === 'multiple_choice')!
    for (let i = 0; i < 20; i++) {
      const result = gradeDemo(ex, { optionId: 'nope' })
      expect(result.correct).toBe(false)
    }
    // nothing was written to storage by grading
    expect(localStorage.getItem('lingo-demo-v2')).toBeNull()
  })
})

describe('completion and XP', () => {
  it('refuses to finish a lesson with unattempted exercises', () => {
    expect(() =>
      demo.finish({
        levelId: L1.id,
        xpReward: 12,
        correct: 0,
        mistakes: 0,
        attempted: 0,
        total: ALL_EXERCISES,
      }),
    ).toThrow(/lesson_incomplete/)
  })

  it('awards base XP plus the flawless bonus on first completion', () => {
    const r = finishAll(L1.id, 12)
    expect(r.xp_earned).toBe(17)
    expect(r.bonus_xp).toBe(5)
    expect(r.practice).toBe(false)
    expect(r.total_xp).toBe(17)
  })

  it('awards no flawless bonus when there was a mistake, but still completes', () => {
    const r = finishAll(L1.id, 12, 1)
    expect(r.xp_earned).toBe(12)
    expect(r.bonus_xp).toBe(0)
    expect(r.score).toBeLessThan(100)
  })

  it('pays practice XP, not full XP, on replay', () => {
    finishAll(L1.id, 12)
    const replay = finishAll(L1.id, 12)
    expect(replay.practice).toBe(true)
    expect(replay.xp_earned).toBe(5)
    expect(replay.total_xp).toBe(17 + 5)
  })

  it('keeps one progress entry and one daily entry per level/day', () => {
    finishAll(L1.id, 12)
    finishAll(L1.id, 12)
    const s = demo.read()
    expect(Object.keys(s.completed)).toEqual([L1.id])
    expect(s.completed[L1.id].sessions).toBe(2)
    expect(Object.keys(s.dailyXp)).toHaveLength(1)
  })
})

describe('streak', () => {
  it('starts at 1 and does not double-count the same day', () => {
    expect(finishAll(L1.id, 12).streak).toBe(1)
    expect(finishAll(L2.id, 14).streak).toBe(1)
  })

  it('increments from yesterday and resets after a gap', () => {
    finishAll(L1.id, 12)
    const s = demo.read()
    s.lastActiveOn = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)
    localStorage.setItem('lingo-demo-v2', JSON.stringify(s))
    expect(finishAll(L2.id, 14).streak).toBe(2)

    const s2 = demo.read()
    s2.lastActiveOn = new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10)
    localStorage.setItem('lingo-demo-v2', JSON.stringify(s2))
    expect(finishAll(L1.id, 12).streak).toBe(1)
  })
})

describe('unlock rules', () => {
  const units = DEMO_UNITS.map(
    (u) =>
      ({
        id: u.id,
        course_id: 'demo',
        position: u.position,
        title: u.title,
        goal: u.goal,
        color: u.color,
        levels: u.levels.map((l) => ({ ...l, unit_id: u.id, kind: 'lesson', xp_reward: l.xpReward })),
      }) as unknown as Unit,
  )

  it('opens only the very first lesson initially', () => {
    const none = new Set<string>()
    expect(isLevelUnlocked(0, 0, units, none)).toBe(true)
    expect(isLevelUnlocked(0, 1, units, none)).toBe(false)
    expect(isLevelUnlocked(1, 0, units, none)).toBe(false)
    expect(isLevelUnlocked(2, 0, units, none)).toBe(false)
  })

  it('opens the next lesson once its predecessor is complete', () => {
    const c = new Set([L1.id])
    expect(isLevelUnlocked(0, 1, units, c)).toBe(true)
    expect(isLevelUnlocked(0, 2, units, c)).toBe(false)
  })

  it('opens the next unit only when the previous unit is finished', () => {
    const last = DEMO_UNITS[0].levels[DEMO_UNITS[0].levels.length - 1].id
    expect(isLevelUnlocked(1, 0, units, new Set([last]))).toBe(true)
    expect(isLevelUnlocked(1, 0, units, new Set([L1.id]))).toBe(false)
  })

  it('never gates on anything but progression', () => {
    // With every predecessor complete, even a fresh learner with zero XP
    // can open the level: there is no XP, currency or timer requirement.
    const allButOneDone = new Set(DEMO_UNITS[0].levels.slice(0, -1).map((l) => l.id))
    const level = findDemoLevel(DEMO_UNITS[0].levels[DEMO_UNITS[0].levels.length - 1].id) as Level | null
    expect(level).not.toBeNull()
    expect(isLevelUnlocked(0, DEMO_UNITS[0].levels.length - 1, units, allButOneDone)).toBe(true)
    expect(demo.read().totalXp).toBe(0)
  })
})
