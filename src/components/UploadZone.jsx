import { useCallback, useId, useState } from 'react'
import CameraCapture from './CameraCapture'
import { compressImage, readFileAsDataUrl } from '../utils/image'

import { COPY } from '../copy'

export default function UploadZone({ onUpload, isAnalyzing, onTryDemo, compact = false }) {
  const [dragOver, setDragOver] = useState(false)
  const [showCamera, setShowCamera] = useState(false)
  const [error, setError] = useState('')
  const inputId = useId()

  const handleFile = useCallback(
    async (file) => {
      if (!file) return
      if (!file.type.startsWith('image/')) {
        setError('Please drop a photo (JPG, PNG, or WebP).')
        return
      }
      if (file.size > 20 * 1024 * 1024) {
        setError('That file is too large. Try a photo under 20MB.')
        return
      }

      setError('')
      try {
        const raw = await readFileAsDataUrl(file)
        const compressed = await compressImage(raw)
        onUpload(compressed, file.name)
      } catch {
        setError('Could not read that photo. Try another one.')
      }
    },
    [onUpload]
  )

  const onDrop = useCallback(
    (e) => {
      e.preventDefault()
      setDragOver(false)
      handleFile(e.dataTransfer.files[0])
    },
    [handleFile]
  )

  const handleCameraCapture = async (dataUrl, fileName) => {
    setShowCamera(false)
    const compressed = await compressImage(dataUrl)
    onUpload(compressed, fileName)
  }

  return (
    <>
      {showCamera && (
        <CameraCapture
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}

      <div
        className={`relative rounded-3xl border transition-all duration-300
          ${dragOver
            ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] scale-[1.01]'
            : 'border-dashed border-white/15 hover:border-orange-400/40 bg-white/[0.03]'
          } ${compact ? '' : 'shadow-[0_0_0_1px_rgba(255,255,255,0.03)]'}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files[0])
            e.target.value = ''
          }}
        />

        <div className={`text-center ${compact ? 'px-6 py-10' : 'px-6 py-12 sm:py-14'}`}>
          {isAnalyzing ? (
            <div className="space-y-4">
              <div className="relative w-14 h-14 mx-auto">
                <div className="absolute inset-0 rounded-full border-2 border-[var(--color-accent)]/25" />
                <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[var(--color-accent)] animate-spin" />
              </div>
              <div>
                <p className="text-lg font-medium">{COPY.analyzingTitle}</p>
                <p className="text-sm text-stone-400 mt-1">{COPY.analyzingBody}</p>
              </div>
              <div className="max-w-xs mx-auto h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full btn-primary rounded-full score-shimmer" style={{ width: '72%' }} />
              </div>
            </div>
          ) : (
            <>
              <p className="text-[11px] uppercase tracking-[0.18em] text-orange-300/80 mb-3">{COPY.dropzoneKicker}</p>
              <h2 className="text-xl sm:text-2xl font-semibold mb-2">
                {COPY.dropzoneTitle}
              </h2>
              <p className="text-stone-400 max-w-md mx-auto mb-6 text-sm sm:text-base">
                {COPY.dropzoneBody}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => document.getElementById(inputId)?.click()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-primary text-white font-medium text-sm transition-all"
                >
                  {COPY.choosePhoto}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCamera(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-stone-100 font-medium text-sm hover:border-orange-400/40 transition-all"
                >
                  {COPY.useCamera}
                </button>
                {onTryDemo && (
                  <button
                    type="button"
                    onClick={onTryDemo}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-success)]/10 border border-[var(--color-success)]/25 text-[var(--color-success)] font-medium text-sm hover:bg-[var(--color-success)]/16 transition-all"
                  >
                    {COPY.demoDesk}
                  </button>
                )}
              </div>

              {error && <p className="text-sm text-[var(--color-danger)] mt-4">{error}</p>}
              <p className="text-xs text-stone-400 mt-4">{COPY.formats}</p>
            </>
          )}
        </div>
      </div>
    </>
  )
}
