import {
  OPPONENT_HINTS,
  OPPONENT_LABELS,
  OPPONENT_ORDER,
} from '@/agent/opponent'
import type { OpponentKind } from '@/agent/opponent'
import type { Stats } from '@/game/session'

export type OpponentPickerProps = {
  value: OpponentKind
  trained: boolean
  onChange: (kind: OpponentKind) => void
}

export function OpponentPicker({
  value,
  trained,
  onChange,
}: OpponentPickerProps) {
  return (
    <>
      <p className="label">Lawan</p>
      <div className="seg" role="group" aria-label="Pilih lawan">
        {OPPONENT_ORDER.map((kind) => {
          const unavailable = kind === 'trained' && !trained
          return (
            <button
              key={kind}
              type="button"
              className={value === kind ? 'active' : ''}
              aria-pressed={value === kind}
              disabled={unavailable}
              title={
                unavailable
                  ? 'Belum ada artefak model di public/models/'
                  : OPPONENT_HINTS[kind]
              }
              onClick={() => onChange(kind)}
            >
              {OPPONENT_LABELS[kind]}
            </button>
          )
        })}
      </div>
    </>
  )
}

export type OpponentNoteProps = {
  value: OpponentKind
  trained: boolean
  scheme: string | null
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
  if (error) {
    return <p className="note warn">{error}</p>
  }
  if (value === 'trained' && trained) {
    const label = scheme ? ` ${scheme}` : ''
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
        <code>model.json</code> ke <code>webstack/public/models/</code>, lalu
        muat ulang halaman. Sementara memakai lawan heuristik.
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
