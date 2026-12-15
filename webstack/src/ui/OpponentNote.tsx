import type { OpponentKind } from '@/agent/opponent'
import type { Stats } from '@/game/session'
import { modelLabel } from '@/model/catalog'
import type { TrainedModelId } from '@/model/catalog'

export type OpponentNoteProps = {
  value: OpponentKind
  trained: boolean
  scheme: TrainedModelId | null
  episode: number | null
  error: string
  stats: Stats
}

export function OpponentNote({
  value,
  trained,
  scheme,
  episode,
  error,
  stats,
}: OpponentNoteProps) {
  if (error && !trained) {
    return <p className="note warn">{error}</p>
  }
  if (value === 'trained' && trained) {
    const label = scheme ? ` ${modelLabel(scheme)}` : ''
    const from = episode ? ` (episode ${episode})` : ''
    return (
      <p className="note">
        Lawan memakai model{label} hasil training{from} dari <code>train/</code>
        , dihitung di browser.
      </p>
    )
  }
  if (value === 'trained' && !trained) {
    return (
      <p className="note warn">
        Belum ada artefak model. Jalankan training lalu salin{' '}
        <code>q-network.json</code> atau <code>linear-q.json</code> ke{' '}
        <code>webstack/public/models/</code>, lalu muat ulang halaman. Sementara
        memakai lawan heuristik.
      </p>
    )
  }
  if (value === 'heuristic') {
    return (
      <p className="note">
        Lawan memakai bobot pembanding <code>evaluation/benchmark.py</code>,
        bukan hasil training. Rekor sekarang {stats.win} menang / {stats.lose}{' '}
        kalah / {stats.draw} seri.
      </p>
    )
  }
  return (
    <p className="note">
      Lawan memilih kolom legal secara acak. Berguna sebagai pembanding bawah.
    </p>
  )
}
