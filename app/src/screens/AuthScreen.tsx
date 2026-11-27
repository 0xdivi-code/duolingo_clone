import { useState } from 'react'
import { supabase } from '../lib/supabase'

type Mode = 'signin' | 'signup'

/**
 * Email + password auth. Chosen over magic links because the preview app is
 * served from a dynamic origin and there is no inbox in this environment.
 * `mailer_autoconfirm` is enabled on the project so sign-up returns a session
 * immediately.
 */
export function AuthScreen() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)

    const result =
      mode === 'signin'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password })

    setBusy(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    if (mode === 'signup' && !result.data.session) {
      setNotice('Check your inbox to confirm the account, then sign in.')
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center gap-6 px-6 py-10">
      <div className="text-center">
        <div className="mb-1 text-6xl" aria-hidden>
          🦜
        </div>
        <h1 className="text-3xl font-extrabold text-feather">Lingo Clone</h1>
        <p className="mt-1 font-bold text-wolf">Learn Spanish, one path at a time.</p>
      </div>

      {/* mode switch */}
      <div className="flex rounded-2xl border-2 border-hare p-1">
        {(['signin', 'signup'] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m)
              setError(null)
              setNotice(null)
            }}
            className={
              'flex-1 rounded-xl py-2 text-sm font-extrabold uppercase tracking-wide transition-colors ' +
              (mode === m ? 'bg-feather text-white' : 'text-wolf')
            }
          >
            {m === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="text-xs font-extrabold uppercase tracking-wide text-wolf" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="h-12 rounded-2xl border-2 border-hare px-4 font-bold text-eel outline-none focus:border-macaw"
        />
        <label className="text-xs font-extrabold uppercase tracking-wide text-wolf" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={6}
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          className="h-12 rounded-2xl border-2 border-hare px-4 font-bold text-eel outline-none focus:border-macaw"
        />
        <button className="btn-3d btn-green mt-1 h-12 text-base" disabled={busy || !email || password.length < 6}>
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
        </button>
      </form>

      {notice && (
        <p className="rounded-xl border-2 border-macaw bg-[#ddf4ff] px-3 py-2 text-sm font-bold text-macaw">
          {notice}
        </p>
      )}
      {error && (
        <p className="rounded-xl border-2 border-cardinal bg-wrong-bg px-3 py-2 text-sm font-bold text-[#ea2b2b]">
          {error}
        </p>
      )}

      <p className="text-center text-[11px] font-bold leading-relaxed text-hare">
        A learning clone. Not affiliated with Duolingo. All lesson copy is authored for this project.
      </p>
    </div>
  )
}
