import { useMemo } from 'react'
import type { Course, Unit, UserStats } from '../lib/types'

/**
 * A real overview screen: what the learner has earned so far, per-unit
 * completion, and the account actions that actually exist. No shop, no
 * purchases, no premium tier — none of those are implemented, so none of them
 * are advertised.
 */
export function ProfileScreen({
  demo,
  course,
  units,
  stats,
  completed,
  onBack,
  onSignOut,
  onResetDemo,
  onReconnect,
}: {
  demo: boolean
  course: Course
  units: Unit[]
  stats: UserStats | null
  completed: Set<string>
  onBack: () => void
  onSignOut: () => void
  onResetDemo: () => void
  onReconnect: () => void
}) {
  const perUnit = useMemo(
    () =>
      units.map((u) => {
        const d = u.levels.filter((l) => completed.has(l.id)).length
        return { unit: u, done: d, total: u.levels.length }
      }),
    [units, completed],
  )
  const total = useMemo(() => perUnit.reduce((n, u) => n + u.total, 0), [perUnit])
  const done = useMemo(() => perUnit.reduce((n, u) => n + u.done, 0), [perUnit])

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[480px] bg-white pb-10">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-hare bg-white/95 px-4 py-3 backdrop-blur">
        <button
          onClick={onBack}
          aria-label="Back to path"
          className="grid size-10 shrink-0 place-items-center rounded-full text-xl font-extrabold text-wolf transition-colors hover:bg-polar"
        >
          ←
        </button>
        <h1 className="text-lg font-extrabold text-eel">Profile</h1>
      </header>

      <div className="flex flex-col gap-6 px-4 py-6">
        <section className="flex items-center gap-4">
          <div className="grid size-16 shrink-0 place-items-center rounded-full bg-feather text-3xl text-white">
            <span aria-hidden>🙂</span>
          </div>
          <div className="min-w-0">
            <p className="truncate text-xl font-extrabold text-eel">
              {demo ? 'Guest learner' : 'Your account'}
            </p>
            <p className="text-sm font-bold text-wolf">
              {course.flag_emoji} {course.name} · {course.native_name}
            </p>
          </div>
        </section>

        <section className="grid grid-cols-3 gap-2.5">
          <Tile label="Total XP" value={stats?.total_xp ?? 0} accent="text-fox" />
          <Tile label="Streak" value={stats?.current_streak ?? 0} accent="text-fox" />
          <Tile label="Lessons" value={done} accent="text-feather" />
        </section>

        <section>
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-wolf">
            Course progress
          </h2>
          <div className="flex flex-col gap-3">
            {perUnit.map(({ unit, done: d, total: t }) => (
              <div key={unit.id} className="rounded-2xl border-2 border-hare p-3.5">
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <p className="truncate text-sm font-extrabold text-eel">{unit.goal}</p>
                  <p className="shrink-0 text-sm font-extrabold tabular-nums text-wolf">
                    {d}/{t}
                  </p>
                </div>
                <div
                  className="h-3 w-full overflow-hidden rounded-full bg-hare"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={t}
                  aria-valuenow={d}
                  aria-label={`${unit.title} progress`}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{
                      width: `${t === 0 ? 0 : Math.round((d / t) * 100)}%`,
                      backgroundColor: unit.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-polar p-4">
          <h2 className="mb-1 text-sm font-extrabold uppercase tracking-wide text-wolf">
            {demo ? 'Offline demo' : 'Signed in'}
          </h2>
          <p className="text-sm font-bold leading-relaxed text-wolf">
            {demo
              ? 'You are learning as a guest. Progress is stored in this browser and disappears if you clear site data. Sign in on a device that can reach the server to keep progress across devices.'
              : `Progress is saved to your account: ${total} lessons total, ${done} complete.`}
          </p>
        </section>

        <section className="flex flex-col gap-3">
          {demo ? (
            <>
              <button className="btn-3d btn-blue min-h-12 w-full px-4 text-sm" onClick={onReconnect}>
                Try connecting again
              </button>
              <button className="btn-3d btn-white min-h-12 w-full px-4 text-sm" onClick={onResetDemo}>
                Reset demo progress
              </button>
            </>
          ) : (
            <button className="btn-3d btn-white min-h-12 w-full px-4 text-sm" onClick={onSignOut}>
              Sign out
            </button>
          )}
        </section>

        <p className="text-center text-[11px] font-bold leading-relaxed text-[#afafaf]">
          A learning clone. Not affiliated with Duolingo.
        </p>
      </div>
    </div>
  )
}

function Tile({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="rounded-2xl border-2 border-hare p-3 text-center">
      <p className={`text-2xl font-extrabold tabular-nums ${accent}`}>{value}</p>
      <p className="text-[11px] font-extrabold uppercase tracking-wide text-wolf">{label}</p>
    </div>
  )
}
