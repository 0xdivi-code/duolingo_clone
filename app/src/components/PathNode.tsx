import { CheckIcon } from './LessonChrome'

export type NodeState = 'locked' | 'active' | 'done'

/**
 * One circle on the learning path. Active nodes carry the pulsing ring and a
 * floating START tab. Completed nodes stay tappable — replaying a lesson is
 * always allowed and pays practice XP.
 */
export function PathNode({
  state,
  title,
  onClick,
  zig,
  practice = false,
}: {
  state: NodeState
  title: string
  onClick: () => void
  zig: 0 | 1 | 2
  practice?: boolean
}) {
  const size = state === 'active' ? 'size-24' : 'size-20'
  const offset =
    zig === 0 ? 'translate-x-0' : zig === 1 ? 'translate-x-8 sm:translate-x-12' : '-translate-x-8 sm:-translate-x-12'
  const locked = state === 'locked'

  return (
    <div className={`flex flex-col items-center ${offset}`}>
      <div className="relative">
        {state === 'active' && (
          <div className="absolute -top-8 left-1/2 z-10 -translate-x-1/2 animate-pop whitespace-nowrap rounded-xl border-2 border-hare bg-white px-3 py-1 text-xs font-extrabold tracking-widest text-feather">
            START
          </div>
        )}
        <button
          onClick={onClick}
          disabled={locked}
          aria-label={`${title}${locked ? ' — locked' : practice ? ' — replay' : ''}`}
          aria-disabled={locked}
          className={
            'node relative ' +
            size +
            ' ' +
            (locked
              ? 'node-locked cursor-not-allowed'
              : state === 'active'
                ? 'node-active pulse-ring'
                : 'node-done')
          }
        >
          {state === 'done' ? <CheckIcon className="size-9" /> : locked ? <LockIcon /> : <StarIcon />}
        </button>
      </div>
      <span
        className={
          'mt-3 max-w-32 text-center text-xs font-bold ' +
          (locked ? 'text-[#afafaf]' : 'text-wolf')
        }
      >
        {title}
      </span>
    </div>
  )
}

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-10" fill="currentColor" aria-hidden>
      <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9L12 2.6Z" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-8" fill="currentColor" aria-hidden>
      <path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1Zm2 0h6V8a3 3 0 0 0-6 0v2Z" />
    </svg>
  )
}
