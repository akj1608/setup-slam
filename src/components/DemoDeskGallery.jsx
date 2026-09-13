import { DEMO_DESKS } from '../data/desks'
import { COPY } from '../copy'

export default function DemoDeskGallery({ onPick, disabled }) {
  return (
    <div className="mt-10 text-left">
      <div className="flex items-end justify-between gap-4 mb-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-orange-300/80 mb-1">{COPY.demoGalleryKicker}</p>
          <h3 className="text-lg sm:text-xl font-semibold">{COPY.demoGalleryTitle}</h3>
        </div>
        <p className="hidden sm:block text-xs text-stone-500 max-w-xs text-right">{COPY.demoGalleryAside}</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {DEMO_DESKS.map((desk) => (
          <button
            key={desk.id}
            type="button"
            disabled={disabled}
            onClick={() => onPick(desk)}
            className="group relative rounded-2xl overflow-hidden border border-white/10 text-left hover:border-orange-400/40 transition-all disabled:opacity-50"
          >
            <div className="aspect-[4/3] overflow-hidden bg-black/40">
              <img
                src={desk.src}
                alt={desk.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-2.5">
              <span className="text-[9px] uppercase tracking-wider text-orange-200/80">{desk.shot}</span>
              <p className="text-xs font-medium text-white leading-tight">{desk.name}</p>
              <p className="text-[10px] text-stone-300 mt-0.5 line-clamp-1">{desk.vibe}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
