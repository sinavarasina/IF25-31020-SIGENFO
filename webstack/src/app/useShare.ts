import { useCallback, useState } from 'react'
import type { GameResult, Session, Stats } from '@/game/session'
import type { Messages } from '@/i18n/types'
import { buildShareCard } from '@/share/card'
import { shareImage } from '@/share/send'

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
  t: Messages,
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
          messages: t,
        })
        const outcome = await shareImage(blob, {
          fileName: t.share.fileName,
          title: t.share.shareTitle,
          text: t.share.captions[result],
        })
        if (outcome === 'downloaded') setMessage(t.share.downloaded)
        else if (outcome === 'shared') setMessage(t.share.shared)
      } catch {
        setMessage(t.share.failed)
      } finally {
        setSharing(false)
      }
    }

    void run()
  }, [sharing, session, name, stats, t])

  return { sharing, message, share, clear }
}
