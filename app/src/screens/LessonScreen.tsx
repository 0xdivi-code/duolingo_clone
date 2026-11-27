import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { AnswerPayload, FinishResult, GradeResult, Level } from '../lib/types'
import * as api from '../lib/api'
import {
  FeedbackBar,
  Hearts,
  SegmentedProgress,
} from '../components/LessonChrome'
import { TranslateTiles } from '../components/exercises/TranslateTiles'
import { ChoiceCards, FillSentence } from '../components/exercises/ChoiceCards'
import { MatchPairs } from '../components/exercises/MatchPairs'

type Phase = 'answering' | 'feedback' | 'finished'

/** Exercises that need an explicit Check tap; choice types auto-submit. */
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
  const [hearts, setHearts] = useState(5)
  const [pending, setPending] = useState<AnswerPayload | null>(null)
  const [grade, setGrade] = useState<GradeResult | null>(null)
  const [summary, setSummary] = useState<FinishResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [resetKey, setResetKey] = useState(0)
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [tally, setTally] = useState({ correct: 0, mistakes: 0 })
  const busy = useRef(false)

  const current = exercises[index]

  // ---- open a server-side session -------------------------------------
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const s = await api.startLesson(level.id)
        if (!cancelled) {
          setSessionId(s.session_id)
          setHearts(s.hearts)
        }
      } catch (e) {
        if (!cancelled) setError(readError(e))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [level.id])

  const submit = useCallback(
    async (answer: AnswerPayload) => {
      if (!sessionId || busy.current || !current) return
      busy.current = true
      try {
        const r = await api.submitAnswer(sessionId, current.id, answer)
        setGrade(r)
        setHearts(r.hearts)
        setTally((t) => ({
          correct: t.correct + (r.correct ? 1 : 0),
          mistakes: t.mistakes + (r.correct ? 0 : 1),
        }))
        setPhase('feedback')
      } catch (e) {
        setError(readError(e))
      } finally {
        busy.current = false
      }
    },
    [sessionId, current],
  )

  const finish = useCallback(
    async (counts: { correct: number; mistakes: number }) => {
      if (!sessionId) return
      try {
        const r = await api.finishLesson(sessionId, {
          levelId: level.id,
          xpReward: level.xp_reward,
          correct: counts.correct,
          mistakes: counts.mistakes,
        })
        setSummary(r)
        setPhase('finished')
      } catch (e) {
        setError(readError(e))
      }
    },
    [sessionId, level.id, level.xp_reward],
  )

  const advance = useCallback(() => {
    if (index + 1 >= exercises.length) {
      void finish(tally)
      return
    }
    setIndex((i) => i + 1)
    setPhase('answering')
    setGrade(null)
    setPending(null)
    setSelectedOption(null)
    setResetKey((k) => k + 1)
  }, [index, exercises.length, finish, tally])

  const canCheck = pending !== null && phase === 'answering' && !busy.current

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
      case 'multiple_choice': {
        const p = current.payload as import('../lib/types').ChoicePayload
        return (
          <ChoiceCards
            payload={p}
            disabled={disabled}
            selectedId={selectedOption}
            onSelect={(id) => {
              setSelectedOption(id)
              void submit({ optionId: id })
            }}
          />
        )
      }
      case 'select_image': {
        const p = current.payload as import('../lib/types').ChoicePayload
        return (
          <ChoiceCards
            payload={p}
            disabled={disabled}
            showEmoji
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
            onComplete={(pairs) => void submit({ pairs })}
          />
        )
      }
      default:
        return <p className="text-wolf">Unsupported exercise type.</p>
    }
  }, [current, phase, resetKey, selectedOption, submit])

  // ---- finished --------------------------------------------------------
  if (phase === 'finished' && summary) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="animate-pop text-6xl" aria-hidden>
          🎉
        </div>
        <h1 className="text-3xl font-extrabold text-feather">Lesson complete</h1>
        <div className="grid w-full grid-cols-3 gap-3">
          <SummaryTile label="Total XP" value={summary.xp_earned} color="text-fox" />
          <SummaryTile label="Gems" value={summary.gems_earned} color="text-macaw" />
          <SummaryTile label="Streak" value={summary.streak} color="text-fox" />
        </div>
        <p className="font-bold text-wolf">
          {summary.correct} correct · {summary.mistakes} {summary.mistakes === 1 ? 'mistake' : 'mistakes'}
        </p>
        <button
          className="btn-3d btn-green h-12 w-full text-base"
          onClick={() => onFinished(summary)}
        >
          Continue
        </button>
      </div>
    )
  }

  // ---- no hearts -------------------------------------------------------
  if (hearts <= 0 && phase === 'answering') {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-center gap-6 px-6 text-center">
        <span className="text-6xl" aria-hidden>
          💔
        </span>
        <h1 className="text-2xl font-extrabold text-cardinal">You ran out of hearts</h1>
        <p className="font-bold text-wolf">
          Hearts refill over time (1 every 4 hours), or you can spend gems.
        </p>
        <button className="btn-3d btn-blue h-12 w-full text-base" onClick={onExit}>
          Back to path
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-white">
      {/* header */}
      <div className="flex items-center gap-4 px-4 pt-4">
        <button
          onClick={onExit}
          aria-label="Quit lesson"
          className="text-2xl font-extrabold text-hare hover:text-wolf"
        >
          ✕
        </button>
        <SegmentedProgress total={exercises.length} done={index} />
        <Hearts count={hearts} />
      </div>

      {error && (
        <div className="mx-4 mt-3 rounded-xl border-2 border-cardinal bg-wrong-bg px-3 py-2 text-sm font-bold text-[#ea2b2b]">
          {error}
          <button className="ml-2 underline" onClick={() => setError(null)}>
            dismiss
          </button>
        </div>
      )}

      {/* prompt + body */}
      <main className="flex-1 px-4 pt-6">
        <h1 className="mb-5 text-xl font-extrabold text-eel">{current?.prompt}</h1>
        {!sessionId && !error ? (
          <p className="text-wolf">Starting lesson…</p>
        ) : (
          body
        )}
      </main>

      {/* footer: check button OR feedback bar */}
      {phase === 'feedback' && grade ? (
        <FeedbackBar
          correct={grade.correct}
          expected={grade.expected}
          onContinue={advance}
          continueLabel={index + 1 >= exercises.length ? 'Finish' : 'Continue'}
        />
      ) : (
        <div className="border-t-2 border-hare px-4 pb-5 pt-4">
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

function SummaryTile({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="rounded-2xl border-2 border-bee bg-[#fff8dc] p-3">
      <p className={`text-2xl font-extrabold ${color}`}>{value}</p>
      <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#e5a400]">{label}</p>
    </div>
  )
}

function readError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e)
  if (msg.includes('no_hearts')) return 'You are out of hearts.'
  if (msg.includes('level_locked')) return 'That level is still locked.'
  if (msg.includes('unauthenticated')) return 'Please sign in again.'
  return msg
}
