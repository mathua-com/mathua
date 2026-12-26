'use client'

import { useEffect, useState } from 'react'
import { Close, Copy, CopyCheck } from '../icons'
import { getPublicWrappedShare } from '../../lib/wrappedApi'
import {
  CARD_THEME_OPTIONS,
  canCopyCardImage,
  cardInputFromPublicShare,
  copyCanvasPng,
  downloadCanvasPng,
  renderFriendCompareCardCanvas,
  renderYearCompareCardCanvas,
  type CardArtTheme,
  type CardRenderInput,
} from '../../lib/wrappedCardCanvas'

interface WrappedCompareModalProps {
  mode: 'friend' | 'year'
  currentInput: CardRenderInput
  previousInput?: CardRenderInput | null
  initialTheme: CardArtTheme
  onClose: () => void
}

function extractShareToken(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  try {
    if (trimmed.includes('://') || trimmed.includes('token=')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://mathua.com/${trimmed.replace(/^\/+/, '')}`)
      const tok = url.searchParams.get('token')
      if (tok) return tok.trim()
    }
  } catch {
    /* treat input as raw token */
  }
  return trimmed
}

export default function WrappedCompareModal({
  mode,
  currentInput,
  previousInput,
  initialTheme,
  onClose,
}: WrappedCompareModalProps) {
  const [theme, setTheme] = useState<CardArtTheme>(initialTheme)
  const [friendUrl, setFriendUrl] = useState('')
  const [friendInput, setFriendInput] = useState<CardRenderInput | null>(null)
  const [loadingFriend, setLoadingFriend] = useState(false)
  const [error, setError] = useState('')
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState(false)

  const compareTarget = mode === 'year' ? previousInput ?? null : friendInput

  useEffect(() => {
    if (!compareTarget) {
      setCanvasEl(null)
      setPreviewUrl('')
      return
    }
    let cancelled = false
    const render =
      mode === 'year'
        ? renderYearCompareCardCanvas(currentInput, compareTarget, theme)
        : renderFriendCompareCardCanvas(currentInput, compareTarget, theme)
    render
      .then((c) => {
        if (cancelled) return
        setCanvasEl(c)
        try {
          const url = typeof c.toDataURL === 'function' ? c.toDataURL('image/png') : ''
          if (url && url.startsWith('data:image/png')) setPreviewUrl(url)
        } catch {
          /* ignore non-canvas env */
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not render comparison card')
      })
    return () => {
      cancelled = true
    }
  }, [mode, currentInput, compareTarget, theme])

  const handleLoadFriend = async () => {
    const token = extractShareToken(friendUrl)
    if (!token) {
      setError('Paste a friend’s /wrapped/share?token=... link first.')
      return
    }
    setLoadingFriend(true)
    setError('')
    setStatus('')
    try {
      const pub = await getPublicWrappedShare(token)
      if (!pub) {
        setError('That share link is invalid or has been revoked.')
        return
      }
      setFriendInput(cardInputFromPublicShare(pub))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load friend’s Wrapped share.')
    } finally {
      setLoadingFriend(false)
    }
  }

  const filename =
    mode === 'year' && previousInput
      ? `mathua-wrapped-${previousInput.year}-vs-${currentInput.year}-${theme}.png`
      : `mathua-wrapped-${currentInput.year}-vs-friend-${theme}.png`

  const handleSave = async () => {
    if (!canvasEl) return
    await downloadCanvasPng(canvasEl, filename)
    setStatus('Comparison PNG saved.')
  }

  const handleCopy = async () => {
    if (!canvasEl) return
    const res = await copyCanvasPng(canvasEl, filename)
    if (res === 'copied') {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      setStatus('Comparison image copied to clipboard.')
    } else {
      setStatus('Saved PNG comparison card.')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'year' ? 'Year-over-year comparison' : 'Compare with a friend'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-[680px] border border-mathua-border bg-mathua-surface p-5 sm:p-6 space-y-4 my-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-mathua-primary">
              {mode === 'year' && previousInput
                ? `${previousInput.year} vs ${currentInput.year}`
                : 'Compare with a friend'}
            </h2>
            <p className="text-xs text-mathua-muted mt-0.5">
              {mode === 'year'
                ? 'Side-by-side verified progress across your frozen annual snapshots.'
                : 'Paste any friend’s public Wrapped share link to generate a dual-avatar comparison card.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison dialog"
            className="border border-mathua-border p-1.5 text-mathua-secondary hover:border-mathua-blue hover:text-mathua-primary"
          >
            <Close size={16} />
          </button>
        </div>

        {mode === 'friend' && (
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={friendUrl}
              onChange={(e) => setFriendUrl(e.target.value)}
              placeholder="Paste friend's /wrapped/share?token=... link"
              aria-label="Friend Wrapped share link"
              className="flex-1 min-h-[44px] border border-mathua-border bg-mathua-bg px-3 py-2 font-mono text-xs text-mathua-primary placeholder:text-mathua-muted"
            />
            <button
              type="button"
              disabled={loadingFriend}
              onClick={() => void handleLoadFriend()}
              className="min-h-[44px] border border-mathua-blue bg-mathua-blue px-4 py-2 font-mono text-xs text-white hover:bg-mathua-blue-hover disabled:opacity-50"
            >
              {loadingFriend ? 'Loading…' : 'Compare'}
            </button>
          </div>
        )}

        {error && <p className="font-mono text-xs text-mathua-red">{error}</p>}

        {previewUrl && (
          <div className="space-y-3">
            <div className="border border-mathua-border bg-mathua-bg p-3 flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Wrapped comparison card preview"
                className="max-h-[440px] w-auto border border-mathua-border"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2" role="group" aria-label="Comparison color theme">
                {CARD_THEME_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    onClick={() => setTheme(t.id)}
                    className={`h-6 w-6 rounded-full border ${
                      theme === t.id
                        ? 'border-mathua-blue ring-2 ring-mathua-blue ring-offset-2 ring-offset-mathua-surface'
                        : 'border-mathua-border'
                    }`}
                    style={{ background: `linear-gradient(135deg, ${t.swatch[0]} 50%, ${t.swatch[1]} 50%)` }}
                  />
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  className="border border-mathua-blue bg-mathua-blue px-4 py-2 font-mono text-xs text-white hover:bg-mathua-blue-hover"
                >
                  Save PNG
                </button>
                {canCopyCardImage() && (
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1.5 border border-mathua-border px-3.5 py-2 font-mono text-xs text-mathua-primary hover:border-mathua-blue hover:text-mathua-blue"
                  >
                    {copied ? <CopyCheck size={14} /> : <Copy size={14} />}
                    <span>{copied ? 'Copied' : 'Copy image'}</span>
                  </button>
                )}
              </div>
            </div>
            {status && <p className="font-mono text-xs text-mathua-green">{status}</p>}
          </div>
        )}
      </div>
    </div>
  )
}
