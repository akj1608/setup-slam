import { useEffect, useRef, useState } from 'react'
import { buildCompositePreview } from '../utils/aiPreview'
import { COPY } from '../copy'

export default function PreviewCanvas({
  imageSrc,
  activeProducts,
  stylePreset,
  showComparison,
  onToggleComparison,
  onToggleProduct,
}) {
  const [previewUrl, setPreviewUrl] = useState(null)
  const [sliderPos, setSliderPos] = useState(38)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')
  const [ratio, setRatio] = useState(16 / 10)
  const containerRef = useRef(null)
  const isDragging = useRef(false)
  const debounceRef = useRef(null)

  useEffect(() => {
    if (!imageSrc) return
    const img = new Image()
    img.onload = () => {
      if (img.width && img.height) setRatio(img.width / img.height)
    }
    img.src = imageSrc
  }, [imageSrc])

  useEffect(() => {
    if (!imageSrc) return

    let cancelled = false
    clearTimeout(debounceRef.current)

    debounceRef.current = setTimeout(async () => {
      if (activeProducts.length === 0) {
        setPreviewUrl(imageSrc)
        setIsGenerating(false)
        setError('')
        return
      }

      setIsGenerating(true)
      setError('')

      try {
        const localPreview = await buildCompositePreview(imageSrc, activeProducts, stylePreset)
        if (cancelled) return
        setPreviewUrl(localPreview)
      } catch (err) {
        console.error('Preview generation failed:', err)
        if (cancelled) return
        setPreviewUrl(imageSrc)
        setError(COPY.previewError)
      } finally {
        if (!cancelled) setIsGenerating(false)
      }
    }, activeProducts.length > 0 ? 160 : 40)

    return () => {
      cancelled = true
      clearTimeout(debounceRef.current)
    }
  }, [imageSrc, activeProducts, stylePreset])

  const hasUpgrades = activeProducts.length > 0
  const compare = showComparison && hasUpgrades && previewUrl

  const handleSliderMove = (clientX) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const pos = ((clientX - rect.left) / rect.width) * 100
    setSliderPos(Math.max(8, Math.min(92, pos)))
  }

  const onPointerDown = (e) => {
    if (!compare) return
    isDragging.current = true
    e.currentTarget.setPointerCapture?.(e.pointerId)
    handleSliderMove(e.clientX)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{COPY.previewTitle}</h3>
          <p className="text-xs text-stone-400 mt-1 max-w-md leading-relaxed">
            {hasUpgrades ? COPY.previewHint : COPY.previewEmpty}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs shrink-0">
          {isGenerating && (
            <span className="px-2 py-1 rounded-full bg-[var(--color-accent-soft)] text-orange-200">
              {COPY.previewPlacing}
            </span>
          )}
          {hasUpgrades && !isGenerating && (
            <span className="px-2 py-1 rounded-full bg-white/5 text-stone-300 border border-white/10">
              {COPY.previewBadge(activeProducts.length)}
            </span>
          )}
          {hasUpgrades && onToggleComparison && (
            <button
              type="button"
              onClick={onToggleComparison}
              className={`px-2.5 py-1 rounded-full font-medium border transition-colors ${
                showComparison
                  ? 'border-orange-400/30 bg-[var(--color-accent-soft)] text-orange-100'
                  : 'border-white/10 bg-white/5 text-stone-400'
              }`}
            >
              {showComparison ? COPY.compareOn : COPY.compareOff}
            </button>
          )}
        </div>
      </div>

      <div
        ref={containerRef}
        className={`relative rounded-2xl overflow-hidden border border-white/10 bg-black/40 w-full max-h-[70vh] ${compare ? 'cursor-ew-resize touch-none' : ''}`}
        style={{ aspectRatio: String(ratio) }}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => isDragging.current && handleSliderMove(e.clientX)}
        onPointerUp={() => { isDragging.current = false }}
        onPointerCancel={() => { isDragging.current = false }}
      >
        {isGenerating && !previewUrl ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-stone-400 gap-3">
            <div className="w-10 h-10 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm">{COPY.previewPlacing}</p>
          </div>
        ) : compare ? (
          <>
            <img src={imageSrc} alt="Your desk before upgrades" className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none" />
            <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}>
              <img src={previewUrl} alt="Desk with upgrades overlaid" className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none" />
            </div>
            <div className="absolute top-0 bottom-0 z-10 pointer-events-none" style={{ left: `${sliderPos}%` }}>
              <div className="absolute inset-y-0 -left-px w-0.5 bg-white/90 shadow-[0_0_12px_rgba(0,0,0,0.45)]" />
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white text-stone-800 shadow-xl flex items-center justify-center text-sm font-semibold">
                ⟷
              </div>
            </div>
            <div className="absolute top-3 left-3 px-2 py-1 rounded-md bg-black/65 text-[11px] tracking-wide backdrop-blur-sm pointer-events-none">
              {COPY.scoreNow}
            </div>
            <div className="absolute top-3 right-3 px-2 py-1 rounded-md bg-[var(--color-accent)]/90 text-[11px] tracking-wide backdrop-blur-sm pointer-events-none">
              {COPY.scoreWith}
            </div>
          </>
        ) : previewUrl ? (
          <>
            <img src={previewUrl} alt="Desk preview" className="absolute inset-0 w-full h-full object-cover" />
            {!hasUpgrades && (
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/85 to-transparent">
                <p className="text-sm text-stone-100">{COPY.previewEmpty}</p>
              </div>
            )}
          </>
        ) : null}
      </div>

      {compare && (
        <label className="sr-only">
          {COPY.compareOn}
          <input
            type="range"
            min="8"
            max="92"
            value={sliderPos}
            onChange={(e) => setSliderPos(Number(e.target.value))}
            aria-label="Now versus with overlays"
          />
        </label>
      )}

      {hasUpgrades && (
        <div className="flex flex-wrap gap-1.5">
          {activeProducts.map((product) => (
            <button
              key={product.id}
              type="button"
              onClick={() => onToggleProduct?.(product)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-stone-200 hover:border-orange-400/40 hover:text-white transition-colors"
            >
              {product.name}
              <span className="text-stone-500 ml-1.5">×</span>
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}

      {previewUrl && hasUpgrades && !isGenerating && (
        <a
          href={previewUrl}
          download="setup-slam-preview.jpg"
          className="block text-center px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-stone-200 hover:border-orange-400/40 hover:text-white transition-colors"
        >
          {COPY.downloadPreview}
        </a>
      )}
    </div>
  )
}
