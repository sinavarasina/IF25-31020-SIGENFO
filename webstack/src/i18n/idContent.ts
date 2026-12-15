import type { ContentMessages } from './contentTypes'

export const ID_CONTENT: ContentMessages = {
  customize: {
    title: 'Tema & Tampilan',
    palette: 'Palet Warna',
    player1: 'Pemain 1',
    player2: 'Pemain 2',
    colorAria: (title) => `Warna ${title}`,
    skinAria: (title) => `Skin ${title}`,
    uiPrefs: 'Tampilan UI',
    showMoveLog: 'Riwayat langkah di layar utama',
    showScore: 'Skor di layar utama',
    showColumnHints: 'Panah indikator kolom',
    reset: 'Reset Default Gruvbox',
    palettes: {
      gruvbox: 'Gruvbox',
      nord: 'Nord',
      catppuccin: 'Catppuccin',
      everforest: 'Everforest',
      solarized: 'Solarized',
    },
    colors: {
      red: 'Merah',
      yellow: 'Kuning',
      orange: 'Oranye',
      blue: 'Biru',
      green: 'Hijau',
      purple: 'Ungu',
      aqua: 'Aqua',
    },
    skins: {
      flat: 'Polos',
      ring: 'Cincin',
      star: 'Bintang',
      diamond: 'Wajik',
      target: 'Target',
      bolt: 'Petir',
    },
  },
  stats: {
    title: 'Statistik & Riwayat',
    win: 'Menang',
    lose: 'Kalah',
    draw: 'Seri',
    moveLog: 'Riwayat Langkah',
    emptyLog: 'Belum ada langkah.',
    columnPrefix: 'Kolom',
  },
  result: {
    title: 'Hasil Pertandingan',
    titles: {
      win: 'KAMU MENANG',
      lose: 'AI MENANG',
      draw: 'SERI',
    },
    winSub: 'Empat kepingan sejajar.',
    winSubNamed: (name) => `${name} menyusun 4 sejajar.`,
    loseSub: 'AI menyusun 4 sejajar.',
    drawSub: 'Papan penuh tanpa pemenang.',
    playAgain: 'Main lagi',
    preparing: 'Menyiapkan...',
    share: 'Bagikan hasil',
  },
  board: {
    cellEmpty: (row, col) => `Baris ${row} kolom ${col}, kosong`,
    cellOccupied: (row, col, color) =>
      `Baris ${row} kolom ${col}, kepingan ${color}`,
  },
  notes: {
    loadError:
      'Gagal memuat artefak model dari public/models/. Sementara memakai lawan heuristik.',
    trainedLead: (model, episode) =>
      `Lawan memakai model${model} hasil training${episode} dari `,
    trainedTail: ', dihitung di browser.',
    missingLead: 'Belum ada artefak model. Jalankan training lalu salin ',
    missingOr: ' atau ',
    missingTo: ' ke ',
    missingTail:
      ', lalu muat ulang halaman. Sementara memakai lawan heuristik.',
    heuristicLead: 'Lawan memakai bobot pembanding ',
    heuristicTail: (stats) =>
      `, bukan hasil training. Rekor sekarang ${stats.win} menang / ${stats.lose} kalah / ${stats.draw} seri.`,
    random:
      'Lawan memilih kolom legal secara acak. Berguna sebagai pembanding bawah.',
  },
  share: {
    captions: {
      win: 'Aku baru saja mengalahkan agen Connect 4 hasil training. Kamu berani coba?',
      lose: 'Agen Connect 4-nya susah dikalahkan. Kamu bisa lebih baik?',
      draw: 'Main Connect 4 sampai papan penuh, seri.',
    },
    downloaded:
      'Gambar tersimpan di folder Download. Buka Instagram, pilih Story, lalu tambahkan dari galeri.',
    shared: 'Berhasil dibagikan.',
    failed: 'Gagal membuat gambar hasil. Coba lagi.',
    cardKicker: 'CONNECT 4  ·  REINFORCEMENT LEARNING',
    cardNotes: {
      win: 'Empat disc sejajar sebelum AI.',
      lose: 'AI menyusun empat lebih dulu. Coba lagi!',
      draw: 'Papan penuh, tidak ada yang menang.',
    },
    cardWin: 'MENANG',
    cardLose: 'KALAH',
    cardDraw: 'SERI',
    cardCta: 'Kalahkan AI-nya?',
    cardFooter: 'Tugas Besar Machine Learning · Teknik Informatika ITERA',
    fileName: 'sigenfo-hasil.png',
    shareTitle: 'SIGENFO Connect 4',
    canvasUnsupported: 'Canvas tidak didukung browser ini.',
    blobFailed: 'Gagal membuat gambar hasil.',
  },
}
