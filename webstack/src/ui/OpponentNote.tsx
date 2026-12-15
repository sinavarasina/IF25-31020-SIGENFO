import type { OpponentKind } from '@/agent/opponent'
import { useI18n } from '@/i18n/context'

export type OpponentNoteProps = {
  value: OpponentKind
  trained: boolean
  hasError: boolean
}

export function OpponentNote({ value, trained, hasError }: OpponentNoteProps) {
  const { t } = useI18n()

  if ((hasError || value === 'trained') && !trained) {
    return <p className="note warn">{t.notes.unavailable}</p>
  }
  if (value === 'trained') return null
  if (value === 'heuristic') {
    return <p className="note">{t.notes.heuristic}</p>
  }
  return <p className="note">{t.notes.random}</p>
}
