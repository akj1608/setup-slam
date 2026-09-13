import { useEffect, useState } from 'react'
import { getRoast } from '../utils/aiChat'
import { craftRoast, roastVariantCount } from '../utils/roasts'
import { COPY } from '../copy'

function formatText(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="text-orange-200 font-semibold">{part.slice(2, -2)}</strong>
    }
    return part
  })
}

export default function SetupRoast({ analysis, suggestions, activeProducts, stylePreset, suggestionData, onRoastChange }) {
  const [roast, setRoast] = useState(() => (analysis ? craftRoast(analysis, 0) : ''))
  const [variant, setVariant] = useState(0)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!analysis) return
    const text = craftRoast(analysis, 0)
    setRoast(text)
    setVariant(0)
    onRoastChange?.(text)
  }, [analysis?.fingerprint, analysis?.scores?.overall])

  const remix = async () => {
    if (!analysis) return
    setLoading(true)
    const next = variant + 1
    try {
      const result = await getRoast({ analysis, suggestions, activeProducts, stylePreset, suggestionData })
      setRoast(result)
      onRoastChange?.(result)
      setVariant(next)
    } catch {
      const text = craftRoast(analysis, next % roastVariantCount())
      setRoast(text)
      onRoastChange?.(text)
      setVariant(next)
    } finally {
      setLoading(false)
    }
  }

  if (!analysis) return null

  return (
    <div className="rounded-3xl border border-orange-400/20 bg-gradient-to-br from-orange-500/12 via-red-500/5 to-transparent overflow-hidden">
      <div className="px-5 py-4 border-b border-orange-400/10 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-orange-300/80">{COPY.roastKicker}</p>
          <h3 className="text-lg font-semibold text-orange-100 font-[family-name:var(--font-display)] italic">
            {COPY.roastTitle}
          </h3>
        </div>
        <button
          type="button"
          onClick={remix}
          disabled={loading}
          className="text-xs px-3 py-1.5 rounded-lg bg-orange-500/15 text-orange-200 border border-orange-400/20 hover:bg-orange-500/25 transition-colors disabled:opacity-40"
        >
          {loading ? COPY.roastCooking : COPY.roastAgain}
        </button>
      </div>

      <div className="px-5 py-5 min-h-[132px]">
        {loading ? (
          <div className="flex items-center gap-3 text-sm text-stone-400">
            <div className="w-5 h-5 border-2 border-orange-400 border-t-transparent rounded-full animate-spin" />
            {COPY.roastThinking}
          </div>
        ) : roast ? (
          <div className="text-sm sm:text-[15px] text-stone-200 leading-relaxed whitespace-pre-wrap">
            {formatText(roast)}
          </div>
        ) : null}
      </div>
    </div>
  )
}
