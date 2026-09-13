import { useState } from 'react'
import { CATEGORIES, PRODUCTS } from '../data/products'
import ProductActions from './ProductActions'
import { COPY } from '../copy'

export default function ProductCatalog({ activeProducts, onToggle, categoryFilter, onCategoryChange, budgetFilter, onBudgetChange }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()

  const filtered = PRODUCTS.filter((p) => {
    if (categoryFilter && categoryFilter !== 'all' && p.category !== categoryFilter) return false
    if (budgetFilter === 'budget' && p.price >= 50) return false
    if (budgetFilter === 'mid' && (p.price < 50 || p.price > 100)) return false
    if (budgetFilter === 'premium' && p.price <= 100) return false
    if (q) {
      const hay = `${p.name} ${p.description} ${(p.tags || []).join(' ')} ${p.category}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const isActive = (id) => activeProducts.some((p) => p.id === id)

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold mb-1">{COPY.catalogTitle}</h3>
        <p className="text-sm text-stone-400">{COPY.catalogBody}</p>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={COPY.catalogSearch}
        className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-stone-500 outline-none focus:border-orange-400/40"
      />

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onCategoryChange('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            categoryFilter === 'all'
              ? 'bg-[var(--color-accent)] text-white'
              : 'bg-[var(--color-surface-overlay)] text-gray-400 hover:text-white'
          }`}
        >
          All
        </button>
        {Object.entries(CATEGORIES).map(([key, cat]) => (
          <button
            key={key}
            onClick={() => onCategoryChange(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              categoryFilter === key
                ? 'text-white'
                : 'bg-[var(--color-surface-overlay)] text-gray-400 hover:text-white'
            }`}
            style={categoryFilter === key ? { backgroundColor: cat.color } : {}}
          >
            {cat.icon} {cat.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        {[
          { id: 'all', label: 'Any Price' },
          { id: 'budget', label: 'Under $50' },
          { id: 'mid', label: '$50–100' },
          { id: 'premium', label: '$100+' },
        ].map((tier) => (
          <button
            key={tier.id}
            onClick={() => onBudgetChange(tier.id)}
            className={`px-3 py-1 rounded-lg text-[10px] font-medium transition-colors ${
              budgetFilter === tier.id
                ? 'bg-white/10 text-white border border-white/20'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {tier.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[560px] overflow-y-auto pr-1">
        {filtered.length === 0 && (
          <p className="col-span-full text-sm text-stone-500 py-8 text-center">{COPY.catalogEmpty}</p>
        )}
        {filtered.map((product) => {
          const cat = CATEGORIES[product.category] || { label: product.category, icon: '•', color: '#a78bfa' }
          const active = isActive(product.id)

          return (
            <div
              key={product.id}
              className={`rounded-xl border transition-all ${
                active
                  ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface-raised)] hover:border-[var(--color-accent)]/30'
              }`}
            >
              <button
                onClick={() => onToggle(product)}
                className="w-full p-3 text-left"
              >
                <div
                  className="w-full h-28 rounded-lg mb-2 flex items-center justify-center overflow-hidden bg-black/25"
                  style={{ backgroundColor: cat.color + '15' }}
                >
                  {product.image ? (
                    <img src={product.image} alt="" className="w-full h-full object-contain p-2" />
                  ) : (
                    <span className="text-[11px] font-medium text-stone-300 px-3 text-center">
                      Preview silhouette · {product.overlay?.type || 'object'}
                    </span>
                  )}
                </div>
                <h4 className="text-xs font-medium">{product.name}</h4>
                <p className="text-[10px] text-gray-500 mt-1 line-clamp-2">{product.description}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-[var(--color-accent)] font-semibold">${product.price}</span>
                  {active && <span className="text-[10px] text-[var(--color-accent)]">{COPY.inPreview}</span>}
                </div>
              </button>
              <div className="px-3 pb-3">
                <ProductActions product={product} compact />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
