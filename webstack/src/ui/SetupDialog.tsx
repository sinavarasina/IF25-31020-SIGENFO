import { useId } from 'react'
import type { OpponentKind } from '@/agent/opponent'
import type { FirstMove } from '@/game/first-move'
import type { Stats } from '@/game/session'
import { useI18n } from '@/i18n/context'
import type {
  LoadedModelMap,
  ModelCatalogEntry,
  TrainedModelId,
} from '@/model/catalog'
import { FirstMovePicker } from './FirstMovePicker'
import { LanguagePicker } from './LanguagePicker'
import { OpponentNote } from './OpponentNote'
import { OpponentPicker } from './OpponentPicker'
import { SheetDialog } from './SheetDialog'

export type SetupDialogProps = {
  open: boolean
  onClose: () => void
  name: string
  onNameChange: (name: string) => void
  firstMove: FirstMove
  onFirstMoveChange: (mode: FirstMove) => void
  activeOpponent: OpponentKind
  preferredOpponent: OpponentKind
  trained: boolean
  selectedModel: TrainedModelId | null
  availableModels: readonly ModelCatalogEntry[]
  models: LoadedModelMap
  episode: number | null
  modelHasError: boolean
  stats: Stats
  onOpponentChange: (kind: OpponentKind) => void
  onModelChange: (id: TrainedModelId) => void
}

export function SetupDialog(props: SetupDialogProps) {
  const { t } = useI18n()
  const nameId = useId()

  return (
    <SheetDialog
      open={props.open}
      title={t.setup.title}
      onClose={props.onClose}
    >
      <section className="dialog-group">
        <OpponentPicker
          value={props.activeOpponent}
          trained={props.trained}
          selectedModel={props.selectedModel}
          availableModels={props.availableModels}
          models={props.models}
          onChange={props.onOpponentChange}
          onModelChange={props.onModelChange}
        />
        <OpponentNote
          value={props.preferredOpponent}
          trained={props.trained}
          scheme={props.selectedModel}
          episode={props.episode}
          hasError={props.modelHasError}
          stats={props.stats}
        />
      </section>

      <FirstMovePicker
        value={props.firstMove}
        onChange={props.onFirstMoveChange}
      />

      <LanguagePicker />

      <p className="field-group">
        <label htmlFor={nameId} className="label field-label">
          {t.setup.playerName}
        </label>
        <input
          id={nameId}
          type="text"
          value={props.name}
          maxLength={24}
          placeholder={t.setup.playerNamePlaceholder}
          onChange={(event) => props.onNameChange(event.target.value)}
        />
      </p>
    </SheetDialog>
  )
}
