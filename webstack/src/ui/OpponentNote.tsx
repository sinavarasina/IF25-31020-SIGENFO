import type { OpponentKind } from '@/agent/opponent'
import type { Stats } from '@/game/session'
import { useI18n } from '@/i18n/context'
import type { TrainedModelId } from '@/model/catalog'

export type OpponentNoteProps = {
  value: OpponentKind
  trained: boolean
  scheme: TrainedModelId | null
  episode: number | null
  hasError: boolean
  stats: Stats
}

export function OpponentNote({
  value,
  trained,
  scheme,
  episode,
  hasError,
  stats,
}: OpponentNoteProps) {
  const { t } = useI18n()

  if (hasError && !trained) {
    return <p className="note warn">{t.notes.loadError}</p>
  }
  if (value === 'trained' && trained) {
    const label = scheme ? ` ${t.models.labels[scheme]}` : ''
    const from = episode ? t.models.episodeFull(episode) : ''
    return (
      <p className="note">
        {t.notes.trainedLead(label, from)}
        <code>train/</code>
        {t.notes.trainedTail}
      </p>
    )
  }
  if (value === 'trained' && !trained) {
    return (
      <p className="note warn">
        {t.notes.missingLead}
        <code>q-network.json</code>
        {t.notes.missingOr}
        <code>linear-q.json</code>
        {t.notes.missingTo}
        <code>webstack/public/models/</code>
        {t.notes.missingTail}
      </p>
    )
  }
  if (value === 'heuristic') {
    return (
      <p className="note">
        {t.notes.heuristicLead}
        <code>evaluation/benchmark.py</code>
        {t.notes.heuristicTail(stats)}
      </p>
    )
  }
  return <p className="note">{t.notes.random}</p>
}
