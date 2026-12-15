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
  return (
    <SheetDialog open={open} title="Tema & Tampilan" onClose={onClose}>
      <div>
        <p className="label">Palet Warna</p>
        <div className="palette-grid" role="group" aria-label="Palet warna">
          {PALETTES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={
                appearance.palette === item.id
                  ? 'palette-btn active'
                  : 'palette-btn'
              }
              aria-pressed={appearance.palette === item.id}
              onClick={() => onUpdate({ palette: item.id })}
            >
              <span>{item.label}</span>
              <span className="palette-dots" aria-hidden="true">
                {item.swatches.map((hex) => (
                  <span key={hex} style={{ background: hex }} />
                ))}
              </span>
            </button>
          ))}
        </div>
      </div>
      <PlayerCustomBlock
        player={1}
        title="Pemain 1"
        color={appearance.p1Color}
        skin={appearance.p1Skin}
        onColor={(p1Color) => onUpdate({ p1Color })}
        onSkin={(p1Skin) => onUpdate({ p1Skin })}
      />
      <PlayerCustomBlock
        player={2}
        title="Pemain 2"
        color={appearance.p2Color}
        skin={appearance.p2Skin}
        onColor={(p2Color) => onUpdate({ p2Color })}
        onSkin={(p2Skin) => onUpdate({ p2Skin })}
      />
      <UiPrefsBlock appearance={appearance} onUpdate={onUpdate} />
      <button type="button" onClick={onReset}>
        Reset Default Gruvbox
      </button>
    </SheetDialog>
  )
}
