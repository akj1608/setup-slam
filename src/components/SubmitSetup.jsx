import { useState } from 'react'
import { compressImage } from '../utils/image'
import { submitToBoard, isSignedIn } from '../utils/authApi'
import { craftRoast } from '../utils/roasts'
import { COPY } from '../copy'

export default function SubmitSetup({ analysis, imageSrc, fileName, user, roast, onNeedLogin, onSubmitted }) {
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (!isSignedIn(user)) {
      onNeedLogin()
      return
    }
    setBusy(true)
    setError('')
    setStatus('')
    try {
      const thumbnail = await compressImage(imageSrc, { maxSize: 640, quality: 0.72 })
      await submitToBoard({
        scores: analysis.scores,
        vibe: analysis.vibe,
        tags: analysis.tags,
        fingerprint: analysis.fingerprint,
        title: fileName?.replace(/\.[^.]+$/, '') || 'Desk setup',
        roast: roast || craftRoast(analysis, 0),
        thumbnail,
      })
      setStatus(COPY.boardSubmitted)
      onSubmitted?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-[var(--color-surface-raised)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <p className="text-sm font-medium">{COPY.boardSubmitTitle}</p>
        <p className="text-xs text-stone-400 mt-1">{COPY.boardSubmitBody}</p>
        {status && <p className="text-xs text-emerald-300 mt-2">{status}</p>}
        {error && <p className="text-xs text-red-300 mt-2">{error}</p>}
      </div>
      <button
        type="button"
        onClick={submit}
        disabled={busy || !analysis}
        className="shrink-0 px-4 py-2 rounded-xl btn-primary text-white text-sm font-medium disabled:opacity-50"
      >
        {busy ? 'Posting…' : isSignedIn(user) ? COPY.boardSubmitCta : COPY.boardSubmitLogin}
      </button>
    </div>
  )
}
