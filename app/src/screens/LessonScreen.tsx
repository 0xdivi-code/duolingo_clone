import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { AnswerPayload, FinishResult, GradeResult, Level } from '../lib/types'
import * as api from '../lib/api'
import { FeedbackBar, SegmentedProgress } from '../components/LessonChrome'
import { TranslateTiles } from '../components/exercises/TranslateTiles'
import { ChoiceCards, FillSentence } from '../components/exercises/ChoiceCards'
import { MatchPairs } from '../components/exercises/MatchPairs'

type Phase = 'answering' | 'feedback' | 'finished' | 'error'

/** Exercises that need an explicit Check tap; choice types lock in on tap. */
const NEEDS_CHECK = new Set(['translate_tiles', 'listen_type'])

export function LessonScreen({
  level,
  onExit,
  onFinished,
}: {
  level: Level
  onExit: () => void
  onFinished: (result: FinishResult) => void
}) {
  const exercises = level.exercises
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('answering')
  const [pending, setPending] = useState<AnswerPayload | null>(null)
  const [grade, setGrade] = useState<GradeResult | null>(null)
  const [summary, setSummary] = useState<FinishResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Bumping this remounts the active exercise, clearing its internal state.
  const [resetKey, setResetKey] = useState(0)
  const [selectedOption, setSelectedOption] = useState<string | null>(null)

  // Per-exercise bookkeeping: an exercise counts toward "attempted" once, and
  // its first result decides whether it was a mistake. Retries never inflate
  // either number, which is the same rule the SQL applies. Kept in state (not
  // refs) so the completion sums below are computed during render, not read
  // out of a mutable box.
  const [attempted, setAttempted] = useState<ReadonlySet<string>>(new Set())
  const [mistaken, setMistaken] = useState<ReadonlySet<string>>(new Set())
  const busy = useRef(false)

  const current = exercises[index]
  const correct = exercises.filter((e) => attempted.has(e.id) && !mistaken.has(e.id)).length

  // ---- open a server-side session -------------------------------------
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const s = await api.startLesson(level.id)
        if (cancelled) return
        setSessionId(s.session_id)
      } catch (e) {
        if (!cancelled) {
          setError(readError(e))
          setPhase('error')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [level.id])

  const submit = useCallback(
    async (answer: AnswerPayload) => {
      if (!sessionId || !current || busy.current) return
      busy.current = true
      try {
        const r = await api.submitAnswer(sessionId, level.id, current.id, answer)

        // First attempt at this exercise decides whether it counts as a
        // mistake; later retries change nothing.
        setAttempted((prev) => (prev.has(current.id) ? prev : new Set(prev).add(current.id)))
        if (!r.correct) {
          setMistaken((prev) => (prev.has(current.id) ? prev : new Set(prev).add(current.id)))
        }

        setGrade(r)
        setPhase('feedback')
      } catch (e) {
        setError(readError(e))
        setPhase('error')
      } finally {
        busy.current = false
      }
    },
    [sessionId, current, level.id],
  )

  const finish = useCallback(async () => {
    if (!sessionId) return
    try {
      const r = await api.finishLesson(sessionId, {
        levelId: level.id,
        xpReward: level.xp_reward,
        correct,
        mistakes: mistaken.size,
        attempted: attempted.size,
        total: exercises.length,
      })
      setSummary(r)
      setPhase('finished')
    } catch (e) {
      setError(readError(e))
      setPhase('error')
    }
  }, [sessionId, level.id, level.xp_reward, exercises.length, correct, mistaken, attempted])

  /** Move to the next exercise, or finish the lesson if this was the last. */
  const advance = useCallback(() => {
    if (index + 1 >= exercises.length) {
      void finish()
      return
    }
    setIndex((i) => i + 1)
    setPhase('answering')
    setGrade(null)
    setPending(null)
    setSelectedOption(null)
    setResetKey((k) => k + 1)
  }, [index, exercises.length, finish])

  /** Clear the current exercise so it can be answered again, unlimited times. */
  const retry = useCallback(() => {
    setPhase('answering')
    setGrade(null)
    setPending(null)
    setSelectedOption(null)
    setResetKey((k) => k + 1)
  }, [])

  const canCheck = pending !== null && phase === 'answering'

  // ---- renderers -------------------------------------------------------
  const body = useMemo(() => {
    if (!current) return null
    const disabled = phase !== 'answering'

    switch (current.type) {
      case 'translate_tiles':
      case 'listen_type': {
        const p = current.payload as import('../lib/types').TranslatePayload
        return (
          <TranslateTiles
            payload={p}
            disabled={disabled}
            resetKey={resetKey}
            onAnswer={(tokens) => setPending({ tokens })}
          />
        )
      }
      case 'multiple_choice':
      case 'select_image': {
        const p = current.payload as import('../lib/types').ChoicePayload
        return (
          <ChoiceCards
            payload={p}
            disabled={disabled}
            showEmoji={current.type === 'select_image'}
            selectedId={selectedOption}
            onSelect={(id) => {
              setSelectedOption(id)
              void submit({ optionId: id })
            }}
          />
        )
      }
      case 'fill_blank': {
        const p = current.payload as import('../lib/types').FillPayload
        return (
          <div className="flex flex-col gap-6">
            <FillSentence payload={p} />
            <ChoiceCards
              payload={p}
              disabled={disabled}
              selectedId={selectedOption}
              onSelect={(id) => {
                setSelectedOption(id)
                void submit({ optionId: id })
              }}
            />
          </div>
        )
      }
      case 'match_pairs': {
        const p = current.payload as import('../lib/types').MatchPayload
        return (
          <MatchPairs
            payload={p}
            disabled={disabled}
            resetKey={resetKey}
            onComplete={(pairs) => void submit({ pairs })}
          />
        )
      }
      default:
        return <p className="text-wolf">Unsupported exercise type.</p>
    }
  }, [current, phase, resetKey, selectedOption, submit])

  // ---- summary ---------------------------------------------------------
  if (phase === 'finished' && summary) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center gap-5 px-6 py-10">
        <div className="text-center">
          <div className="animate-pop text-6xl" aria-hidden>
            {summary.practice ? '🔁' : '🎉'}
          </div>
          <h1 className="mt-2 text-3xl font-extrabold text-feather">
            {summary.practice ? 'Practice complete' : 'Lesson complete'}
          </h1>
          <p className="mt-1 font-bold text-wolf">
            {summary.practice
              ? 'Replay finished — practice XP awarded.'
              : 'The next lesson is unlocked.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <SummaryTile label="XP earned" value={`+${summary.xp_earned}`} accent="text-fox" />
          <SummaryTile label="Streak" value={`${summary.streak}`} accent="text-fox" />
          <SummaryTile label="Accuracy" value={`${summary.score}%`} accent="text-macaw" />
          <SummaryTile label="Total XP" value={`${summary.total_xp}`} accent="text-feather" />
        </div>

        <p className="text-center text-sm font-bold text-wolf">
          {summary.correct} correct · {summary.mistakes}{' '}
          {summary.mistakes === 1 ? 'mistake' : 'mistakes'}
          {summary.bonus_xp > 0 && ` · +${summary.bonus_xp} flawless bonus`}
        </p>

        <button className="btn-3d btn-green h-12 w-full text-base" onClick={() => onFinished(summary)}>
          Back to path
        </button>
      </div>
    )
  }

  // ---- fatal session error ---------------------------------------------
  if (phase === 'error') {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-5 px-6 text-center">
        <span className="text-5xl" aria-hidden>
          ⚠️
        </span>
        <h1 className="text-2xl font-extrabold text-eel">Could not start this lesson</h1>
        <p className="font-bold text-wolf">{error}</p>
        <div className="flex w-full flex-col gap-3">
          <button className="btn-3d btn-blue h-12 w-full text-base" onClick={onExit}>
            Back to path
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-white">
      {/* header */}
      <div className="flex items-center gap-4 px-4 pb-1 pt-4">
        <button
          onClick={onExit}
          aria-label="Quit lesson"
          className="grid size-10 shrink-0 place-items-center rounded-full text-xl font-extrabold text-hare transition-colors hover:bg-polar hover:text-wolf"
        >
          ✕
        </button>
        <SegmentedProgress total={exercises.length} done={index} />
      </div>

      {/* prompt + body */}
      <main className="flex-1 px-4 pb-4 pt-6">
        <h1 className="mb-5 text-xl font-extrabold leading-snug text-eel">{current?.prompt}</h1>
        {!sessionId ? <p className="text-wolf">Starting lesson…</p> : body}
      </main>

      {/* footer: Check button, or the feedback bar */}
      {phase === 'feedback' && grade ? (
        <div className="sticky bottom-0 pb-[env(safe-area-inset-bottom)]">
          <FeedbackBar
            correct={grade.correct}
            expected={grade.expected}
            onContinue={advance}
            onRetry={grade.correct ? undefined : retry}
            continueLabel={index + 1 >= exercises.length ? 'Finish' : 'Continue'}
          />
        </div>
      ) : (
        <div className="sticky bottom-0 border-t-2 border-hare bg-white px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
          <button
            className="btn-3d btn-green h-12 w-full text-base"
            disabled={!NEEDS_CHECK.has(current?.type ?? '') || !canCheck}
            onClick={() => pending && void submit(pending)}
          >
            Check
          </button>
        </div>
      )}
    </div>
  )
}

function SummaryTile({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-2xl border-2 border-hare p-3">
      <p className={`text-2xl font-extrabold tabular-nums ${accent}`}>{value}</p>
      <p className="text-[11px] font-extrabold uppercase tracking-wide text-wolf">{label}</p>
    </div>
  )
}

function readError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e)
  if (msg.includes('level_locked')) return 'That lesson is still locked. Finish the previous one first.'
  if (msg.includes('unauthenticated')) return 'Your session expired. Please sign in again.'
  if (msg.includes('session_already_finished')) return 'That lesson was already completed.'
  if (msg.includes('lesson_incomplete')) return 'Finish every exercise before completing the lesson.'
  if (msg.includes('no_hearts')) return 'Unrestricted mode: hearts should no longer block lessons.'
  return msg
}
