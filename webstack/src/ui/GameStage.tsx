import type { Session, Stats } from '@/game/session'
import { useI18n } from '@/i18n/context'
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
  const { t } = useI18n()

  return (
    <main
      className={appearance.showMoveLog ? 'stage with-log' : 'stage'}
      aria-label={t.app.playArea}
    >
      <section className="board-pane" aria-label={t.app.boardPane}>
        <header className="hud">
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
              title={t.status.scoreTitle}
              onClick={onOpenStats}
            >
              <span className="w">
                {stats.win}
                {t.status.winShort}
              </span>
              <span className="l">
                {stats.lose}
                {t.status.loseShort}
              </span>
              <span className="d">
                {stats.draw}
                {t.status.drawShort}
              </span>
            </button>
          )}
        </header>
        <BoardGrid
          board={session.board}
          legal={legal}
          winCells={session.winCells}
          lastMove={session.lastMove}
          appearance={appearance}
          onPlay={onPlay}
        />
      </section>

      {appearance.showMoveLog && (
        <aside className="inline-log" aria-label={t.stats.moveLog}>
          <h2 className="label">{t.stats.moveLog}</h2>
          <MoveLogList
            moves={session.moves}
            human={session.human}
            name={name}
            appearance={appearance}
          />
        </aside>
      )}
    </main>
  )
}
