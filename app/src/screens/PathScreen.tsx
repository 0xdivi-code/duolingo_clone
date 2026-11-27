import { useMemo } from 'react'
import type { Course, Level, Unit, UserStats } from '../lib/types'
import { isLevelUnlocked } from '../lib/types'
import { PathNode, type NodeState } from '../components/PathNode'

/**
 * The learning path. Everything clickable here either navigates or starts a
 * lesson — there are no placeholder buttons.
 */
export function PathScreen({
  demo,
  demoReason,
  course,
  units,
  stats,
  completed,
  onStartLevel,
  onOpenProfile,
  onReconnect,
}: {
  demo: boolean
  demoReason: string | null
  course: Course
  units: Unit[]
  stats: UserStats | null
  completed: Set<string>
  onStartLevel: (level: Level, title: string, practice: boolean) => void
  onOpenProfile: () => void
  onReconnect: () => void
}) {
  const totalLevels = useMemo(() => units.reduce((n, u) => n + u.levels.length, 0), [units])
  const doneCount = useMemo(
    () => units.reduce((n, u) => n + u.levels.filter((l) => completed.has(l.id)).length, 0),
    [units, completed],
  )

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[480px] bg-white pb-[calc(2rem+env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-hare bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-2xl leading-none" aria-hidden>
            {course.flag_emoji}
          </span>
          <span className="truncate text-sm font-bold text-wolf">{course.name}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2.5 text-sm font-extrabold sm:gap-3">
          <Stat icon="🔥" value={stats?.current_streak ?? 0} color="text-fox" label="day streak" />
          <Stat icon="⚡" value={stats?.total_xp ?? 0} color="text-macaw" label="total XP" />
          <button
            onClick={onOpenProfile}
            aria-label="Your profile"
            className="grid size-10 place-items-center rounded-full bg-polar text-lg transition-colors hover:bg-hare"
          >
            <span aria-hidden>🙂</span>
          </button>
        </div>
      </header>

      {demo && (
        <div className="mx-4 mt-3 rounded-xl border-2 border-bee bg-[#fff8dc] px-3 py-2.5 text-[11px] font-extrabold leading-snug text-[#a17300]">
          <p className="mb-0.5 uppercase tracking-wide">Offline demo</p>
          <p className="font-bold">
            {demoReason ?? 'The server is unreachable'} — you are not signed in and nothing here
            syncs to an account. Progress is saved in this browser only.
          </p>
          <button
            onClick={onReconnect}
            className="mt-2 min-h-9 rounded-lg bg-[#ffe9a8] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#8a6100] transition-colors hover:bg-[#ffdf85]"
          >
            Try connecting again
          </button>
        </div>
      )}

      {units.map((unit, ui) => (
        <section key={unit.id}>
          <div
            className="sticky top-[57px] z-10 px-4 py-3 text-white shadow-sm"
            style={{ backgroundColor: unit.color }}
          >
            <h2 className="text-lg font-extrabold leading-tight">{unit.title}</h2>
            <p className="text-sm font-bold text-white/90">{unit.goal}</p>
          </div>

          <div className="flex flex-col items-center gap-8 px-4 py-8">
            {unit.levels.map((level, li) => {
              const done = completed.has(level.id)
              const unlocked = isLevelUnlocked(ui, li, units, completed)
              const state: NodeState = done ? 'done' : unlocked ? 'active' : 'locked'
              return (
                <PathNode
                  key={level.id}
                  state={state}
                  title={level.title}
                  zig={(li % 3) as 0 | 1 | 2}
                  practice={done}
                  onClick={() => {
                    if (state === 'locked') return
                    onStartLevel(level, level.title, done)
                  }}
                />
              )
            })}
          </div>
        </section>
      ))}

      <p className="px-6 pb-4 pt-2 text-center text-xs font-bold text-wolf">
        {doneCount} / {totalLevels} lessons complete · content authored for this clone
      </p>
    </div>
  )
}

function Stat({
  icon,
  value,
  color,
  label,
}: {
  icon: string
  value: number
  color: string
  label: string
}) {
  return (
    <span className={`flex items-center gap-1 ${color}`} aria-label={`${value} ${label}`}>
      <span aria-hidden>{icon}</span>
      <span className="tabular-nums">{value}</span>
    </span>
  )
}
