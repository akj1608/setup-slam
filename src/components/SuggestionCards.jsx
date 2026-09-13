import { CATEGORIES } from '../data/products'
import ProductActions from './ProductActions'
import { COPY } from '../copy'

export default function SuggestionCards({ suggestions, activeProducts, onToggle, projectedScore, improvement, totalCost }) {
  if (!suggestions?.length) return null

  const isActive = (id) => activeProducts.some((p) => p.id === id)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">{COPY.shopTitle}</h3>
          <p className="text-sm text-stone-400">{COPY.shopBody}</p>
        </div>
        {improvement > 0 && (
          <div className="text-right">
            <p className="text-xs text-stone-400">If you bought the list</p>
            <p className="text-lg font-bold text-[var(--color-success)]">
              +{improvement} → {projectedScore}
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-3">
        {suggestions.map((item, i) => {
          const cat = CATEGORIES[item.category] || { label: item.category, icon: '•', color: '#a78bfa' }
          const active = isActive(item.id)

          return (
            <div
              key={item.id}
              className={`rounded-xl border transition-all duration-200 animate-fade-up stagger-${Math.min(i + 1, 5)}
                ${active
                  ? 'bg-[var(--color-accent-soft)] border-[var(--color-accent)] shadow-lg shadow-[var(--color-accent-glow)]'
                  : 'bg-[var(--color-surface-raised)] border-[var(--color-border)] hover:border-[var(--color-accent)]/40'
                }`}
            >
              <button
                type="button"
                onClick={() => onToggle(item)}
                className="w-full text-left p-4"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-16 h-16 rounded-xl overflow-hidden flex items-center justify-center shrink-0 bg-black/30 border border-white/8"
                    style={{ backgroundColor: cat.color + '18' }}
                  >
                    {item.image ? (
                      <img src={item.image} alt="" className="w-full h-full object-contain p-1" />
                    ) : (
                      <span className="text-lg">{cat.icon}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-medium text-sm">{item.name}</h4>
                      <span className="text-sm font-semibold text-orange-300 tabular-nums">${item.price}</span>
                    </div>
                    <p className="text-xs text-stone-500 mt-1 line-clamp-2">{item.reason}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                        style={{ backgroundColor: cat.color + '20', color: cat.color }}
                      >
                        {cat.label}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${active ? 'bg-[var(--color-accent)] text-white' : 'bg-[var(--color-surface-overlay)] text-gray-400'}`}>
                        {active ? COPY.inPreview : COPY.addPreview}
                      </span>
                      {item.retailer && (
                        <span className="text-[10px] text-gray-600">via {item.retailer}</span>
                      )}
                    </div>
                  </div>
                </div>
              </button>

              <div className="px-4 pb-4 pt-0">
                <ProductActions product={item} />
              </div>
            </div>
          )
        })}
      </div>

      {totalCost > 0 && (
        <div className="rounded-xl bg-[var(--color-surface-overlay)] border border-[var(--color-border)] p-4 flex items-center justify-between">
          <span className="text-sm text-stone-400">All of these, together</span>
          <span className="text-lg font-bold">${totalCost}</span>
        </div>
      )}
    </div>
  )
}
