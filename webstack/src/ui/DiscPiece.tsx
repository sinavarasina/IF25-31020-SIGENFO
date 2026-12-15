import type { Player } from '@/game/board'
import type { DiscSkinId } from '@/theme/appearance'

export type DiscPieceProps = {
  player: Player
  skin: DiscSkinId
  variant?: 'board' | 'chip'
  win?: boolean
  last?: boolean
}

function SkinArtwork({ skin }: { skin: DiscSkinId }) {
  if (skin === 'flat') return null
  if (skin === 'ring') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r="7.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          opacity="0.45"
        />
      </svg>
    )
  }
  if (skin === 'star') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 4.5 14.3 9.2l5.2.8-3.8 3.6.9 5.2L12 16.3l-4.6 2.5.9-5.2L4.5 10l5.2-.8z"
          fill="currentColor"
          opacity="0.72"
        />
      </svg>
    )
  }
  if (skin === 'diamond') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <polygon
          points="12,4.5 19.5,12 12,19.5 4.5,12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          opacity="0.65"
        />
      </svg>
    )
  }
  if (skin === 'target') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r="8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          opacity="0.55"
        />
        <circle cx="12" cy="12" r="3" fill="currentColor" opacity="0.7" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <polygon
        points="13,3.5 6.5,13 11.5,13 11,20.5 17.5,11 12.5,11"
        fill="currentColor"
        opacity="0.75"
      />
    </svg>
  )
}

export function DiscPiece({
  player,
  skin,
  variant = 'board',
  win = false,
  last = false,
}: DiscPieceProps) {
  const base = variant === 'chip' ? 'disc-chip' : 'disc'
  const classes = [
    base,
    player === 1 ? 'p1' : 'p2',
    win ? 'win' : '',
    last && !win ? 'last' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes} aria-hidden="true">
      <SkinArtwork skin={skin} />
    </span>
  )
}
