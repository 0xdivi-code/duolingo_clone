/**
 * Lesson chrome: segmented progress and the slide-up feedback bar.
 *
 * There is deliberately no lives/hearts counter. A wrong answer is information,
 * not a penalty: the bar shows the solution and the learner retries or moves on
 * immediately, with no limit on either.
 */

export function SegmentedProgress({ total, done }: { total: number; done: number }) {
  return (
    <div
      className="flex flex-1 items-center gap-1.5"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      aria-label={`Exercise ${Math.min(done + 1, total)} of ${total}`}
    >
      {Array.from({ length: total }).map((_, i) => {
        const filled = i < done
        const current = i === done
        return (
          <div
            key={i}
            className={
              'h-3 flex-1 rounded-full transition-colors duration-300 ' +
              (filled ? 'bg-feather' : current ? 'bg-feather/40' : 'bg-hare')
            }
          />
        )
      })}
    </div>
  )
}

/**
 * The signature feedback bar. Sticky at the bottom of the lesson column so it
 * always sits above the fold on mobile.
 */
export function FeedbackBar({
  correct,
  expected,
  onContinue,
  onRetry,
  continueLabel = 'Continue',
}: {
  correct: boolean
  expected: string | null
  onContinue: () => void
  onRetry?: () => void
  continueLabel?: string
}) {
  return (
    <div
      className={
        'animate-slide-up border-t-2 px-4 pb-5 pt-4 ' +
        (correct ? 'border-[#a5ed6e] bg-correct-bg' : 'border-[#ffb1b3] bg-wrong-bg')
      }
      role="status"
      aria-live="polite"
    >
      <div className="mx-auto flex w-full max-w-[430px] flex-col gap-3">
        <div className="flex items-start gap-3">
          <span
            className={
              'grid size-9 shrink-0 place-items-center rounded-full text-white ' +
              (correct ? 'bg-feather' : 'bg-cardinal')
            }
          >
            {correct ? <CheckIcon /> : <CrossIcon />}
          </span>
          <div className="min-w-0">
            <p
              className={
                'text-xl font-extrabold ' + (correct ? 'text-[#58a700]' : 'text-[#ea2b2b]')
              }
            >
              {correct ? 'Nicely done!' : 'Correct solution:'}
            </p>
            {!correct && expected && (
              <p className="mt-1 break-words font-bold text-[#ea2b2b]">{expected}</p>
            )}
            {!correct && !expected && (
              <p className="mt-1 font-bold text-[#ea2b2b]">Keep going — no penalty.</p>
            )}
          </div>
        </div>

        <div className={onRetry ? 'flex gap-3' : ''}>
          {onRetry && (
            <button className="btn-3d btn-white h-12 flex-1 text-base" onClick={onRetry}>
              Try again
            </button>
          )}
          <button
            className={'btn-3d h-12 text-base ' + (onRetry ? 'flex-1 ' : 'w-full ') + (correct ? 'btn-green' : 'btn-red')}
            onClick={onContinue}
          >
            {continueLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export function CheckIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m5 13 4 4L19 7" />
    </svg>
  )
}

export function CrossIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}
