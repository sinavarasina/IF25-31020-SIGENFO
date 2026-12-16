import type { OpponentKind } from '@/agent/opponent'
import type { FirstMove } from '@/game/first-move'
import type { TrainedModelId } from '@/model/catalog'

export type Locale = 'id' | 'en'
export type LocalePreference = 'system' | Locale

export const LOCALE_ORDER: readonly LocalePreference[] = ['system', 'id', 'en']

export type CoreMessages = {
  app: {
    title: string
    description: string
    brandMain: string
    brandNum: string
    you: string
    ai: string
    close: string
    loading: string
    playArea: string
    boardPane: string
    boardLabel: string
  }
  topbar: {
    brandAria: string
    changeOpponent: string
    controls: string
    restart: string
    setupAria: string
    setupTitle: string
    customizeAria: string
    customizeTitle: string
    statsAria: string
    statsTitle: string
    toLight: string
    toDark: string
  }
  status: {
    yourTurn: string
    aiThinking: string
    youWin: string
    aiWin: string
    draw: string
    scoreTitle: string
    winShort: string
    loseShort: string
    drawShort: string
  }
  setup: {
    title: string
    opponent: string
    model: string
    modelUnavailable: string
    firstMove: string
    playerName: string
    playerNamePlaceholder: string
    language: string
  }
  opponents: {
    labels: Record<OpponentKind, string>
    hints: Record<OpponentKind, string>
  }
  firstMoves: {
    labels: Record<FirstMove, string>
    hints: Record<FirstMove, string>
  }
  locales: {
    labels: Record<LocalePreference, string>
    hints: Record<LocalePreference, string>
  }
  models: {
    labels: Record<TrainedModelId, string>
    episodeShort: (episode: number) => string
  }
  leaderboard: {
    tabStats: string
    tabTop10: string
    title: string
    rankCol: string
    playerCol: string
    scoreCol: string
    qnetCol: string
    qlearnCol: string
    pts: string
    empty: string
    nameTaken: string
    rankedHint: string
    offlineHint: string
  }
}
