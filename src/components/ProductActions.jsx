import { useEffect, useRef, useState } from 'react'
import { copyToClipboard, shareProduct } from '../utils/share'

export default function ProductActions({ product, compact = false }) {
  const [feedback, setFeedback] = useState(null)
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const showFeedback = (msg) => {
    setFeedback(msg)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setFeedback(null), 2000)
  }

  const handleCopyLink = async (e) => {
    e.stopPropagation()
    if (!product.link) return
    const ok = await copyToClipboard(product.link)
    showFeedback(ok ? 'Link copied!' : 'Copy failed')
  }

  const handleShare = async (e) => {
    e.stopPropagation()
    const result = await shareProduct(product)
    if (result.cancelled) return
    showFeedback(result.success ? (result.method === 'share' ? 'Shared!' : 'Link copied!') : 'Share failed')
  }

  const handleView = (e) => {
    e.stopPropagation()
    if (product.link) window.open(product.link, '_blank', 'noopener,noreferrer')
  }

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 relative" onClick={(e) => e.stopPropagation()}>
        {product.link && (
          <>
            <button
              type="button"
              onClick={handleView}
              className="px-2 py-1 rounded-md text-[10px] font-medium btn-primary text-white"
            >
              Buy
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="px-2 py-1 rounded-md text-[10px] font-medium bg-[var(--color-surface-overlay)] text-gray-300 hover:text-white border border-[var(--color-border)]"
            >
              Share
            </button>
          </>
        )}
        {feedback && (
          <span className="absolute -top-6 right-0 text-[10px] text-[var(--color-success)] whitespace-nowrap">
            {feedback}
          </span>
        )}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 relative" onClick={(e) => e.stopPropagation()}>
      {product.link && (
        <>
              <button
                type="button"
                onClick={handleView}
                className="px-3 py-1.5 rounded-lg text-xs font-medium btn-primary text-white transition-all"
              >
            Shop
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-gray-300 hover:text-white transition-colors"
          >
            Copy Link
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-gray-300 hover:text-white transition-colors"
          >
            Share
          </button>
        </>
      )}
      {feedback && (
        <span className="absolute -top-7 left-0 text-xs text-[var(--color-success)]">{feedback}</span>
      )}
    </div>
  )
}
