import { useState } from 'react'
import { shareProducts } from '../utils/share'
import { COPY } from '../copy'

export default function ShareProductList({ products }) {
  const [feedback, setFeedback] = useState(null)

  if (!products?.length) return null

  const handleShareAll = async () => {
    const result = await shareProducts(products)
    if (result.cancelled) return
    setFeedback(result.success ? COPY.shareDone : 'Couldn’t copy the list')
    setTimeout(() => setFeedback(null), 2500)
  }

  return (
    <div className="rounded-xl bg-[var(--color-surface-overlay)] border border-[var(--color-border)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <p className="text-sm font-medium">{COPY.shareTitle}</p>
        <p className="text-xs text-stone-400">{COPY.shareBody(products.length)}</p>
      </div>
      <div className="flex items-center gap-2">
        {feedback && (
          <span className="text-xs text-[var(--color-success)]">{feedback}</span>
        )}
        <button
          type="button"
          onClick={handleShareAll}
          className="px-4 py-2 rounded-xl text-sm font-medium btn-primary text-white transition-all whitespace-nowrap"
        >
          {COPY.shareCta}
        </button>
      </div>
    </div>
  )
}
