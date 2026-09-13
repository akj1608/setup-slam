import { getScoreColor, getScoreLabel } from '../utils/imageAnalysis'
import { COPY } from '../copy'

function ScoreBar({ label, before, after }) {
  const improved = after > before
  const delta = after - before

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-400">{label}</span>
        <div className="flex items-center gap-2">
          <span className="text-gray-500">{before}</span>
          <span className="text-gray-600">→</span>
          <span className="font-semibold" style={{ color: getScoreColor(after) }}>{after}</span>
          {delta !== 0 && (
            <span className={`text-[10px] font-medium ${improved ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}`}>
              {delta > 0 ? '+' : ''}{delta}
            </span>
          )}
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-[var(--color-border)] overflow-hidden flex">
        <div className="h-full bg-gray-600 transition-all" style={{ width: `${before}%` }} />
        <div
          className="h-full transition-all"
          style={{ width: `${Math.max(0, after - before)}%`, backgroundColor: getScoreColor(after) }}
        />
      </div>
    </div>
  )
}

export default function ProjectedScores({ originalAnalysis, previewAnalysis }) {
  if (!originalAnalysis || !previewAnalysis) return null

  const before = originalAnalysis.scores
  const after = previewAnalysis.scores
  const overallDelta = after.overall - before.overall

  return (
    <div className="rounded-2xl border border-orange-400/20 bg-gradient-to-br from-orange-500/8 to-violet-500/8 p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold">{COPY.upgradedTitle}</h3>
          <p className="text-xs text-stone-400">{COPY.upgradedHint}</p>
        </div>
        <div className="text-right">
          <p className={`text-2xl font-bold ${overallDelta > 0 ? 'text-[var(--color-success)]' : 'text-white'}`}>
            {overallDelta > 0 ? '+' : ''}{overallDelta}
            <span className="text-sm text-gray-400 font-normal ml-1">pts</span>
          </p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-4">
        <div className="text-center p-3 rounded-xl bg-[var(--color-surface-overlay)] border border-[var(--color-border)]">
          <p className="text-[10px] text-stone-400 uppercase tracking-wide mb-1">{COPY.scoreNow}</p>
          <p className="text-2xl font-bold" style={{ color: getScoreColor(before.overall) }}>{before.overall}</p>
          <p className="text-xs text-gray-500">{getScoreLabel(before.overall)}</p>
        </div>
        <div className="text-center p-3 rounded-xl bg-[var(--color-surface-overlay)] border border-[var(--color-accent)]/30">
          <p className="text-[10px] text-[var(--color-accent)] uppercase tracking-wide mb-1">{COPY.scoreWith}</p>
          <p className="text-2xl font-bold" style={{ color: getScoreColor(after.overall) }}>{after.overall}</p>
          <p className="text-xs text-gray-500">{getScoreLabel(after.overall)}</p>
        </div>
      </div>

      <div className="space-y-3">
        <ScoreBar label="Lighting" before={before.lighting} after={after.lighting} />
        <ScoreBar label="Organization" before={before.organization} after={after.organization} />
        <ScoreBar label="Aesthetics" before={before.aesthetics} after={after.aesthetics} />
        <ScoreBar label="Balance" before={before.balance} after={after.balance} />
      </div>

      {previewAnalysis.summary && (
        <p className="text-xs text-gray-400 mt-4 pt-4 border-t border-[var(--color-border)] leading-relaxed">
          {previewAnalysis.summary}
        </p>
      )}
    </div>
  )
}
