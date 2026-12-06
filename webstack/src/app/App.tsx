import { useEffect, useRef, useState } from 'react'
import { OPPONENT_HINTS, OPPONENT_LABELS } from '@/agent/opponent'
import type { OpponentKind } from '@/agent/opponent'
import { useGame } from '@/app/useGame'
import { useProfile } from '@/app/useProfile'
import { useShare } from '@/app/useShare'
import { useTrainedModel } from '@/app/useTrainedModel'
import type { GameResult } from '@/share/card'
import { BoardGrid } from '@/ui/BoardGrid'
import { OpponentNote, OpponentPicker } from '@/ui/OpponentPicker'
import { ResultModal } from '@/ui/ResultModal'
import { SidePanel } from '@/ui/SidePanel'
import { StatusBar } from '@/ui/StatusBar'

export function App() {
  const profile = useProfile()
  const model = useTrainedModel()
  const game = useGame(profile.opponent ?? 'heuristic', model.weights)
  const share = useShare(game.session, profile.name, profile.stats)
  const [showResult, setShowResult] = useState(false)
  const recorded = useRef<string>('')

  const active: OpponentKind =
    profile.opponent ?? (model.weights ? 'trained' : 'heuristic')

  const resetAll = () => {
    game.reset()
    share.clear()
    setShowResult(false)
  }

  const chooseOpponent = (kind: OpponentKind) => {
    profile.setOpponent(kind)
    resetAll()
  }

  const { status } = game.session
  const record = profile.record
  useEffect(() => {
    if (status === 'playing') return
    const key = `${status}|${game.session.moves.length}`
    if (recorded.current === key) return
    recorded.current = key
    record(status)
    setShowResult(true)
  }, [status, game.session.moves.length, record])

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
            Kamu memegang disc <strong>merah</strong> dan melangkah lebih dulu.
            Susun empat disc sejajar sebelum agen melakukannya.
          </p>
        </div>
        <div className="badge" title={OPPONENT_HINTS[active]}>
          <span className={`dot ${model.weights ? active : 'missing'}`} />
          {model.loading ? 'Memuat model' : OPPONENT_LABELS[active]}
        </div>
      </header>

      <div className="grid">
        <section className="card">
          <StatusBar
            status={status}
            turn={game.session.turn}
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
            <button className="primary" onClick={resetAll}>
              Mulai ulang
            </button>
            <OpponentPicker
              value={active}
              trained={model.weights !== null}
              onChange={chooseOpponent}
            />
          </div>
        </section>

        <SidePanel
          name={profile.name}
          stats={profile.stats}
          moves={game.session.moves}
          onNameChange={profile.setName}
        />
      </div>

      <div className="foot">
        <OpponentNote
          value={active}
          trained={model.weights !== null}
          episode={model.episode}
          error={model.error}
          stats={profile.stats}
        />
      </div>

      {showResult && status !== 'playing' && (
        <ResultModal
          result={status as GameResult}
          name={profile.name}
          stats={profile.stats}
          sharing={share.sharing}
          message={share.message}
          onReplay={resetAll}
          onShare={share.share}
          onClose={() => setShowResult(false)}
        />
      )}
    </main>
  )
}
