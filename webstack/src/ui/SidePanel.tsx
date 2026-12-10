import { useId } from 'react'
import { COL_NAMES } from '@/game/board'
import type { Player } from '@/game/board'
import type { MoveRecord, Stats } from '@/game/session'
import { FirstMovePicker } from './FirstMovePicker'
import type { FirstMove } from '@/game/first-move'

export type SidePanelProps = {
  name: string
  stats: Stats
  moves: MoveRecord[]
  human: Player
  firstMove: FirstMove
  onNameChange: (name: string) => void
  onFirstMoveChange: (mode: FirstMove) => void
}

export function SidePanel({
  name,
  stats,
  moves,
  human,
  firstMove,
  onNameChange,
  onFirstMoveChange,
}: SidePanelProps) {
  const nameInputId = useId()

  return (
    <aside className="side">
      <div className="card">
        <label htmlFor={nameInputId} className="label field-label">
          Pemain
        </label>
        <input
          id={nameInputId}
          type="text"
          value={name}
          maxLength={24}
          placeholder="Nama kamu (opsional)"
          onChange={(event) => onNameChange(event.target.value)}
        />

        <FirstMovePicker value={firstMove} onChange={onFirstMoveChange} />

        <p className="label field-gap">Rekor sesi ini</p>
        <div className="stats">
          <div className="stat win">
            <b>{stats.win}</b>
            <span>Menang</span>
          </div>
          <div className="stat lose">
            <b>{stats.lose}</b>
            <span>Kalah</span>
          </div>
          <div className="stat draw">
            <b>{stats.draw}</b>
            <span>Seri</span>
          </div>
        </div>
      </div>

      <div className="card">
        <p className="label">Riwayat langkah</p>
        {moves.length === 0 ? (
          <p className="empty">Belum ada langkah.</p>
        ) : (
          <ol className="log">
            {moves
              .slice()
              .reverse()
              .map((move) => (
                <li key={move.id}>
                  <span
                    className={`who ${move.player === 1 ? 'red' : 'yellow'}`}
                    aria-hidden="true"
                  />
                  <span>
                    {move.player === human ? name.trim() || 'Kamu' : 'AI'}
                  </span>
                  <span className="spacer">
                    kolom <span className="col">{COL_NAMES[move.column]}</span>
                  </span>
                </li>
              ))}
          </ol>
        )}
      </div>
    </aside>
  )
}
