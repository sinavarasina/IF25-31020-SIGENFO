import { useCallback, useState } from 'react'
import { buildShareCard } from '@/share/card'
import type { GameResult } from '@/share/card'
import { shareImage } from '@/share/send'
import type { Session } from '@/game/session'
import type { Stats } from '@/app/storage'

const CAPTION: Record<GameResult, string> = {
  win: 'Aku baru saja mengalahkan agen Connect 4 hasil training. Kamu berani coba?',
  lose: 'Agen Connect 4-nya susah dikalahkan. Kamu bisa lebih baik?',
  draw: 'Main Connect 4 sampai papan penuh, seri.',
}

export type ShareState = {
  sharing: boolean
  message: string
  share: () => void
  clear: () => void
}

export function useShare(
  session: Session,
  name: string,
  stats: Stats,
): ShareState {
  const [sharing, setSharing] = useState(false)
  const [message, setMessage] = useState('')

  const clear = useCallback(() => setMessage(''), [])

  const share = useCallback(() => {
    if (sharing || session.status === 'playing') return
    const result: GameResult = session.status
    setSharing(true)
    setMessage('')

    const run = async () => {
      try {
        const blob = await buildShareCard({
          board: session.board,
          result,
          name,
          winCells: session.winCells,
          stats,
        })
        const outcome = await shareImage(blob, CAPTION[result])
        if (outcome === 'downloaded') {
          setMessage(
            'Gambar tersimpan di folder Download. Buka Instagram, pilih Story, lalu tambahkan dari galeri.',
          )
        } else if (outcome === 'shared') {
          setMessage('Berhasil dibagikan.')
        }
      } catch {
        setMessage('Gagal membuat gambar hasil. Coba lagi.')
      } finally {
        setSharing(false)
      }
    }

    void run()
  }, [sharing, session, name, stats])

  return { sharing, message, share, clear }
}
