import { COPY, HOW_IT_WORKS } from '../copy'
import { SHOWCASE_SETUPS } from '../data/showcase'

export default function WelcomePage({ onStart, isAnalyzing, children }) {
  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[720px] h-[420px] bg-[var(--color-accent)]/15 rounded-full blur-[120px]" />
        <div className="absolute bottom-24 right-0 w-[340px] h-[340px] bg-[var(--color-violet)]/10 rounded-full blur-[100px]" />
      </div>

      <section className="relative pt-8 pb-4 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--color-accent-soft)] border border-[var(--color-accent)]/25 text-orange-200 text-xs font-medium mb-6 animate-fade-up">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)] animate-pulse" />
          {COPY.heroEyebrow}
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-4 animate-fade-up stagger-1">
          <span className="block text-white">{COPY.heroTitle}</span>
          <span className="block mt-1 font-[family-name:var(--font-display)] italic bg-gradient-to-r from-orange-300 via-[var(--color-accent)] to-pink-400 bg-clip-text text-transparent">
            {COPY.heroAccent}
          </span>
        </h1>

        <p className="text-base sm:text-lg text-stone-400 max-w-2xl mx-auto mb-8 leading-relaxed animate-fade-up stagger-2">
          {COPY.heroBody}
        </p>

        {children}

        {isAnalyzing && (
          <div className="mt-6 flex items-center justify-center gap-3 text-sm text-stone-400 animate-fade-up">
            <div className="w-5 h-5 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
            {COPY.analyzingTitle}
          </div>
        )}
      </section>

      <section className="relative py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-orange-300/80 mb-2">{COPY.inspirationKicker}</p>
            <h2 className="text-2xl sm:text-3xl font-bold">{COPY.inspirationTitle}</h2>
          </div>
          <p className="hidden sm:block text-sm text-stone-400 max-w-xs text-right">{COPY.inspirationAside}</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {SHOWCASE_SETUPS.map((setup, i) => (
            <article
              key={setup.id}
              className={`group relative rounded-2xl overflow-hidden border border-white/8 bg-[var(--color-surface-raised)] animate-fade-up stagger-${Math.min(i + 1, 5)}`}
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={setup.image}
                  alt={setup.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-3.5 sm:p-4">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-semibold text-sm">{setup.name}</h3>
                  <span className="text-[11px] font-bold text-[var(--color-success)] tabular-nums">{setup.score}</span>
                </div>
                <p className="text-xs text-stone-300 mb-2">{setup.vibe}</p>
                <div className="flex flex-wrap gap-1">
                  {setup.tags.map((tag) => (
                    <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-stone-300">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="relative py-8 sm:py-14">
        <div className="text-center mb-10">
          <p className="text-[11px] uppercase tracking-[0.2em] text-orange-300/80 mb-2">{COPY.howKicker}</p>
          <h2 className="text-2xl sm:text-3xl font-bold">{COPY.howTitle}</h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {HOW_IT_WORKS.map((item, i) => (
            <div
              key={item.step}
              className={`relative rounded-2xl p-5 bg-[var(--color-surface-raised)] border border-white/8 hover:border-orange-400/30 transition-colors animate-fade-up stagger-${i + 1}`}
            >
              <span className="text-[10px] font-bold text-orange-300 tracking-[0.18em]">{item.step}</span>
              <h3 className="text-lg font-semibold mt-3 mb-2">{item.title}</h3>
              <p className="text-sm text-stone-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative py-10 sm:py-16 text-center">
        <div className="rounded-[28px] p-8 sm:p-14 bg-gradient-to-br from-orange-500/12 via-fuchsia-500/6 to-transparent border border-orange-400/20">
          <h2 className="text-3xl sm:text-4xl font-bold mb-3 font-[family-name:var(--font-display)] italic">{COPY.ctaTitle}</h2>
          <p className="text-stone-400 mb-8 max-w-md mx-auto">{COPY.ctaBody}</p>
          <button
            type="button"
            onClick={onStart}
            className="px-8 py-4 rounded-2xl bg-white text-black font-semibold hover:bg-stone-100 transition-all hover:scale-[1.02]"
          >
            {COPY.ctaButton}
          </button>
        </div>
      </section>
    </div>
  )
}
