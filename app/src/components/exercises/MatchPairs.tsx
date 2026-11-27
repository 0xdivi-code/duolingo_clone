import { useEffect, useMemo, useRef, useState } from 'react'
import type { MatchPayload } from '../../lib/types'

/**
 * Two columns; tap one from each side to pair them. Completes when every pair
 * is matched. Mirrors the reference behaviour: correct pairs turn green and
 * lock, and the exercise reports completion (not per-pair grading) upward.
 */
export function MatchPairs({
  payload,
  disabled,
  onComplete,
  resetKey = 0,
}: {
  payload: MatchPayload
  disabled: boolean
  onComplete: (pairs: { id: string }[]) => void
  /** Changes on retry, clearing matches so the board starts fresh. */
  resetKey?: number
}) {
  const left = useMemo(() => payload.pairs.map((p) => ({ id: p.id, text: p.left })), [payload])
  const right = useMemo(
    () =>
      // Deterministic shuffle so the columns are not trivially aligned.
      [...payload.pairs]
        .map((p, i) => ({ id: p.id, text: p.right, k: (i * 7 + 3) % payload.pairs.length }))
        .sort((a, b) => a.k - b.k),
    [payload],
  )

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null)
  const [selectedRight, setSelectedRight] = useState<string | null>(null)
  const [matched, setMatched] = useState<string[]>([])
  const [wrong, setWrong] = useState<string[]>([])

  // A retry remounts via resetKey; clear the board so every pair is tappable.
  const lastReset = useRef(resetKey)
  useEffect(() => {
    if (lastReset.current === resetKey) return
    lastReset.current = resetKey
    setMatched([])
    setWrong([])
    setSelectedLeft(null)
    setSelectedRight(null)
  }, [resetKey])

  const tryMatch = (l: string | null, r: string | null) => {
    if (!l || !r) return
    if (l === r) {
      const next = [...matched, l]
      setMatched(next)
      setSelectedLeft(null)
      setSelectedRight(null)
      if (next.length === payload.pairs.length) {
        onComplete(next.map((id) => ({ id })))
      }
    } else {
      setWrong([l, r])
      setTimeout(() => {
        setWrong([])
        setSelectedLeft(null)
        setSelectedRight(null)
      }, 450)
    }
  }

  const pickLeft = (id: string) => {
    if (disabled || matched.includes(id)) return
    setSelectedLeft(id)
    tryMatch(id, selectedRight)
  }
  const pickRight = (id: string) => {
    if (disabled || matched.includes(id)) return
    setSelectedRight(id)
    tryMatch(selectedLeft, id)
  }

  const cls = (id: string) => {
    const base = 'tile w-full min-h-14 break-words text-center transition-colors'
    if (matched.includes(id)) return base + ' !border-feather !bg-[#d7ffb8] !text-[#58a700] opacity-70'
    if (wrong.includes(id)) return base + ' !border-cardinal !bg-[#ffdfe0] animate-shake'
    const sel = selectedLeft === id || selectedRight === id
    if (sel) return base + ' !border-macaw !bg-[#ddf4ff] !text-macaw'
    return base
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3">
      <div className="flex flex-col gap-2 sm:gap-3">
        {left.map((p) => (
          <button
            key={p.id}
            className={cls(p.id)}
            onClick={() => pickLeft(p.id)}
            disabled={disabled || matched.includes(p.id)}
            aria-pressed={selectedLeft === p.id}
          >
            {p.text}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-2 sm:gap-3">
        {right.map((p) => (
          <button
            key={p.id}
            className={cls(p.id)}
            onClick={() => pickRight(p.id)}
            disabled={disabled || matched.includes(p.id)}
            aria-pressed={selectedRight === p.id}
          >
            {p.text}
          </button>
        ))}
      </div>
    </div>
  )
}
