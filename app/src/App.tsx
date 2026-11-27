import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import * as api from './lib/api'
import type { Course, FinishResult, Level, Unit, UserStats } from './lib/types'
import { AuthScreen } from './screens/AuthScreen'
import { PathScreen } from './screens/PathScreen'
import { LessonScreen } from './screens/LessonScreen'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [demoMode, setDemoMode] = useState(false)

  useEffect(() => {
    // Decide whether the backend is reachable before asking for a session:
    // if it is not, there is nothing to sign in to, so we go straight into the
    // local demo rather than showing a broken auth form.
    void (async () => {
      const reachable = await api.probeBackend()
      if (!reachable) {
        setDemoMode(true)
        setLoading(false)
        return
      }
      const { data } = await supabase.auth.getSession()
      setSession(data.session)
      setLoading(false)
    })()

    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <span className="animate-pulse text-4xl">🦜</span>
      </div>
    )
  }
  if (!demoMode && !session) return <AuthScreen />
  return <Main key={demoMode ? 'demo' : session?.user.id} demoMode={demoMode} />
}

function Main({ demoMode }: { demoMode: boolean }) {
  const [course, setCourse] = useState<Course | null>(null)
  const [units, setUnits] = useState<Unit[]>([])
  const [stats, setStats] = useState<UserStats | null>(null)
  const [completed, setCompleted] = useState<Set<string>>(new Set())
  const [active, setActive] = useState<{ level: Level; title: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const c = await api.fetchCourse()
      if (!c) {
        setError('No course found. Run the seed script against your Supabase project.')
        return
      }
      const [path, s, progress] = await Promise.all([
        api.fetchPath(c.id),
        api.fetchStats(),
        api.fetchProgress(),
      ])
      setCourse(c)
      setUnits(path)
      setStats(s)
      setCompleted(new Set(progress.map((p) => p.level_id)))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const startLevel = (levelId: string, title: string) => {
    for (const u of units) {
      const lv = u.levels.find((l) => l.id === levelId)
      if (lv) {
        setActive({ level: lv, title })
        return
      }
    }
  }

  const onFinished = async (_r: FinishResult) => {
    setActive(null)
    await load()
  }

  if (error) {
    return (
      <div className="mx-auto grid min-h-dvh max-w-[430px] place-items-center px-6 text-center">
        <div>
          <p className="mb-2 text-4xl">⚠️</p>
          <p className="font-bold text-cardinal">{error}</p>
          <button className="btn-3d btn-blue mt-4 h-11 px-4 text-sm" onClick={() => void load()}>
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <span className="animate-pulse text-4xl">🦜</span>
      </div>
    )
  }

  if (active) {
    return (
      <LessonScreen
        level={active.level}
        onExit={() => setActive(null)}
        onFinished={onFinished}
      />
    )
  }

  return (
    <PathScreen
      demo={demoMode}
      course={course}
      units={units}
      stats={stats}
      completed={completed}
      onStartLevel={startLevel}
    />
  )
}
