import { useMemo } from 'react'
import type { Course, Unit, UserStats } from '../lib/types'
import { isLevelUnlocked } from '../lib/types'
import { PathNode, type NodeState } from '../components/PathNode'
import { HeartIcon } from '../components/LessonChrome'

export function PathScreen({
  demo = false,
  course,
  units,
  stats,
  completed,
  onStartLevel,
}: {
  demo?: boolean
  course: Course
  units: Unit[]
  stats: UserStats | null
  completed: Set<string>
  onStartLevel: (levelId: string, title: string) => void
}) {
  const totalLevels = useMemo(() => units.reduce((n, u) => n + u.levels.length, 0), [units])

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] bg-white pb-24">
      {/* top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-hare bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <span className="text-2xl leading-none">{course.flag_emoji}</span>
          <span className="text-sm font-bold text-wolf">{course.name}</span>
        </div>
        <div className="flex items-center gap-4 text-sm font-extrabold">
          <Stat icon="🔥" value={stats?.current_streak ?? 0} color="text-fox" label="streak" />
          <Stat icon="💎" value={stats?.gems ?? 0} color="text-macaw" label="gems" />
          <span className="flex items-center gap-1 text-cardinal">
            <HeartIcon />
            <span className="tabular-nums">{stats?.hearts ?? 5}</span>
          </span>
        </div>
      </header>

      {demo && (
        <div className="mx-4 mt-3 rounded-xl border-2 border-bee bg-[#fff8dc] px-3 py-2 text-[11px] font-extrabold leading-snug text-[#c98a00]">
          DEMO MODE — Supabase is unreachable from this origin. Progress is stored in this browser only.
        </div>
      )}

      {units.map((unit, ui) => (
        <section key={unit.id}>
          {/* unit header band */}
          <div
            className="sticky top-[57px] z-10 px-4 py-3 text-white"
            style={{ backgroundColor: unit.color }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold">{unit.title}</h2>
                <p className="text-sm font-bold text-white/90">{unit.goal}</p>
              </div>
              <button
                className="rounded-xl bg-white/20 px-3 py-2 text-xs font-extrabold uppercase tracking-wide"
                onClick={() => alert('Guidebook comes in a later pass.')}
              >
                📖 Guide
              </button>
            </div>
          </div>

          {/* nodes */}
          <div className="flex flex-col items-center gap-7 px-4 py-8">
            {unit.levels.map((level, li) => {
              const done = completed.has(level.id)
              const state: NodeState = done
                ? 'done'
                : isLevelUnlocked(ui, li, units, completed)
                  ? 'active'
                  : 'locked'
              return (
                <PathNode
                  key={level.id}
                  state={state}
                  title={level.title}
                  zig={(li % 3) as 0 | 1 | 2}
                  onClick={() => onStartLevel(level.id, level.title)}
                />
              )
            })}
          </div>
        </section>
      ))}

      <p className="px-6 pb-4 text-center text-xs font-bold text-wolf">
        {completed.size} / {totalLevels} levels complete · content is authored for this clone
      </p>

      <BottomNav />
    </div>
  )
}

function Stat({ icon, value, color, label }: { icon: string; value: number; color: string; label: string }) {
  return (
    <span className={`flex items-center gap-1 ${color}`} aria-label={`${value} ${label}`}>
      <span aria-hidden>{icon}</span>
      <span className="tabular-nums">{value}</span>
    </span>
  )
}

function BottomNav() {
  const items = [
    { icon: '🏠', label: 'Home', active: true },
    { icon: '🎧', label: 'Practice', active: false },
    { icon: '🏆', label: 'Leagues', active: false },
    { icon: '🎯', label: 'Quests', active: false },
    { icon: '⋯', label: 'More', active: false },
  ]
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto flex w-full max-w-[430px] items-center justify-around border-t-2 border-hare bg-white px-2 py-2">
      {items.map((i) => (
        <button
          key={i.label}
          className={
            'flex flex-col items-center gap-0.5 rounded-xl px-4 py-1.5 text-xl ' +
            (i.active ? 'bg-[#ddf4ff]' : '')
          }
          onClick={() => !i.active && alert(`${i.label} is outside v1 scope.`)}
          aria-label={i.label}
          aria-current={i.active ? 'page' : undefined}
        >
          <span aria-hidden>{i.icon}</span>
        </button>
      ))}
    </nav>
  )
}
