import { useEffect, useRef, useState } from 'react'
import { OPPONENT_HINTS, OPPONENT_LABELS } from '@/agent/opponent'
import type { OpponentKind } from '@/agent/opponent'
import { useGame } from '@/app/useGame'
import { useProfile } from '@/app/useProfile'
import { useShare } from '@/app/useShare'
import { useTrainedModel } from '@/app/useTrainedModel'
import type { GameResult } from '@/game/session'
import type { FirstMove } from '@/game/first-move'
import { BoardGrid } from '@/ui/BoardGrid'
import { OpponentNote, OpponentPicker } from '@/ui/OpponentPicker'
import { ResultModal } from '@/ui/ResultModal'
import { SidePanel } from '@/ui/SidePanel'
import { StatusBar } from '@/ui/StatusBar'

export function App() {
  const profile = useProfile()
  const model = useTrainedModel()
  const preferred: OpponentKind =
    profile.opponent ?? (model.artifact ? 'trained' : 'heuristic')
  const active: OpponentKind =
    preferred === 'trained' && !model.artifact ? 'heuristic' : preferred
  const game = useGame(active, model.artifact, profile.firstMove)
  const share = useShare(game.session, profile.name, profile.stats)
  const [dismissedGameId, setDismissedGameId] = useState<number | null>(null)
  const recordedGameId = useRef<number | null>(null)

  /** Permainan berikutnya: pada mode otomatis sisi ikut bergantian. */
  const nextGame = () => {
    game.reset()
    share.clear()
    setDismissedGameId(null)
  }

  /** Kembali ke permainan pertama, dipakai saat lawan atau urutan diubah. */
  const startFresh = (mode: FirstMove) => {
    game.restart(mode)
    share.clear()
    setDismissedGameId(null)
  }

  const chooseOpponent = (kind: OpponentKind) => {
    profile.setOpponent(kind)
    startFresh(profile.firstMove)
  }

  const chooseFirstMove = (mode: FirstMove) => {
    profile.setFirstMove(mode)
    startFresh(mode)
  }

  const { status } = game.session
  const { record } = profile
  useEffect(() => {
    if (status === 'playing' || recordedGameId.current === game.gameId) return
    recordedGameId.current = game.gameId
    record(status)
  }, [status, game.gameId, record])

  const showResult = status !== 'playing' && dismissedGameId !== game.gameId

  return (
    <main className="shell">
      <header className="hero">
        <div>
          <p className="kicker">
            Tugas Besar Machine Learning &middot; Connect 4
          </p>
          <h1>
            Lawan agen <span>Connect 4</span>
          </h1>
          <p className="sub">
            {game.session.human === 1 ? (
              <>
                Kamu memegang disc <strong>merah</strong> dan melangkah lebih
                dulu.
              </>
            ) : (
              <>
                Agen memegang disc <strong>merah</strong>; kamu disc kuning dan
                melangkah kedua.
              </>
            )}{' '}
            Susun empat disc sejajar sebelum agen melakukannya.
          </p>
        </div>
        <div className="badge" title={OPPONENT_HINTS[active]}>
          <span
            className={`dot ${model.artifact ? active : 'missing'}`}
            aria-hidden="true"
          />
          {model.loading ? 'Memuat model' : OPPONENT_LABELS[active]}
        </div>
      </header>

      <div className="grid">
        <section className="card" aria-label="Area permainan">
          <StatusBar
            status={status}
            turn={game.session.turn}
            human={game.session.human}
            thinking={game.thinking}
            opponentLabel={OPPONENT_LABELS[active]}
          />

          <BoardGrid
            board={game.session.board}
            legal={game.legal}
            winCells={game.session.winCells}
            lastMove={game.session.lastMove}
            onPlay={game.playHuman}
          />

          <div className="controls">
            <button type="button" className="primary" onClick={nextGame}>
              Mulai ulang
            </button>
            <OpponentPicker
              value={active}
              trained={model.artifact !== null}
              onChange={chooseOpponent}
            />
          </div>
        </section>

        <SidePanel
          name={profile.name}
          stats={profile.stats}
          moves={game.session.moves}
          human={game.session.human}
          firstMove={profile.firstMove}
          onNameChange={profile.setName}
          onFirstMoveChange={chooseFirstMove}
        />
      </div>

      <footer className="foot">
        <OpponentNote
          value={preferred}
          trained={model.artifact !== null}
          scheme={model.artifact?.scheme ?? null}
          episode={model.episode}
          error={model.error}
          stats={profile.stats}
        />
      </footer>

      {showResult && (
        <ResultModal
          result={status as GameResult}
          name={profile.name}
          stats={profile.stats}
          sharing={share.sharing}
          message={share.message}
          onReplay={nextGame}
          onShare={share.share}
          onClose={() => setDismissedGameId(game.gameId)}
        />
      )}
    </main>
  )
}
