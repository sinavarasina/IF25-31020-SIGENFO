import type { ActiveOpponentState } from '@/app/resolveOpponent'
import type { AppearanceState } from '@/app/useAppearance'
import type { GameState } from '@/app/useGame'
import type { Profile } from '@/app/useProfile'
import type { ShareState } from '@/app/useShare'
import type { TrainedModels } from '@/app/useTrainedModel'
import type { FirstMove } from '@/game/first-move'
import type { GameResult } from '@/game/session'
import type { LeaderboardState } from '@/leaderboard/types'
import type { TrainedModelId } from '@/model/catalog'
import type { OpponentKind } from '@/agent/opponent'
import { CustomizeDialog } from '@/ui/CustomizeDialog'
import { ResultModal } from '@/ui/ResultModal'
import { SetupDialog } from '@/ui/SetupDialog'
import { StatsDialog } from '@/ui/StatsDialog'

export type ActiveSheet = 'setup' | 'customize' | 'stats' | null

export type AppDialogsProps = {
  sheet: ActiveSheet
  onCloseSheet: () => void
  showResult: boolean
  onDismissResult: () => void
  profile: Profile
  model: TrainedModels
  ui: AppearanceState
  game: GameState
  leaderboard: LeaderboardState
  share: ShareState
  opp: ActiveOpponentState
  onOpponentChange: (kind: OpponentKind) => void
  onModelChange: (id: TrainedModelId) => void
  onFirstMoveChange: (mode: FirstMove) => void
  onReplay: () => void
}

export function AppDialogs(props: AppDialogsProps) {
  const { profile, model, ui, game, leaderboard, share, opp } = props
  const { status } = game.session
  const trained = opp.selectedModel !== null

  return (
    <>
      <SetupDialog
        open={props.sheet === 'setup'}
        onClose={props.onCloseSheet}
        name={profile.name}
        onNameChange={profile.setName}
        firstMove={profile.firstMove}
        onFirstMoveChange={props.onFirstMoveChange}
        activeOpponent={opp.active}
        preferredOpponent={opp.preferred}
        trained={trained}
        selectedModel={opp.selectedModel}
        availableModels={model.available}
        models={model.models}
        modelHasError={model.hasError}
        onOpponentChange={props.onOpponentChange}
        onModelChange={props.onModelChange}
      />
      <CustomizeDialog
        open={props.sheet === 'customize'}
        appearance={ui.appearance}
        onUpdate={ui.updateAppearance}
        onReset={ui.resetAppearance}
        onClose={props.onCloseSheet}
      />
      <StatsDialog
        open={props.sheet === 'stats'}
        name={profile.name}
        stats={profile.stats}
        moves={game.session.moves}
        human={game.session.human}
        appearance={ui.appearance}
        leaderboard={leaderboard}
        onClose={props.onCloseSheet}
      />
      {status !== 'playing' && (
        <ResultModal
          open={props.showResult}
          result={status as GameResult}
          name={profile.name}
          stats={profile.stats}
          sharing={share.busy}
          message={share.message}
          onReplay={props.onReplay}
          onShare={share.share}
          onCopy={share.copy}
          onDownload={share.download}
          onClose={props.onDismissResult}
        />
      )}
    </>
  )
}
