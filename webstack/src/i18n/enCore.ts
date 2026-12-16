import type { CoreMessages } from './coreTypes'

export const EN_CORE: CoreMessages = {
  app: {
    title: 'SIGENFO - Connect 4 Reinforcement Learning',
    description:
      'Play Connect 4 in your browser against trained Q-Network and Q-Learning reinforcement learning agents. Built by Informatics Engineering ITERA.',
    brandMain: 'Connect',
    brandNum: '4',
    you: 'You',
    ai: 'AI',
    close: 'Close',
    loading: 'Loading...',
    playArea: 'Game area',
    boardPane: 'Game board panel',
    boardLabel: 'Connect 4 board',
  },
  topbar: {
    brandAria: 'Game title and active opponent',
    changeOpponent: 'Change opponent and model',
    controls: 'Game controls',
    restart: 'Restart game',
    setupAria: 'Game settings',
    setupTitle: 'Settings',
    customizeAria: 'Customize theme and discs',
    customizeTitle: 'Theme & UI',
    statsAria: 'Statistics and move history',
    statsTitle: 'Stats & History',
    toLight: 'Switch to light theme',
    toDark: 'Switch to dark theme',
  },
  status: {
    yourTurn: 'Your turn',
    aiThinking: 'AI thinking',
    youWin: 'You win',
    aiWin: 'AI wins',
    draw: 'Draw',
    scoreTitle: 'Open statistics and move history',
    winShort: 'W',
    loseShort: 'L',
    drawShort: 'D',
  },
  setup: {
    title: 'Game Settings',
    opponent: 'Opponent',
    model: 'Model',
    modelUnavailable: 'Trained model is unavailable',
    firstMove: 'First move',
    playerName: 'Player Name',
    playerNamePlaceholder: 'Optional',
    language: 'Language',
  },
  opponents: {
    labels: {
      trained: 'Trained',
      heuristic: 'Heuristic',
      random: 'Random',
    },
    hints: {
      trained: 'Play against a trained reinforcement learning model.',
      heuristic: 'Play against a rule-based heuristic opponent.',
      random: 'Picks a random legal column.',
    },
  },
  firstMoves: {
    labels: {
      auto: 'Alternate',
      human: 'You first',
      agent: 'AI first',
    },
    hints: {
      auto: 'Odd games start with you; even games start with AI.',
      human: 'You always play first as Player 1.',
      agent: 'AI always plays first as Player 1.',
    },
  },
  locales: {
    labels: {
      system: 'System',
      id: 'Indonesia',
      en: 'English',
    },
    hints: {
      system: 'Follow browser or operating system language.',
      id: 'Use Bahasa Indonesia.',
      en: 'Use English.',
    },
  },
  models: {
    labels: {
      'q-network': 'Q-Network',
      'linear-q': 'Q-Learning',
    },
    episodeShort: (episode) => ` (ep ${episode})`,
  },
  leaderboard: {
    tabStats: 'My Stats',
    tabTop10: 'Top 10',
    title: 'Top 10 Leaderboard',
    rankCol: '#',
    playerCol: 'Player',
    scoreCol: 'Pts',
    qnetCol: 'Q-Net',
    qlearnCol: 'Q-Learn',
    pts: 'pts',
    empty: 'No ranked scores yet.',
    nameTaken: 'That name is already taken — your previous name was kept.',
    rankedHint: 'Beat Q-Network (+3) or Q-Learning (+1) for ranked points.',
    offlineHint:
      'Showing cached snapshot. Connect online to submit ranked scores.',
  },
}
