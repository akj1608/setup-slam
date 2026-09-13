import { COPY } from '../copy'

export default function Header({ onHome, overallScore, view, onView, user, onLogin, onLogout }) {
  return (
    <header className="border-b border-[var(--color-border)]/80 bg-[var(--color-surface)]/75 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <button type="button" onClick={onHome} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div className="w-9 h-9 rounded-xl btn-primary flex items-center justify-center shadow-lg font-black text-white text-[11px] tracking-tight">
            SS
          </div>
          <div className="text-left">
            <h1 className="text-lg font-bold tracking-tight leading-none">
              Setup <span className="font-[family-name:var(--font-display)] italic bg-gradient-to-r from-orange-300 to-[var(--color-accent)] bg-clip-text text-transparent">Slam</span>
            </h1>
            <p className="text-[10px] text-stone-400 hidden sm:block mt-0.5">{COPY.headerTagline}</p>
          </div>
        </button>

        <nav className="flex items-center gap-1 sm:gap-2">
          <div className="flex p-0.5 rounded-lg bg-white/5 border border-white/8">
            <button
              type="button"
              onClick={() => onView('studio')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                view === 'studio' ? 'bg-white/10 text-white' : 'text-stone-400 hover:text-white'
              }`}
            >
              Studio
            </button>
            <button
              type="button"
              onClick={() => onView('board')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                view === 'board' ? 'bg-white/10 text-white' : 'text-stone-400 hover:text-white'
              }`}
            >
              Leaderboard
            </button>
          </div>

          {typeof overallScore === 'number' && view === 'studio' ? (
            <span className="hidden sm:inline px-3 py-1 rounded-full bg-white/5 text-stone-200 text-xs font-semibold border border-white/10">
              {overallScore}
              <span className="text-stone-500 font-medium ml-1">/ 100</span>
            </span>
          ) : null}

          {user?.needsUsername ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLogin}
                className="text-xs px-3 py-1.5 rounded-lg btn-primary text-white font-medium"
              >
                Pick username
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="text-xs px-3 py-1.5 rounded-lg border border-white/10 text-stone-300 hover:text-white"
              >
                Log out
              </button>
            </div>
          ) : user ? (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs text-stone-400">@{user.username}</span>
              <button
                type="button"
                onClick={onLogout}
                className="text-xs px-3 py-1.5 rounded-lg border border-white/10 text-stone-300 hover:text-white"
              >
                Log out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onLogin}
              className="text-xs px-3 py-1.5 rounded-lg btn-primary text-white font-medium"
            >
              Log in
            </button>
          )}
        </nav>
      </div>
    </header>
  )
}
