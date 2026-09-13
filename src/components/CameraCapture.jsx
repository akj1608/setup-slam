import { useCallback, useEffect, useRef, useState } from 'react'

export default function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [error, setError] = useState(null)
  const [facingMode, setFacingMode] = useState('environment')
  const [isReady, setIsReady] = useState(false)

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    setIsReady(false)
  }, [])

  const startCamera = useCallback(async () => {
    stopCamera()
    setError(null)
    setIsReady(false)

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      })

      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setIsReady(true)
      }
    } catch (err) {
      const message =
        err.name === 'NotAllowedError'
          ? 'Camera access was denied. Please allow camera permissions in your browser settings.'
          : err.name === 'NotFoundError'
            ? 'No camera found on this device.'
            : 'Could not access the camera. Try uploading a photo instead.'
      setError(message)
    }
  }, [facingMode, stopCamera])

  useEffect(() => {
    startCamera()
    return stopCamera
  }, [startCamera, stopCamera])

  const handleCapture = () => {
    const video = videoRef.current
    if (!video || !isReady) return

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0)

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92)
    stopCamera()
    onCapture(dataUrl, `desk-capture-${Date.now()}.jpg`)
  }

  const toggleCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
  }

  const handleClose = () => {
    stopCamera()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)]">
          <div>
            <h2 className="text-lg font-semibold">Line up the desk</h2>
            <p className="text-xs text-stone-400">Fill the frame with the surface and screens — then snap.</p>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg bg-[var(--color-surface-overlay)] text-gray-400 hover:text-white transition-colors"
            aria-label="Close camera"
          >
            ✕
          </button>
        </div>

        <div className="relative aspect-video bg-black">
          {error ? (
            <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
              <div>
                <p className="text-4xl mb-3">📷</p>
                <p className="text-sm text-gray-300 mb-4">{error}</p>
                <button
                  onClick={startCamera}
                  className="px-4 py-2 rounded-xl text-sm font-medium bg-[var(--color-accent)] text-white"
                >
                  Try Again
                </button>
              </div>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {!isReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                  <div className="w-8 h-8 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              <div className="absolute inset-4 border-2 border-white/20 rounded-xl pointer-events-none" />
              <div className="absolute top-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/50 text-xs text-white/80 backdrop-blur-sm">
                Fill the frame with the desk
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <button
            onClick={toggleCamera}
            disabled={!!error}
            className="px-4 py-2.5 rounded-xl text-sm font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-gray-300 hover:text-white transition-colors disabled:opacity-40"
          >
            Flip camera
          </button>

          <button
            onClick={handleCapture}
            disabled={!isReady || !!error}
            className="w-14 h-14 rounded-full bg-white border-4 border-[var(--color-accent)] shadow-lg shadow-[var(--color-accent-glow)] hover:scale-105 transition-transform disabled:opacity-40 disabled:hover:scale-100"
            aria-label="Take photo"
          />

          <button
            onClick={handleClose}
            className="px-4 py-2.5 rounded-xl text-sm font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-gray-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
