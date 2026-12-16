import type { LeaderboardState } from '@/app/useLeaderboard'
import { useI18n } from '@/i18n/context'

export function LeaderboardTable({
  leaderboard,
}: {
  leaderboard: LeaderboardState
}) {
  const { t } = useI18n()
  const { entries, online, loading, me, nameTaken } = leaderboard

  return (
    <section className="lb-wrap" aria-label={t.leaderboard.title}>
      {me && (
        <p className="lb-me">
          <span>
            {me.displayName}
            {nameTaken ? ` — ${t.leaderboard.nameTaken}` : ''}
          </span>
          <strong>
            {me.score} {t.leaderboard.pts}
          </strong>
        </p>
      )}

      {loading ? (
        <p className="empty">{t.app.loading}</p>
      ) : entries.length === 0 ? (
        <p className="empty">{t.leaderboard.empty}</p>
      ) : (
        <table className="lb-table">
          <thead>
            <tr>
              <th scope="col">{t.leaderboard.rankCol}</th>
              <th scope="col">{t.leaderboard.playerCol}</th>
              <th scope="col">{t.leaderboard.scoreCol}</th>
              <th scope="col">{t.leaderboard.qnetCol}</th>
              <th scope="col">{t.leaderboard.qlearnCol}</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((row) => {
              // Identity is matched by player_id; the name is only used as a
              // fallback for older snapshots without player_id.
              const isMe =
                me !== null &&
                (me.playerId && row.player_id
                  ? row.player_id === me.playerId
                  : row.display_name === me.displayName)
              return (
                <tr key={row.rank} className={isMe ? 'me' : undefined}>
                  <td className="num">#{row.rank}</td>
                  <td className="player">{row.display_name}</td>
                  <td className="num score">{row.score}</td>
                  <td className="num">{row.wins_qnet}</td>
                  <td className="num">{row.wins_linear}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      <p className="note">
        {online ? t.leaderboard.rankedHint : t.leaderboard.offlineHint}
      </p>
    </section>
  )
}
