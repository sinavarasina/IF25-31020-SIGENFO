import { useEffect, useRef, useState } from 'react'
import type { OpponentKind } from '@/agent/opponent'
import { resolveActiveOpponent } from '@/app/resolveOpponent'
import { useAppearance } from '@/app/useAppearance'
import { useGame } from '@/app/useGame'
import { useLeaderboard } from '@/app/useLeaderboard'
import { useLocale } from '@/app/useLocale'
import { useProfile } from '@/app/useProfile'
import { useShare } from '@/app/useShare'
import { useTrainedModel } from '@/app/useTrainedModel'
import type { FirstMove } from '@/game/first-move'
import { I18nProvider } from '@/i18n/I18nProvider'
import type { TrainedModelId } from '@/model/catalog'
import { AppDialogs } from '@/app/AppDialogs'
import type { ActiveSheet } from '@/app/AppDialogs'
import { GameStage } from '@/ui/GameStage'
import { TopBar } from '@/ui/TopBar'

export function App() {
  const i18n = useLocale()
  const profile = useProfile()
  const model = useTrainedModel()
  const ui = useAppearance()
  const opp = resolveActiveOpponent(
    profile.opponent,
    profile.trainedModel,
    model.models,
    model.available,
    i18n.t,
  )
  const game = useGame(opp.active, opp.artifact, profile.firstMove)
  const leaderboard = useLeaderboard({
    gameId: game.gameId,
    session: game.session,
    name: profile.name,
    activeOpponent: opp.active,
    selectedModel: opp.selectedModel,
    selectedModelEpisode: opp.artifact?.episode ?? null,
  })
  const share = useShare({
    session: game.session,
    name: profile.name,
    opponentLabel: opp.label,
    stats: profile.stats,
    appearance: ui.appearance,
    t: i18n.t,
  })
  const [sheet, setSheet] = useState<ActiveSheet>(null)
  const [dismissedGameId, setDismissedGameId] = useState<number | null>(null)
  const recordedGameId = useRef<number | null>(null)

  const startFresh = (mode?: FirstMove) => {
    if (mode) game.restart(mode)
    else game.reset()
    share.clear()
    setDismissedGameId(null)
  }

  const chooseOpponent = (kind: OpponentKind) => {
    profile.setOpponent(kind)
    startFresh(profile.firstMove)
  }

  const chooseTrainedModel = (id: TrainedModelId) => {
    profile.setTrainedModel(id)
    if (profile.opponent !== 'trained') profile.setOpponent('trained')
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

  return (
    <I18nProvider value={i18n}>
      <TopBar
        activeOpponent={opp.active}
        opponentLabel={opp.label}
        loadingModel={model.loading}
        scheme={ui.resolvedScheme}
        onRestart={() => startFresh()}
        onOpenSetup={() => setSheet('setup')}
        onOpenCustomize={() => setSheet('customize')}
        onOpenStats={() => setSheet('stats')}
        onToggleScheme={ui.toggleScheme}
      />

      <GameStage
        session={game.session}
        legal={game.legal}
        thinking={game.thinking}
        name={profile.name}
        stats={profile.stats}
        appearance={ui.appearance}
        onPlay={game.playHuman}
        onOpenStats={() => setSheet('stats')}
      />

      <AppDialogs
        sheet={sheet}
        onCloseSheet={() => setSheet(null)}
        showResult={status !== 'playing' && dismissedGameId !== game.gameId}
        onDismissResult={() => setDismissedGameId(game.gameId)}
        profile={profile}
        model={model}
        ui={ui}
        game={game}
        leaderboard={leaderboard}
        share={share}
        opp={opp}
        onOpponentChange={chooseOpponent}
        onModelChange={chooseTrainedModel}
        onFirstMoveChange={chooseFirstMove}
        onReplay={() => startFresh()}
      />
    </I18nProvider>
  )
}
