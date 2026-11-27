/**
 * Lesson chrome: segmented progress bar, hearts, and the slide-up feedback bar.
 * Colours and layout follow the observed Duolingo lesson screen.
 */

export function SegmentedProgress({ total, done }: { total: number; done: number }) {
  return (
    <div className="flex flex-1 items-center gap-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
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

export function Hearts({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-1 font-extrabold text-cardinal" aria-label={`${count} hearts left`}>
      <HeartIcon filled={count > 0} />
      <span className="tabular-nums">{count}</span>
    </div>
  )
}

export function HeartIcon({ filled = true }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
      <path
        d="M12 21s-7.5-4.6-9.3-9A5.2 5.2 0 0 1 12 6.6 5.2 5.2 0 0 1 21.3 12C19.5 16.4 12 21 12 21Z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  )
}

/**
 * The signature feedback bar. It is `position: sticky` at the bottom of the
 * lesson column so it always sits above the fold on mobile.
 */
export function FeedbackBar({
  correct,
  expected,
  onContinue,
  continueLabel = 'Continue',
}: {
  correct: boolean
  expected: string | null
  onContinue: () => void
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
          <div>
            <p className={'text-xl font-extrabold ' + (correct ? 'text-[#58a700]' : 'text-[#ea2b2b]')}>
              {correct ? 'Nicely done!' : 'Correct solution:'}
            </p>
            {!correct && expected && <p className="mt-1 font-bold text-[#ea2b2b]">{expected}</p>}
          </div>
        </div>
        <button
          className={
            'btn-3d h-12 w-full text-base ' + (correct ? 'btn-green' : 'btn-red')
          }
          onClick={onContinue}
        >
          {continueLabel}
        </button>
      </div>
    </div>
  )
}

export function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m5 13 4 4L19 7" />
    </svg>
  )
}

export function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" aria-hidden>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}
