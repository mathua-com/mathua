'use client'

import { useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Close } from '../../components/icons'
import { conceptCount, domainCount } from './data'

const FILM_SRC = '/films/mathua-launch-film.mp4'
const FILM_POSTER = '/films/mathua-launch-film-poster.jpg'

const FOCUS_ON_DARK =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

interface LaunchFilmModalProps {
  open: boolean
  onClose: () => void
  returnFocusTo?: React.RefObject<HTMLButtonElement | null>
}

export function LaunchFilmModal({ open, onClose, returnFocusTo }: LaunchFilmModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)

  const closeFilm = useCallback(() => {
    const video = videoRef.current
    if (video) {
      video.pause()
      video.currentTime = 0
    }
    onClose()
    returnFocusTo?.current?.focus()
  }, [onClose, returnFocusTo])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeFilm()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, closeFilm])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mathua overview film"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-3 sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeFilm()
      }}
    >
      <div className="flex w-full max-w-[1000px] flex-col">
        <div className="flex items-center justify-between gap-3 pb-3">
          <p className="font-mono text-xs text-white/80">
            λ Mathua · 26-second overview ({conceptCount.toLocaleString()} concepts · {domainCount} domains)
          </p>
          <button
            type="button"
            autoFocus
            onClick={closeFilm}
            aria-label="Close film"
            className={`flex h-11 w-11 cursor-pointer items-center justify-center border border-white/25 text-white/85 transition-colors duration-200 hover:border-white hover:text-white ${FOCUS_ON_DARK}`}
          >
            <Close size={16} />
          </button>
        </div>
        <video
          ref={videoRef}
          src={FILM_SRC}
          poster={FILM_POSTER}
          controls
          autoPlay
          playsInline
          preload="metadata"
          className="max-h-[78vh] w-full border border-white/20 bg-black"
        />
      </div>
    </div>,
    document.body,
  )
}

export default LaunchFilmModal
