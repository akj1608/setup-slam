import { getScoreColor, getScoreLabel } from '../utils/imageAnalysis'
import { COPY } from '../copy'

function ScoreRing({ score, label, size = 80 }) {
  const color = getScoreColor(score)
  const radius = (size - 8) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-border)" strokeWidth="4" />
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="transition-all duration-1000 ease-out" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-bold" style={{ color }}>{score}</span>
        </div>
      </div>
      <span className="text-xs text-gray-400">{label}</span>
    </div>
  )
}

export default function AnalysisPanel({ analysis }) {
  if (!analysis) return null

  const { scores = {}, dominantColors, tags, insights, summary, detectedItems, vibe } = analysis

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] p-6 animate-fade-up">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-semibold">{COPY.analysisTitle}</h3>
              {vibe && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)] capitalize">
                  {vibe}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-400">
              Overall: <span style={{ color: getScoreColor(scores.overall) }} className="font-medium">{getScoreLabel(scores.overall)}</span>
              <span className="text-stone-500"> · {COPY.scoreLocked}</span>
            </p>
          </div>
          <ScoreRing score={scores.overall} label="Overall" size={72} />
        </div>

        {summary && (
          <p className="text-sm text-gray-300 leading-relaxed mb-6 p-4 rounded-xl bg-[var(--color-surface-overlay)] border border-[var(--color-border)]">
            {summary}
          </p>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <ScoreRing score={scores.lighting} label="Lighting" size={64} />
          <ScoreRing score={scores.organization} label="Organization" size={64} />
          <ScoreRing score={scores.aesthetics} label="Aesthetics" size={64} />
          <ScoreRing score={scores.balance} label="Balance" size={64} />
        </div>
      </div>

      {detectedItems?.length > 0 && (
        <div className="rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] p-5 animate-fade-up stagger-1">
          <h3 className="text-sm font-semibold mb-3 text-stone-300">{COPY.onDesk}</h3>
          <div className="flex flex-wrap gap-2">
            {detectedItems.map((item) => (
              <span key={item} className="px-3 py-1 rounded-full text-xs bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-gray-300 capitalize">
                {item}
              </span>
            ))}
          </div>
        </div>
      )}

      {dominantColors?.length > 0 && (
        <div className="rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] p-6 animate-fade-up stagger-1">
          <h3 className="text-sm font-semibold mb-3 text-stone-300">{COPY.palette}</h3>
          <div className="flex gap-2">
            {dominantColors.map((c, i) => (
              <div key={i} className="flex-1 group relative">
                <div className="h-10 rounded-lg border border-white/10 transition-transform group-hover:scale-105" style={{ backgroundColor: c.hex }} />
                <span className="text-[10px] text-gray-500 mt-1 block text-center truncate">{c.name || c.hex}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tags?.length > 0 && (
        <div className="flex flex-wrap gap-2 animate-fade-up stagger-2">
          {tags.map((tag) => (
            <span key={tag} className="px-3 py-1 rounded-full text-xs font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-gray-300 capitalize">
              {tag.replace('-', ' ')}
            </span>
          ))}
        </div>
      )}

      {insights?.length > 0 && (
      <div className="space-y-3 animate-fade-up stagger-3">
        <h3 className="text-sm font-semibold text-stone-300">{COPY.insights}</h3>
        {insights.map((insight, i) => (
          <div
            key={i}
            className={`rounded-xl p-4 border ${
              insight.type === 'success'
                ? 'bg-green-500/5 border-green-500/20'
                : insight.type === 'warning'
                  ? 'bg-amber-500/5 border-amber-500/20'
                  : 'bg-blue-500/5 border-blue-500/20'
            }`}
          >
            <p className="text-sm font-medium mb-1">{insight.title}</p>
            <p className="text-xs text-stone-400 leading-relaxed">{insight.detail}</p>
          </div>
        ))}
      </div>
      )}
    </div>
  )
}
