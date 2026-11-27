import { useEffect, useMemo, useRef, useState } from 'react'
import type { TranslatePayload } from '../../lib/types'

/**
 * Word-bank translation. Tiles are tapped into an answer strip, and tapped back
 * out. Reports the ordered token texts upward; grading happens on the server.
 */
export function TranslateTiles({
  payload,
  disabled,
  onAnswer,
  resetKey,
}: {
  payload: TranslatePayload
  disabled: boolean
  onAnswer: (tokens: string[]) => void
  resetKey: number
}) {
  const shuffled = useMemo(() => {
    // Deterministic shuffle keyed off the exercise so it is stable across renders
    const arr = [...payload.tokens]
    let seed = payload.source.length + arr.length
    for (let i = arr.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280
      const j = Math.floor((seed / 233280) * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr
  }, [payload])

  const [picked, setPicked] = useState<string[]>([])
  const used = new Set(picked)

  // A retry (or moving to the next exercise) must clear the answer strip.
  // Without this the tapped words stay consumed and the exercise cannot be
  // answered again.
  const lastReset = useRef(resetKey)
  useEffect(() => {
    if (lastReset.current === resetKey) return
    lastReset.current = resetKey
    setPicked([])
    onAnswer([])
  }, [resetKey, onAnswer])

  const add = (id: string) => {
    if (disabled) return
    const next = [...picked, id]
    setPicked(next)
    onAnswer(next.map((tid) => payload.tokens.find((t) => t.id === tid)?.text ?? ''))
  }
  const remove = (id: string) => {
    if (disabled) return
    const next = picked.filter((x) => x !== id)
    setPicked(next)
    onAnswer(next.map((tid) => payload.tokens.find((t) => t.id === tid)?.text ?? ''))
  }

  return (
    <div className="flex flex-col gap-6">
      {/* source sentence */}
      <div className="flex items-start gap-3">
        {payload.direction === 'es-en' && (
          <button
            aria-label="Play audio"
            className="mt-1 grid size-10 shrink-0 place-items-center rounded-xl bg-macaw text-white shadow-[0_4px_0_#1899d6] active:translate-y-1 active:shadow-none"
            onClick={() => speak(payload.source)}
          >
            <SpeakerIcon />
          </button>
        )}
        <p className="text-2xl font-extrabold leading-snug text-eel">
          {payload.direction === 'es-en' ? payload.source : payload.answerText}
        </p>
      </div>

      {/* answer strip */}
      <div className="min-h-[92px] border-y-2 border-hare py-3">
        <div className="flex flex-wrap gap-2">
          {picked.map((id, i) => (
            <button
              key={`${id}-${i}`}
              className="tile animate-pop"
              onClick={() => remove(id)}
              disabled={disabled}
              aria-label={`Remove ${payload.tokens.find((t) => t.id === id)?.text ?? ''}`}
            >
              {payload.tokens.find((t) => t.id === id)?.text}
            </button>
          ))}
        </div>
      </div>

      {/* word bank */}
      <div className="flex flex-wrap gap-2">
        {shuffled.map((t) => (
          <button
            key={t.id}
            className={`tile ${used.has(t.id) ? 'tile-used' : ''}`}
            onClick={() => add(t.id)}
            disabled={disabled || used.has(t.id)}
          >
            {t.text}
          </button>
        ))}
      </div>
    </div>
  )
}

function speak(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'es-ES'
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
}

export function SpeakerIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`size-5 ${className}`} fill="currentColor" aria-hidden>
      <path d="M3 10v4a1 1 0 0 0 1 1h3l4 3.5V5.5L7 9H4a1 1 0 0 0-1 1Z" />
      <path d="M15.5 8.5a4.5 4.5 0 0 1 0 7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M18 6a8 8 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}
