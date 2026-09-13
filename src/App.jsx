import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Header from './components/Header'
import WelcomePage from './components/WelcomePage'
import UploadZone from './components/UploadZone'
import DemoDeskGallery from './components/DemoDeskGallery'
import AnalysisPanel from './components/AnalysisPanel'
import SuggestionCards from './components/SuggestionCards'
import PreviewCanvas from './components/PreviewCanvas'
import ProductCatalog from './components/ProductCatalog'
import StylePresets from './components/StylePresets'
import ShareProductList from './components/ShareProductList'
import SetupQA from './components/SetupQA'
import SetupRoast from './components/SetupRoast'
import ProjectedScores from './components/ProjectedScores'
import AuthModal from './components/AuthModal'
import Leaderboard from './components/Leaderboard'
import SubmitSetup from './components/SubmitSetup'
import { analyzeSetup } from './utils/aiAnalysis'
import { generateSuggestions, pickStarterOverlays } from './utils/suggestions'
import { PRODUCTS, STYLE_PRESETS } from './data/products'
import { estimatePreviewScores } from './utils/sceneLayout'
import { compressImage } from './utils/image'
import { fetchMe, logoutAccount } from './utils/authApi'
import { COPY } from './copy'
import LegalPage from './components/LegalPage'

function pathForView(view) {
  if (view === 'board') return '/leaderboard'
  if (view === 'privacy') return '/privacy'
  if (view === 'terms') return '/terms'
  return '/'
}

function viewFromPath(pathname) {
  if (pathname === '/leaderboard') return 'board'
  if (pathname === '/privacy') return 'privacy'
  if (pathname === '/terms') return 'terms'
  return 'studio'
}

