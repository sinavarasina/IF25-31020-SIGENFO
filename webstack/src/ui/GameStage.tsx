import type { Session, Stats } from '@/game/session'
import type { Appearance } from '@/theme/appearance'
import { BoardGrid } from './BoardGrid'
import { MoveLogList } from './MoveLogList'
import { StatusBar } from './StatusBar'

export type GameStageProps = {
  session: Session
  legal: number[]
  thinking: boolean
  name: string
  stats: Stats
  appearance: Appearance
  onPlay: (column: number) => void
  onOpenStats: () => void
}

export function GameStage({
  session,
  legal,
  thinking,
  name,
  stats,
  appearance,
  onPlay,
  onOpenStats,
}: GameStageProps) {
  return (
    <section
      className={appearance.showMoveLog ? 'stage with-log' : 'stage'}
      aria-label="Area permainan"
    >
      <div className="board-pane">
        <div className="hud">
          <StatusBar
            status={session.status}
            turn={session.turn}
            human={session.human}
            thinking={thinking}
            appearance={appearance}
          />
          {appearance.showScore && (
            <button
              type="button"
              className="pill score-mini"
              title="Buka statistik dan riwayat"
              onClick={onOpenStats}
            >
              <span className="w">{stats.win}M</span>
              <span className="l">{stats.lose}K</span>
              <span className="d">{stats.draw}S</span>
            </button>
          )}
        </div>
        <BoardGrid
          board={session.board}
          legal={legal}
          winCells={session.winCells}
          lastMove={session.lastMove}
          appearance={appearance}
          onPlay={onPlay}
        />
      </div>

      {appearance.showMoveLog && (
        <aside className="inline-log" aria-label="Riwayat langkah">
          <p className="label">Riwayat langkah</p>
          <MoveLogList
            moves={session.moves}
            human={session.human}
            name={name}
            appearance={appearance}
          />
        </aside>
      )}
    </section>
  )
}
