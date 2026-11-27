export type ExerciseType =
  | 'translate_tiles'
  | 'multiple_choice'
  | 'select_image'
  | 'fill_blank'
  | 'match_pairs'
  | 'listen_type'

export interface Tile {
  id: string
  text: string
}

export interface Option {
  id: string
  text: string
  emoji?: string
}

export interface Pair {
  id: string
  left: string
  right: string
}

export interface TranslatePayload {
  source: string
  direction: 'es-en' | 'en-es'
  tokens: Tile[]
  answer: string[]
  answerText: string
}

export interface ChoicePayload {
  word: string
  options: Option[]
  correctId: string
  correctText: string
}

export interface FillPayload {
  sentenceBefore: string
  sentenceAfter: string
  options: Option[]
  correctId: string
  correctText: string
  translation?: string
}

export interface MatchPayload {
  pairs: Pair[]
}

export type Payload = TranslatePayload | ChoicePayload | FillPayload | MatchPayload

export interface Exercise {
  id: string
  position: number
  type: ExerciseType
  prompt: string
  /** Displayable payload only. Answer keys never reach the browser. */
  payload: Payload
}

export interface Level {
  id: string
  unit_id: string
  position: number
  title: string
  kind: 'lesson' | 'story' | 'checkpoint'
  xp_reward: number
  exercises: Exercise[]
}

export interface Unit {
  id: string
  course_id: string
  position: number
  title: string
  goal: string
  color: string
  levels: Level[]
}

export interface Course {
  id: string
  code: string
  name: string
  native_name: string
  flag_emoji: string
  from_language: string
  to_language: string
}

export interface UserStats {
  user_id: string
  total_xp: number
  current_streak: number
  longest_streak: number
  last_active_on: string | null
  daily_goal_xp: number
}

export interface ProgressRow {
  user_id: string
  level_id: string
  crowns: number
  best_score: number
  completed_at: string
}

export type AnswerPayload =
  | { tokens: string[] }
  | { optionId: string }
  | { pairs: { id: string }[] }

export interface GradeResult {
  correct: boolean
  /** The solution to show after a wrong answer. Null for match_pairs. */
  expected: string | null
}

export interface FinishResult {
  xp_earned: number
  base_xp: number
  bonus_xp: number
  /** True when an already-completed level was replayed. */
  practice: boolean
  correct: number
  mistakes: number
  score: number
  streak: number
  total_xp: number
}

export interface StartResult {
  session_id: string
  exercise_count: number
}

/**
 * A level opens when its predecessor is complete; the first level of a later
 * unit opens when the previous unit is finished. There is no other gate: no
 * currency, no timer, no lives. Mirrors public.assert_level_unlocked.
 */
export function isLevelUnlocked(
  unitIndex: number,
  levelIndex: number,
  units: Unit[],
  completed: Set<string>,
): boolean {
  if (unitIndex <= 0 && levelIndex <= 0) return true
  const unit = units[unitIndex]
  if (!unit) return false
  if (levelIndex > 0) {
    const prev = unit.levels[levelIndex - 1]
    return prev ? completed.has(prev.id) : false
  }
  const prevUnit = units[unitIndex - 1]
  if (!prevUnit || prevUnit.levels.length === 0) return false
  return completed.has(prevUnit.levels[prevUnit.levels.length - 1].id)
}
