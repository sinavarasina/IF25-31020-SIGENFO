import { useId } from 'react'
import type { OpponentKind } from '@/agent/opponent'
import type { FirstMove } from '@/game/first-move'
import type { Stats } from '@/game/session'
import type {
  LoadedModelMap,
  ModelCatalogEntry,
  TrainedModelId,
} from '@/model/catalog'
import { FirstMovePicker } from './FirstMovePicker'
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
  modelError: string
  stats: Stats
  onOpponentChange: (kind: OpponentKind) => void
  onModelChange: (id: TrainedModelId) => void
}

export function SetupDialog(props: SetupDialogProps) {
  const nameId = useId()

  return (
    <SheetDialog
      open={props.open}
      title="Pengaturan Permainan"
      onClose={props.onClose}
    >
      <div>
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
          error={props.modelError}
          stats={props.stats}
        />
      </div>

      <FirstMovePicker
        value={props.firstMove}
        onChange={props.onFirstMoveChange}
      />

      <div>
        <label htmlFor={nameId} className="label field-label">
          Nama Pemain
        </label>
        <input
          id={nameId}
          type="text"
          value={props.name}
          maxLength={24}
          placeholder="Opsional"
          onChange={(event) => props.onNameChange(event.target.value)}
        />
      </div>
    </SheetDialog>
  )
}
