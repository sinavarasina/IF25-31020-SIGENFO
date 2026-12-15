import type { CSSProperties } from 'react'
import type { Player } from '@/game/board'
import { useI18n } from '@/i18n/context'
import { DISC_COLORS, DISC_SKINS } from '@/theme/appearance'
import type { DiscColorId, DiscSkinId } from '@/theme/appearance'
import { DiscPiece } from './DiscPiece'

export type PlayerCustomBlockProps = {
  player: Player
  title: string
  color: DiscColorId
  blockedColor: DiscColorId
  blockedOwner: string
  skin: DiscSkinId
  onColor: (id: DiscColorId) => void
  onSkin: (id: DiscSkinId) => void
}

export function PlayerCustomBlock({
  player,
  title,
  color,
  blockedColor,
  blockedOwner,
  skin,
  onColor,
  onSkin,
}: PlayerCustomBlockProps) {
  const { t } = useI18n()

  return (
    <section className="player-custom" aria-label={title}>
      <header className="player-head">
        <h3>{title}</h3>
        <DiscPiece player={player} skin={skin} variant="chip" />
      </header>
      <menu className="swatch-row" aria-label={t.customize.colorAria(title)}>
        {DISC_COLORS.map((item) => {
          const label = t.customize.colors[item.id]
          const blocked = item.id === blockedColor
          const tip = blocked ? t.customize.colorTaken(blockedOwner) : label
          const cls =
            color === item.id
              ? 'swatch active'
              : blocked
                ? 'swatch blocked'
                : 'swatch'
          return (
            <li key={item.id}>
              <button
                type="button"
                className={cls}
                disabled={blocked}
                aria-label={tip}
                aria-pressed={color === item.id}
                title={tip}
                style={{ '--swatch-bg': item.token } as CSSProperties}
                onClick={() => onColor(item.id)}
              />
            </li>
          )
        })}
      </menu>
      <menu className="skin-row" aria-label={t.customize.skinAria(title)}>
        {DISC_SKINS.map((id) => (
          <li key={id}>
            <button
              type="button"
              className={skin === id ? 'skin-btn active' : 'skin-btn'}
              aria-pressed={skin === id}
              onClick={() => onSkin(id)}
            >
              {t.customize.skins[id]}
            </button>
          </li>
        ))}
      </menu>
    </section>
  )
}
