import type { GameResult, Stats } from '@/game/session'
import type { DiscColorId, DiscSkinId, PaletteId } from '@/theme/appearance'

export type ContentMessages = {
  customize: {
    title: string
    palette: string
    player1: string
    player2: string
    colorAria: (title: string) => string
    colorTaken: (owner: string) => string
    skinAria: (title: string) => string
    uiPrefs: string
    showMoveLog: string
    showScore: string
    showColumnHints: string
    reset: string
    palettes: Record<PaletteId, string>
    colors: Record<DiscColorId, string>
    skins: Record<DiscSkinId, string>
  }
  stats: {
    title: string
    win: string
    lose: string
    draw: string
    moveLog: string
    emptyLog: string
    columnPrefix: string
  }
  result: {
    title: string
    titles: Record<GameResult, string>
    winSub: string
    winSubNamed: (name: string) => string
    loseSub: string
    drawSub: string
    playAgain: string
    preparing: string
    share: string
    copy: string
    download: string
  }
  board: {
    cellEmpty: (row: number, col: string) => string
    cellOccupied: (row: number, col: string, color: string) => string
  }
  notes: {
    loadError: string
    trainedLead: (model: string, episode: string) => string
    trainedTail: string
    missingLead: string
    missingOr: string
    missingTo: string
    missingTail: string
    heuristicLead: string
    heuristicTail: (stats: Stats) => string
    random: string
  }
  share: {
    captions: Record<GameResult, string>
    downloaded: string
    shared: string
    copiedImage: string
    copiedText: string
    failed: string
    cardKicker: string
    cardMeta: (opponent: string, moves: number) => string
    cardNotes: Record<GameResult, string>
    cardWin: string
    cardLose: string
    cardDraw: string
    cardCta: string
    cardFooter: string
    textSummary: (
      title: string,
      opponent: string,
      moves: number,
      stats: Stats,
    ) => string
    fileName: string
    shareTitle: string
    canvasUnsupported: string
    blobFailed: string
  }
}
