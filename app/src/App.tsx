import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import * as api from './lib/api'
import type { BackendMode } from './lib/api'
import type { Course, Level, Unit, UserStats } from './lib/types'
import { demo } from './lib/demo'
import { AuthScreen } from './screens/AuthScreen'
import { PathScreen } from './screens/PathScreen'
import { LessonScreen } from './screens/LessonScreen'
import { ProfileScreen } from './screens/ProfileScreen'

type Route = { name: 'path' } | { name: 'profile' } | { name: 'lesson'; level: Level; title: string }

export default function App() {
  const [mode, setMode] = useState<BackendMode>('unknown')
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    void (async () => {
      const resolved = await api.probeBackend()
      if (cancelled) return

      if (resolved === 'demo') {
        setMode('demo')
        setLoading(false)
        return
      }

      const { data } = await supabase.auth.getSession()
      if (cancelled) return
      setSession(data.session)
      setMode('backend')
      setLoading(false)
    })()

    // A session can only be trusted when the backend is reachable.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      if (api.backendMode() === 'demo') return
      setSession(next)
    })

    return () => {
      cancelled = true
      sub.subscription.unsubscribe()
    }
  }, [attempt])

  /**
   * A one-off network failure at boot must not pin the app to the offline store
   * for the whole session. Re-probing keeps demo progress from silently
   * diverging from an account that was reachable all along.
   */
  const reconnect = useCallback(() => {
    api.resetBackendMode()
    setMode('unknown')
    setLoading(true)
    setAttempt((n) => n + 1)
  }, [])

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <span className="animate-pulse text-4xl" aria-hidden>
          🦜
        </span>
      </div>
    )
  }

  if (mode === 'demo') {
    return <Main key="demo" demo onReconnect={reconnect} />
  }

  if (!session) return <AuthScreen />

  return <Main key={session.user.id} demo={false} onReconnect={reconnect} />
}

function Main({
  demo: isDemo,
  onReconnect,
}: {
  demo: boolean
  onReconnect: () => void
}) {
  const [course, setCourse] = useState<Course | null>(null)
  const [units, setUnits] = useState<Unit[]>([])
  const [stats, setStats] = useState<UserStats | null>(null)
  const [completed, setCompleted] = useState<Set<string>>(new Set())
  const [route, setRoute] = useState<Route>({ name: 'path' })
  const [loadError, setLoadError] = useState<string | null>(null)
  const [degraded, setDegraded] = useState(!isDemo && api.backendMode() === 'demo')

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      const c = await api.fetchCourse()
      if (!c) {
        setLoadError('No course found. Seed the database, or use offline demo mode.')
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
      const msg = e instanceof Error ? e.message : String(e)
      // Mid-session network loss: switch to the offline store instead of
      // dead-ending, and say so rather than pretending it synced.
      if (!isDemo) {
        api.degradeToDemo('Lost connection to the server')
        setDegraded(true)
      }

      setLoadError(msg)
    }
  }, [isDemo])

  useEffect(() => {
    void load()
  }, [load])

  // Re-read progress whenever the user comes back to the path after a lesson.
  const [returnedFromLesson, setReturnedFromLesson] = useState(false)
  useEffect(() => {
    if (!returnedFromLesson || route.name !== 'path' || !course) return
    void (async () => {
      try {
        const progress = await api.fetchProgress()
        setCompleted(new Set(progress.map((p) => p.level_id)))
        setStats(await api.fetchStats())
      } catch {
        /* keep the last known state; the path stays usable */
      } finally {
        setReturnedFromLesson(false)
      }
    })()
  }, [returnedFromLesson, route.name, course])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setRoute({ name: 'path' })
  }, [])

  const resetDemo = useCallback(async () => {
    demo.reset()
    setRoute({ name: 'path' })
    await load()
  }, [load])

  if (loadError && !course) {
    return (
      <div className="mx-auto grid min-h-dvh max-w-[430px] place-items-center px-6 text-center">
        <div>
          <p className="mb-2 text-4xl" aria-hidden>
            ⚠️
          </p>
          <p className="mb-4 font-bold text-eel">{loadError}</p>
          <button className="btn-3d btn-blue h-11 px-5 text-sm" onClick={() => void load()}>
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <span className="animate-pulse text-4xl" aria-hidden>
          🦜
        </span>
      </div>
    )
  }

  if (route.name === 'lesson') {
    return (
      <LessonScreen
        level={route.level}
        onExit={() => setRoute({ name: 'path' })}
        onFinished={() => {
          setReturnedFromLesson(true)
          setRoute({ name: 'path' })
        }}
      />
    )
  }

  if (route.name === 'profile') {
    return (
      <ProfileScreen
        demo={isDemo || degraded}
        course={course}
        units={units}
        stats={stats}
        completed={completed}
        onBack={() => setRoute({ name: 'path' })}
        onSignOut={() => void signOut()}
        onResetDemo={() => void resetDemo()}
        onReconnect={onReconnect}
      />
    )
  }

  return (
    <PathScreen
      demo={isDemo || degraded}
      demoReason={api.demoReason()}
      course={course}
      units={units}
      stats={stats}
      completed={completed}
      onStartLevel={(level, title) => setRoute({ name: 'lesson', level, title })}
      onOpenProfile={() => setRoute({ name: 'profile' })}
      onReconnect={onReconnect}
    />
  )
}
