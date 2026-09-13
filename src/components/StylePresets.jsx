import { STYLE_PRESETS } from '../data/products'
import { COPY } from '../copy'

export default function StylePresets({ activePreset, onSelect }) {
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-lg font-semibold mb-1">{COPY.presetsTitle}</h3>
        <p className="text-sm text-stone-400">{COPY.presetsBody}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {STYLE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            onClick={() => onSelect(activePreset === preset.id ? null : preset.id)}
            type="button"
            className={`rounded-2xl p-4 border text-left transition-all ${
              activePreset === preset.id
                ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] shadow-lg shadow-[var(--color-accent-glow)]'
                : 'border-white/8 bg-[var(--color-surface-raised)] hover:border-orange-400/30'
            }`}
          >
            <div
              className="h-8 w-full rounded-lg mb-3"
              style={{
                background:
                  preset.id === 'minimal' ? 'linear-gradient(90deg,#d9d6d2,#8f8b86)'
                  : preset.id === 'cozy' ? 'linear-gradient(90deg,#ffb347,#c45c26)'
                  : preset.id === 'gaming' ? 'linear-gradient(90deg,#7c6cff,#22d3ee)'
                  : preset.id === 'professional' ? 'linear-gradient(90deg,#94a3b8,#cbd5e1)'
                  : preset.id === 'streaming' ? 'linear-gradient(90deg,#fb7185,#38bdf8)'
                  : preset.id === 'library' ? 'linear-gradient(90deg,#c4a574,#7c5c3a)'
                  : preset.id === 'dark-cave' ? 'linear-gradient(90deg,#1e1b4b,#4c1d95)'
                  : 'linear-gradient(90deg,#fb7185,#a78bfa)',
              }}
            />
            <h4 className="text-sm font-medium">{preset.name}</h4>
            <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">{preset.description}</p>
          </button>
        ))}
      </div>
    </div>
  )
}
