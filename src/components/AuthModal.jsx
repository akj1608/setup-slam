import { useEffect, useState } from 'react'
import { checkUsername, fetchProviders, saveUsername, startOAuth } from '../utils/authApi'
import { COPY } from '../copy'

const PROVIDERS = [
  { id: 'google', label: 'Continue with Google' },
  { id: 'github', label: 'Continue with GitHub' },
  { id: 'x', label: 'Continue with X' },
]

export default function AuthModal({ user, authError = '', onClose, onSuccess }) {
  const pickName = Boolean(user?.needsUsername)
  const [providers, setProviders] = useState({ google: false, github: false, x: false })
  const [username, setUsername] = useState(user?.suggestedUsername || '')
  const [hint, setHint] = useState('')
  const [available, setAvailable] = useState(null)
  const [error, setError] = useState(authError)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetchProviders().then(setProviders)
  }, [])

  useEffect(() => {
    if (user?.suggestedUsername && !username) setUsername(user.suggestedUsername)
  }, [user?.suggestedUsername])

  useEffect(() => {
    if (!pickName) return undefined
    const value = username.trim()
    if (value.length < 3) {
      setAvailable(null)
      setHint('')
      return undefined
    }
    const t = setTimeout(async () => {
      try {
        const result = await checkUsername(value)
        setAvailable(result.available)
        setHint(result.reason || (result.available ? 'Available' : ''))
      } catch (err) {
        setHint(err.message)
        setAvailable(false)
      }
    }, 280)
    return () => clearTimeout(t)
  }, [username, pickName])

  const claim = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const next = await saveUsername(username.trim())
      onSuccess(next)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const enabledCount = PROVIDERS.filter((p) => providers[p.id]).length

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/70" onClick={onClose} aria-label="Close" />
      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-[var(--color-surface)] p-6 shadow-2xl">
        <p className="text-[11px] uppercase tracking-[0.18em] text-orange-300/80 mb-1">{COPY.authKicker}</p>
        <h2 className="text-2xl font-bold mb-1">{pickName ? COPY.authUsernameTitle : COPY.authLoginTitle}</h2>
        <p className="text-sm text-stone-400 mb-5">
          {pickName ? COPY.authUsernameBody : COPY.authBody}
        </p>

        {error && <p className="text-sm text-red-300 mb-4">{error}</p>}

        {pickName ? (
          <form onSubmit={claim} className="space-y-3">
            <label className="block text-xs text-stone-400">
              Username
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500 text-sm">@</span>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white outline-none focus:border-orange-400/40"
                  minLength={3}
                  maxLength={20}
                  required
                />
              </div>
            </label>
            {hint && (
              <p className={`text-xs ${available ? 'text-emerald-300' : 'text-stone-400'}`}>{hint}</p>
            )}
            <button
              type="submit"
              disabled={busy || available === false}
              className="w-full py-3 rounded-xl btn-primary text-white font-medium text-sm disabled:opacity-50"
            >
              {busy ? 'Saving…' : COPY.authUsernameCta}
            </button>
            <p className="text-[11px] text-stone-500 text-center">{COPY.authUsernameHint}</p>
          </form>
        ) : (
          <div className="space-y-2.5">
            {enabledCount === 0 && (
              <p className="text-sm text-amber-200/90 rounded-xl border border-amber-400/20 bg-amber-500/10 px-3 py-3">
                {COPY.authUnconfigured}
              </p>
            )}
            {PROVIDERS.map((p) => {
              const on = providers[p.id]
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={!on}
                  onClick={() => startOAuth(p.id)}
                  className="w-full py-3 rounded-xl border border-white/12 bg-white/5 text-sm font-medium text-white hover:border-orange-400/40 hover:bg-white/8 transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  {p.label}
                </button>
              )
            })}
            <p className="text-[11px] text-stone-500 text-center pt-2">{COPY.authProvidersNote}</p>
          </div>
        )}
      </div>
    </div>
  )
}
