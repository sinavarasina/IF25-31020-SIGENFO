import type { CSSProperties } from 'react'
import type { Player } from '@/game/board'
import { DISC_COLORS, DISC_SKINS } from '@/theme/appearance'
import type { DiscColorId, DiscSkinId } from '@/theme/appearance'
import { DiscPiece } from './DiscPiece'

export type PlayerCustomBlockProps = {
  player: Player
  title: string
  color: DiscColorId
  skin: DiscSkinId
  onColor: (id: DiscColorId) => void
  onSkin: (id: DiscSkinId) => void
}

export function PlayerCustomBlock({
  player,
  title,
  color,
  skin,
  onColor,
  onSkin,
}: PlayerCustomBlockProps) {
  return (
    <div className="player-custom">
      <div className="player-head">
        <span>{title}</span>
        <DiscPiece player={player} skin={skin} variant="chip" />
      </div>
      <div className="swatch-row" role="group" aria-label={`Warna ${title}`}>
        {DISC_COLORS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={color === item.id ? 'swatch active' : 'swatch'}
            aria-label={item.label}
            aria-pressed={color === item.id}
            title={item.label}
            style={{ '--swatch-bg': item.token } as CSSProperties}
            onClick={() => onColor(item.id)}
          />
        ))}
      </div>
      <div className="skin-row" role="group" aria-label={`Skin ${title}`}>
        {DISC_SKINS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={skin === item.id ? 'skin-btn active' : 'skin-btn'}
            aria-pressed={skin === item.id}
            onClick={() => onSkin(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}
