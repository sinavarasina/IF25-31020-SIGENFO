import type { Stats } from '@/game/session'
import { useI18n } from '@/i18n/context'

export function StatsSummary({ stats }: { stats: Stats }) {
  const { t } = useI18n()

  return (
    <ul className="stats-grid" aria-label={t.stats.title}>
      <li className="stat-box win">
        <strong>{stats.win}</strong>
        <span>{t.stats.win}</span>
      </li>
      <li className="stat-box lose">
        <strong>{stats.lose}</strong>
        <span>{t.stats.lose}</span>
      </li>
      <li className="stat-box">
        <strong>{stats.draw}</strong>
        <span>{t.stats.draw}</span>
      </li>
    </ul>
  )
}
