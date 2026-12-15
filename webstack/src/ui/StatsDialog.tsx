import { useState } from 'react'
import type { LeaderboardState } from '@/app/useLeaderboard'
import type { Player } from '@/game/board'
import type { MoveRecord, Stats } from '@/game/session'
import { useI18n } from '@/i18n/context'
import type { Appearance } from '@/theme/appearance'
import { LeaderboardTable } from './LeaderboardTable'
import { MoveLogList } from './MoveLogList'
import { SheetDialog } from './SheetDialog'
import { StatsSummary } from './StatsSummary'

export type StatsDialogProps = {
  open: boolean
  name: string
  stats: Stats
  moves: MoveRecord[]
  human: Player
  appearance: Appearance
  leaderboard: LeaderboardState
  onClose: () => void
}

export function StatsDialog({
  open,
  name,
  stats,
  moves,
  human,
  appearance,
  leaderboard,
  onClose,
}: StatsDialogProps) {
  const { t } = useI18n()
  const [tab, setTab] = useState<'stats' | 'top10'>('stats')

  const openTop10 = () => {
    setTab('top10')
    leaderboard.refresh()
  }

  return (
    <SheetDialog open={open} title={t.stats.title} onClose={onClose}>
      <menu className="seg" aria-label={t.stats.title}>
        <li>
          <button
            type="button"
            className={tab === 'stats' ? 'active' : ''}
            aria-pressed={tab === 'stats'}
            onClick={() => setTab('stats')}
          >
            {t.leaderboard.tabStats}
          </button>
        </li>
        <li>
          <button
            type="button"
            className={tab === 'top10' ? 'active' : ''}
            aria-pressed={tab === 'top10'}
            onClick={openTop10}
          >
            {t.leaderboard.tabTop10}
          </button>
        </li>
      </menu>

      {tab === 'stats' ? (
        <>
          <StatsSummary stats={stats} />
          <section aria-label={t.stats.moveLog}>
            <h3 className="label">{t.stats.moveLog}</h3>
            <MoveLogList
              moves={moves}
              human={human}
              name={name}
              appearance={appearance}
            />
          </section>
        </>
      ) : (
        <LeaderboardTable leaderboard={leaderboard} />
      )}
    </SheetDialog>
  )
}
