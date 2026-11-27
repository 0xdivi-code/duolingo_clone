import type { FillPayload } from '../../lib/types'

/**
 * Shared option-card rendered by multiple_choice, select_image and fill_blank.
 * A choice locks in as soon as it is tapped (reference behaviour), so grading
 * is triggered by the parent on selection.
 */
type ChoiceLike = { options: { id: string; text: string; emoji?: string }[] }

export function ChoiceCards({
  payload,
  disabled,
  selectedId,
  showEmoji = false,
  onSelect,
}: {
  payload: ChoiceLike
  disabled: boolean
  selectedId: string | null
  showEmoji?: boolean
  onSelect: (optionId: string) => void
}) {
  return (
    <div className={showEmoji ? 'grid grid-cols-3 gap-3' : 'flex flex-col gap-3'}>
      {payload.options.map((o) => {
        const isSelected = selectedId === o.id
        return (
          <button
            key={o.id}
            disabled={disabled}
            onClick={() => onSelect(o.id)}
            className={
              'tile flex items-center justify-center gap-2 ' +
              (showEmoji ? 'aspect-square flex-col !p-2 text-3xl' : 'min-h-14 text-lg') +
              (isSelected ? ' !border-macaw !bg-[#ddf4ff] !text-macaw' : '')
            }
          >
            {showEmoji ? (
              <>
                <span className="text-4xl leading-none">{o.emoji ?? '🖼️'}</span>
                <span className="text-sm font-bold">{o.text}</span>
              </>
            ) : (
              o.text
            )}
          </button>
        )
      })}
    </div>
  )
}

/** Sentence with a highlighted blank, used by fill_blank. */
export function FillSentence({ payload }: { payload: FillPayload }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-2xl font-extrabold leading-snug text-eel">
      <span>{payload.sentenceBefore}</span>
      <span className="inline-block min-w-20 border-b-4 border-dashed border-hare" />
      <span>{payload.sentenceAfter}</span>
    </div>
  )
}
