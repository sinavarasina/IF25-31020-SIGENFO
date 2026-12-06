import { COL_NAMES } from '@/game/board'
import type { MoveRecord } from '@/game/session'
import type { Stats } from '@/app/storage'

export type SidePanelProps = {
  name: string
  stats: Stats
  moves: MoveRecord[]
  onNameChange: (name: string) => void
}

export function SidePanel({
  name,
  stats,
  moves,
  onNameChange,
}: SidePanelProps) {
  return (
    <aside className="side">
      <div className="card">
        <p className="label">Pemain</p>
        <input
          type="text"
          value={name}
          maxLength={24}
          placeholder="Nama kamu (opsional)"
          aria-label="Nama pemain"
          onChange={(event) => onNameChange(event.target.value)}
        />

        <div style={{ height: 16 }} />

        <p className="label">Rekor sesi ini</p>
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
          <ul className="log">
            {moves
              .slice()
              .reverse()
              .map((move) => (
                <li key={move.id}>
                  <span
                    className={`who ${move.player === 1 ? 'red' : 'yellow'}`}
                  />
                  <span>
                    {move.player === 1 ? name.trim() || 'Kamu' : 'AI'}
                  </span>
                  <span className="spacer">
                    kolom <span className="col">{COL_NAMES[move.column]}</span>
                  </span>
                </li>
              ))}
          </ul>
        )}
      </div>
    </aside>
  )
}
