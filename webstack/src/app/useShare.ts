import { useCallback, useState } from 'react'
import type { GameResult, Session, Stats } from '@/game/session'
import type { Messages } from '@/i18n/types'
import { buildShareCard } from '@/share/card'
import { copySharePayload, downloadBlob, shareImage } from '@/share/send'
import type { Appearance } from '@/theme/appearance'

export type ShareState = {
  busy: boolean
  message: string
  share: () => void
  copy: () => void
  download: () => void
  clear: () => void
}

export type ShareContext = {
  session: Session
  name: string
  opponentLabel: string
  stats: Stats
  appearance: Appearance
  t: Messages
}

export function useShare(ctx: ShareContext): ShareState {
  const { session, name, opponentLabel, stats, appearance, t } = ctx
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const clear = useCallback(() => setMessage(''), [])

  const renderCard = useCallback(
    (result: GameResult) =>
      buildShareCard({
        board: session.board,
        result,
        name,
        opponentLabel,
        moveCount: session.moves.length,
        winCells: session.winCells,
        stats,
        p1Skin: appearance.p1Skin,
        p2Skin: appearance.p2Skin,
        messages: t,
      }),
    [session, name, opponentLabel, stats, appearance, t],
  )

  const runAction = useCallback(
    (task: (blob: Blob, result: GameResult) => Promise<string>) => {
      if (busy || session.status === 'playing') return
      const result: GameResult = session.status
      setBusy(true)
      setMessage('')

      const run = async () => {
        try {
          const blob = await renderCard(result)
          const note = await task(blob, result)
          if (note) setMessage(note)
        } catch {
          setMessage(t.share.failed)
        } finally {
          setBusy(false)
        }
      }

      void run()
    },
    [busy, session.status, renderCard, t.share.failed],
  )

  const share = useCallback(() => {
    runAction(async (blob, result) => {
      const summary = t.share.textSummary(
        t.result.titles[result],
        opponentLabel,
        session.moves.length,
        stats,
      )
      const outcome = await shareImage(blob, {
        fileName: t.share.fileName,
        title: t.share.shareTitle,
        text: t.share.captions[result],
        summary,
      })
      if (outcome === 'shared') return t.share.shared
      if (outcome === 'downloaded') return t.share.downloaded
      return ''
    })
  }, [runAction, t, opponentLabel, session.moves.length, stats])

  const copy = useCallback(() => {
    runAction(async (blob, result) => {
      const summary = t.share.textSummary(
        t.result.titles[result],
        opponentLabel,
        session.moves.length,
        stats,
      )
      const outcome = await copySharePayload(blob, summary)
      if (outcome === 'copied-image') return t.share.copiedImage
      if (outcome === 'copied-text') return t.share.copiedText
      downloadBlob(blob, t.share.fileName)
      return t.share.downloaded
    })
  }, [runAction, t, opponentLabel, session.moves.length, stats])

  const download = useCallback(() => {
    runAction(async (blob) => {
      downloadBlob(blob, t.share.fileName)
      return t.share.downloaded
    })
  }, [runAction, t.share.fileName, t.share.downloaded])

  return { busy, message, share, copy, download, clear }
}
