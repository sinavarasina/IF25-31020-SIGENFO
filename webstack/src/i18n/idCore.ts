import type { CoreMessages } from './coreTypes'

export const ID_CORE: CoreMessages = {
  app: {
    title: 'SIGENFO - Connect 4 Reinforcement Learning',
    description:
      'Mainkan Connect 4 di browser melawan agen Reinforcement Learning Q-Network dan Q-Learning. Proyek Teknik Informatika ITERA.',
    brandMain: 'Connect',
    brandNum: '4',
    you: 'Kamu',
    ai: 'AI',
    close: 'Tutup',
    loading: 'Memuat...',
    playArea: 'Area permainan',
    boardPane: 'Panel papan permainan',
    boardLabel: 'Papan Connect 4',
  },
  topbar: {
    brandAria: 'Judul permainan dan lawan aktif',
    changeOpponent: 'Ubah lawan dan model',
    controls: 'Kontrol permainan',
    restart: 'Mulai ulang',
    setupAria: 'Pengaturan permainan',
    setupTitle: 'Pengaturan',
    customizeAria: 'Kustomisasi tema dan kepingan',
    customizeTitle: 'Tema & Tampilan',
    statsAria: 'Statistik dan riwayat',
    statsTitle: 'Statistik & Riwayat',
    toLight: 'Ganti ke tema terang',
    toDark: 'Ganti ke tema gelap',
  },
  status: {
    yourTurn: 'Giliranmu',
    aiThinking: 'AI berpikir',
    youWin: 'Kamu menang',
    aiWin: 'AI menang',
    draw: 'Seri',
    scoreTitle: 'Buka statistik dan riwayat',
    winShort: 'M',
    loseShort: 'K',
    drawShort: 'S',
  },
  setup: {
    title: 'Pengaturan Permainan',
    opponent: 'Lawan',
    model: 'Model',
    modelUnavailable: 'Model terlatih belum tersedia',
    firstMove: 'Jalan dulu',
    playerName: 'Nama Pemain',
    playerNamePlaceholder: 'Opsional',
    language: 'Bahasa',
  },
  opponents: {
    labels: {
      trained: 'Terlatih',
      heuristic: 'Heuristik',
      random: 'Acak',
    },
    hints: {
      trained: 'Bermain melawan model reinforcement learning terlatih.',
      heuristic: 'Bermain melawan lawan heuristik berbasis aturan.',
      random: 'Kolom legal dipilih secara acak.',
    },
  },
  firstMoves: {
    labels: {
      auto: 'Gantian',
      human: 'Kamu dulu',
      agent: 'AI dulu',
    },
    hints: {
      auto: 'Permainan ganjil kamu melangkah dulu, permainan genap AI dulu.',
      human: 'Kamu selalu melangkah pertama sebagai Pemain 1.',
      agent: 'AI selalu melangkah pertama sebagai Pemain 1.',
    },
  },
  locales: {
    labels: {
      system: 'Sistem',
      id: 'Indonesia',
      en: 'English',
    },
    hints: {
      system: 'Mengikuti bahasa browser atau sistem operasi.',
      id: 'Gunakan Bahasa Indonesia.',
      en: 'Gunakan Bahasa Inggris.',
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
    tabStats: 'Statistikku',
    tabTop10: 'Top 10',
    title: 'Papan Peringkat Top 10',
    rankCol: '#',
    playerCol: 'Pemain',
    scoreCol: 'Poin',
    qnetCol: 'Q-Net',
    qlearnCol: 'Q-Learn',
    pts: 'poin',
    empty: 'Belum ada skor peringkat.',
    nameTaken: 'Nama sudah dipakai pemain lain — nama lamamu dipertahankan.',
    rankedHint:
      'Kalahkan Q-Network (+3) atau Q-Learning (+1) untuk poin peringkat.',
    offlineHint:
      'Menampilkan snapshot lokal. Hubungkan online untuk mengirim skor.',
  },
}
