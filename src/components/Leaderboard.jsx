import { useEffect, useState } from 'react'
import { fetchLeaderboard, voteSetup, isSignedIn } from '../utils/authApi'
import { COPY } from '../copy'
import { getScoreColor } from '../utils/imageAnalysis'

function formatRoast(text = '') {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="text-orange-200">{part.slice(2, -2)}</strong>
    }
    return part
  })
}

export default function Leaderboard({ user, onNeedLogin }) {
  const [sort, setSort] = useState('votes')
  const [setups, setSetups] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async (nextSort = sort) => {
    setLoading(true)
    setError('')
    try {
      setSetups(await fetchLeaderboard(nextSort))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(sort)
  }, [sort, user?.id])

  const onVote = async (id) => {
    if (!isSignedIn(user)) {
      onNeedLogin()
      return
    }
    try {
      const updated = await voteSetup(id)
      setSetups((prev) => prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s)))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-orange-300/80 mb-1">{COPY.boardKicker}</p>
          <h2 className="text-3xl font-bold">{COPY.boardTitle}</h2>
          <p className="text-sm text-stone-400 mt-2 max-w-xl">{COPY.boardBody}</p>
        </div>
        <div className="flex gap-1 p-1 rounded-xl bg-white/5 border border-white/8 w-fit">
          {[
            { id: 'votes', label: 'Most upvoted' },
            { id: 'score', label: 'Highest score' },
            { id: 'new', label: 'Newest' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSort(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                sort === opt.id ? 'btn-primary text-white' : 'text-stone-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-300">{error}</p>}
      {loading && <p className="text-sm text-stone-500">Loading desks…</p>}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {setups.map((setup, index) => (
          <article
            key={setup.id}
            className="rounded-2xl overflow-hidden border border-white/10 bg-[var(--color-surface-raised)] flex flex-col"
          >
            <div className="relative aspect-[16/10] bg-black/40">
              <img src={setup.thumbUrl} alt="" className="w-full h-full object-cover" />
              <span className="absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/60 text-white">
                #{index + 1}
              </span>
              <span
                className="absolute top-2 right-2 text-sm font-bold px-2 py-0.5 rounded-full bg-black/60"
                style={{ color: getScoreColor(setup.scores.overall) }}
              >
                {setup.scores.overall}
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="font-semibold text-sm truncate">{setup.title}</h3>
                {setup.vibe && <span className="text-[10px] text-orange-200/80 capitalize">{setup.vibe}</span>}
              </div>
              <p className="text-[11px] text-stone-500 mb-3">@{setup.username}</p>
              <p className="text-xs text-stone-300 leading-relaxed line-clamp-4 mb-4 whitespace-pre-wrap">
                {formatRoast(setup.roast)}
              </p>
              <div className="mt-auto flex items-center justify-between">
                <span className="text-[10px] text-stone-500">
                  L {setup.scores.lighting} · O {setup.scores.organization} · A {setup.scores.aesthetics}
                </span>
                <button
                  type="button"
                  onClick={() => onVote(setup.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    setup.voted
                      ? 'border-orange-400/40 bg-orange-500/15 text-orange-100'
                      : 'border-white/10 text-stone-300 hover:border-orange-400/30'
                  }`}
                >
                  ▲ {setup.votes}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