export default function App() {
  const [imageSrc, setImageSrc] = useState(null)
  const [fileName, setFileName] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analyzeError, setAnalyzeError] = useState('')
  const [activeProducts, setActiveProducts] = useState([])
  const [stylePreset, setStylePreset] = useState(null)
  const [showComparison, setShowComparison] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [budgetFilter, setBudgetFilter] = useState('all')
  const [activeTab, setActiveTab] = useState('suggestions')
  const [view, setView] = useState(() => viewFromPath(window.location.pathname))
  const [user, setUser] = useState(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [authError, setAuthError] = useState('')
  const [roastText, setRoastText] = useState('')
  const uploadRef = useRef(null)
  const analysisRun = useRef(0)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const auth = params.get('auth')
    const error = params.get('auth_error')
    if (auth || error) {
      window.history.replaceState({}, document.title, window.location.pathname)
    }

    fetchMe().then((next) => {
      setUser(next)
      if (error) {
        setAuthError(error)
        setAuthOpen(true)
      } else if (auth === 'username' || (auth === 'ok' && next?.needsUsername)) {
        setAuthOpen(true)
      }
    })

    const onPop = () => setView(viewFromPath(window.location.pathname))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const goView = (next) => {
    setView(next)
    const path = pathForView(next)
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path)
    }
  }

  const budgetMax = useMemo(() => {
    if (budgetFilter === 'budget') return 50
    if (budgetFilter === 'mid') return 100
    return Infinity
  }, [budgetFilter])

  const previewAnalysis = useMemo(() => {
    if (!analysis || activeProducts.length === 0) return null
    return estimatePreviewScores(analysis, activeProducts)
  }, [analysis, activeProducts])

  const suggestionData = useMemo(() => {
    if (!analysis) return null
    return generateSuggestions(analysis, { budgetMax, stylePreset })
  }, [analysis, budgetMax, stylePreset])

  const resetWorkspace = useCallback(() => {
    setActiveProducts([])
    setAnalysis(null)
    setStylePreset(null)
    setAnalyzeError('')
    setCategoryFilter('all')
    setBudgetFilter('all')
    setActiveTab('suggestions')
    setShowComparison(true)
  }, [])

  const handleUpload = useCallback(async (src, name) => {
    const runId = ++analysisRun.current
    setImageSrc(src)
    setFileName(name)
    setIsAnalyzing(true)
    resetWorkspace()

    try {
      const result = await analyzeSetup(src)
      if (runId !== analysisRun.current) return
      setAnalysis(result)

      const suggestions = generateSuggestions(result, { budgetMax: Infinity, stylePreset: null })
      setActiveProducts(pickStarterOverlays(suggestions.suggestions))
    } catch (err) {
      console.error('Analysis failed:', err)
      if (runId !== analysisRun.current) return
      setAnalyzeError(COPY.analyzeFail)
    } finally {
      if (runId === analysisRun.current) setIsAnalyzing(false)
    }
  }, [resetWorkspace])

  const handleToggleProduct = useCallback((product) => {
    setActiveProducts((prev) => {
      const exists = prev.find((p) => p.id === product.id)
      if (exists) return prev.filter((p) => p.id !== product.id)
      return [...prev, product]
    })
  }, [])

  const handleStylePreset = useCallback((presetId) => {
    setStylePreset(presetId)
    if (presetId && analysis) {
      const preset = STYLE_PRESETS.find((p) => p.id === presetId)
      if (preset) {
        const suggestions = generateSuggestions(analysis, { budgetMax: Infinity, stylePreset: presetId })
        const presetProducts = suggestions.suggestions.filter((s) =>
          preset.suggestedProducts.includes(s.id)
        )
        if (presetProducts.length) setActiveProducts(presetProducts)
      }
    }
  }, [analysis])

  const handleReset = () => {
    analysisRun.current += 1
    setImageSrc(null)
    setFileName('')
    resetWorkspace()
    setIsAnalyzing(false)
    setRoastText('')
    goView('studio')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleApplyAllSuggestions = () => {
    if (suggestionData?.suggestions) setActiveProducts(suggestionData.suggestions)
  }

  const handleTryDemo = useCallback(async (desk) => {
    const src = desk?.src || '/demo-desk.jpg'
    const name = desk?.id ? `${desk.id}.jpg` : 'demo-desk.jpg'
    try {
      const res = await fetch(src)
      if (!res.ok) throw new Error('Demo photo missing')
      const blob = await res.blob()
      const reader = new FileReader()
      reader.onload = async (e) => {
        const compressed = await compressImage(e.target.result)
        handleUpload(compressed, name)
      }
      reader.readAsDataURL(blob)
    } catch (err) {
      console.error('Demo load failed:', err)
      setAnalyzeError(COPY.demoFail)
    }
  }, [handleUpload])

  const scrollToUpload = () => {
    uploadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return (
    <div className="min-h-screen">
      <Header
        onHome={handleReset}
        overallScore={analysis?.scores?.overall}
        view={view}
        onView={goView}
        user={user}
        onLogin={() => setAuthOpen(true)}
        onLogout={async () => {
          await logoutAccount()
          setUser(null)
        }}
      />

      {authOpen && (
        <AuthModal
          user={user}
          authError={authError}
          onClose={() => {
            setAuthOpen(false)
            setAuthError('')
          }}
          onSuccess={(next) => {
            setUser(next)
            setAuthOpen(false)
            setAuthError('')
          }}
        />
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {view === 'privacy' || view === 'terms' ? (
          <LegalPage kind={view} onBack={handleReset} />
        ) : view === 'board' ? (
          <Leaderboard user={user} onNeedLogin={() => setAuthOpen(true)} />
        ) : !imageSrc ? (
          <WelcomePage
            onStart={scrollToUpload}
            isAnalyzing={isAnalyzing}
          >
            <div ref={uploadRef} className="max-w-5xl mx-auto text-left">
              <div className="max-w-2xl mx-auto">
                <UploadZone
                  onUpload={handleUpload}
                  isAnalyzing={isAnalyzing}
                />
              </div>
              <DemoDeskGallery onPick={handleTryDemo} disabled={isAnalyzing} />
            </div>
          </WelcomePage>
        ) : (
          <div className="py-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up">
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={imageSrc}
                  alt="Your uploaded desk"
                  className="w-14 h-14 rounded-2xl object-cover border border-white/10 shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="text-xl font-bold">{COPY.resultsTitle}</h2>
                  <p className="text-sm text-stone-400 truncate">{fileName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 text-stone-300 hover:text-white border border-white/10 transition-colors"
              >
                {COPY.newPhoto}
              </button>
            </div>

            {analyzeError && (
              <div className="rounded-2xl border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/10 px-4 py-3 text-sm text-red-200">
                {analyzeError}
              </div>
            )}

            <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-8">
              <div className="space-y-6">
                <PreviewCanvas
                  imageSrc={imageSrc}
                  activeProducts={activeProducts}
                  stylePreset={stylePreset}
                  showComparison={showComparison}
                  onToggleComparison={() => setShowComparison((v) => !v)}
                  onToggleProduct={handleToggleProduct}
                />
                {previewAnalysis && analysis && (
                  <ProjectedScores
                    originalAnalysis={analysis}
                    previewAnalysis={previewAnalysis}
                  />
                )}
                {!isAnalyzing && analysis && (
                  <SetupRoast
                    analysis={analysis}
                    suggestions={suggestionData?.suggestions}
                    activeProducts={activeProducts}
                    stylePreset={stylePreset}
                    suggestionData={suggestionData}
                    onRoastChange={setRoastText}
                  />
                )}
                {!isAnalyzing && analysis && imageSrc && (
                  <SubmitSetup
                    analysis={analysis}
                    imageSrc={imageSrc}
                    fileName={fileName}
                    user={user}
                    roast={roastText}
                    onNeedLogin={() => setAuthOpen(true)}
                    onSubmitted={() => goView('board')}
                  />
                )}
              </div>

              <div className="space-y-6">
                {isAnalyzing ? (
                  <UploadZone onUpload={() => {}} isAnalyzing compact />
                ) : (
                  <>
                    <AnalysisPanel analysis={analysis} />
                    <SetupQA
                      analysis={analysis}
                      suggestions={suggestionData?.suggestions}
                      activeProducts={activeProducts}
                      stylePreset={stylePreset}
                      suggestionData={suggestionData}
                    />
                  </>
                )}
              </div>
            </div>

            {activeProducts.length > 0 && (
              <ShareProductList products={activeProducts} />
            )}

            <StylePresets activePreset={stylePreset} onSelect={handleStylePreset} />

            <div className="flex gap-1 p-1 rounded-xl bg-white/5 border border-white/8 w-fit">
              {['suggestions', 'catalog'].map((tab) => (
                <button
                  type="button"
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab
                      ? 'btn-primary text-white'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  {tab === 'suggestions' ? 'For this desk' : `Full catalog (${PRODUCTS.length})`}
                </button>
              ))}
            </div>

            {activeTab === 'suggestions' ? (
              <div className="space-y-4">
                {suggestionData && (
                  <>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleApplyAllSuggestions}
                        className="px-4 py-2 rounded-xl text-sm font-medium btn-primary text-white transition-all"
                      >
                        {COPY.applyAll}
                      </button>
                    </div>
                    <SuggestionCards
                      suggestions={suggestionData.suggestions}
                      activeProducts={activeProducts}
                      onToggle={handleToggleProduct}
                      projectedScore={suggestionData.projectedScore}
                      improvement={suggestionData.improvement}
                      totalCost={suggestionData.totalCost}
                    />
                  </>
                )}
              </div>
            ) : (
              <ProductCatalog
                activeProducts={activeProducts}
                onToggle={handleToggleProduct}
                categoryFilter={categoryFilter}
                onCategoryChange={setCategoryFilter}
                budgetFilter={budgetFilter}
                onBudgetChange={setBudgetFilter}
              />
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-white/8 py-10 text-center text-xs text-stone-600 space-y-3">
        <p>{COPY.footer}</p>
        <p className="flex justify-center gap-4">
          <button type="button" className="hover:text-stone-400" onClick={() => goView('privacy')}>
            {COPY.privacy}
          </button>
          <button type="button" className="hover:text-stone-400" onClick={() => goView('terms')}>
            {COPY.terms}
          </button>
        </p>
      </footer>
    </div>
  )
}
