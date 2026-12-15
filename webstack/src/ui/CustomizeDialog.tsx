import { useI18n } from '@/i18n/context'
import { PALETTES } from '@/theme/appearance'
import type { Appearance } from '@/theme/appearance'
import { PlayerCustomBlock } from './PlayerCustomBlock'
import { SheetDialog } from './SheetDialog'
import { UiPrefsBlock } from './UiPrefsBlock'

export type CustomizeDialogProps = {
  open: boolean
  appearance: Appearance
  onUpdate: (patch: Partial<Appearance>) => void
  onReset: () => void
  onClose: () => void
}

export function CustomizeDialog({
  open,
  appearance,
  onUpdate,
  onReset,
  onClose,
}: CustomizeDialogProps) {
  const { t } = useI18n()

  return (
    <SheetDialog open={open} title={t.customize.title} onClose={onClose}>
      <fieldset className="control-group">
        <legend className="label">{t.customize.palette}</legend>
        <menu className="palette-grid">
          {PALETTES.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={
                  appearance.palette === item.id
                    ? 'palette-btn active'
                    : 'palette-btn'
                }
                aria-pressed={appearance.palette === item.id}
                onClick={() => onUpdate({ palette: item.id })}
              >
                <span>{t.customize.palettes[item.id]}</span>
                <span className="palette-dots" aria-hidden="true">
                  {item.swatches.map((hex) => (
                    <span key={hex} style={{ background: hex }} />
                  ))}
                </span>
              </button>
            </li>
          ))}
        </menu>
      </fieldset>
      <PlayerCustomBlock
        player={1}
        title={t.customize.player1}
        color={appearance.p1Color}
        blockedColor={appearance.p2Color}
        blockedOwner={t.customize.player2}
        skin={appearance.p1Skin}
        onColor={(p1Color) => onUpdate({ p1Color })}
        onSkin={(p1Skin) => onUpdate({ p1Skin })}
      />
      <PlayerCustomBlock
        player={2}
        title={t.customize.player2}
        color={appearance.p2Color}
        blockedColor={appearance.p1Color}
        blockedOwner={t.customize.player1}
        skin={appearance.p2Skin}
        onColor={(p2Color) => onUpdate({ p2Color })}
        onSkin={(p2Skin) => onUpdate({ p2Skin })}
      />
      <UiPrefsBlock appearance={appearance} onUpdate={onUpdate} />
      <button type="button" onClick={onReset}>
        {t.customize.reset}
      </button>
    </SheetDialog>
  )
}
