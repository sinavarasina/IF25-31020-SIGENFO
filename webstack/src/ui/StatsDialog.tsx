import type { Player } from '@/game/board'
import type { MoveRecord, Stats } from '@/game/session'
import { useI18n } from '@/i18n/context'
import type { Appearance } from '@/theme/appearance'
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
  onClose: () => void
}

export function StatsDialog({
  open,
  name,
  stats,
  moves,
  human,
  appearance,
  onClose,
}: StatsDialogProps) {
  const { t } = useI18n()

  return (
    <SheetDialog open={open} title={t.stats.title} onClose={onClose}>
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
    </SheetDialog>
  )
}
