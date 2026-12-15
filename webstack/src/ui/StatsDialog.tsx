import type { Player } from '@/game/board'
import type { MoveRecord, Stats } from '@/game/session'
import type { Appearance } from '@/theme/appearance'
import { MoveLogList } from './MoveLogList'
import { SheetDialog } from './SheetDialog'

export type StatsDialogProps = {
  open: boolean
  name: string
  stats: Stats
  moves: MoveRecord[]
  human: Player
  appearance: Appearance
  onClose: () => void
}

export function StatsDialog({
  open,
  name,
  stats,
  moves,
  human,
  appearance,
  onClose,
}: StatsDialogProps) {
  return (
    <SheetDialog open={open} title="Statistik & Riwayat" onClose={onClose}>
      <div className="stats-grid">
        <div className="stat-box win">
          <b>{stats.win}</b>
          <span>Menang</span>
        </div>
        <div className="stat-box lose">
          <b>{stats.lose}</b>
          <span>Kalah</span>
        </div>
        <div className="stat-box">
          <b>{stats.draw}</b>
          <span>Seri</span>
        </div>
      </div>

      <div>
        <p className="label">Riwayat Langkah</p>
        <MoveLogList
          moves={moves}
          human={human}
          name={name}
          appearance={appearance}
        />
      </div>
    </SheetDialog>
  )
}
