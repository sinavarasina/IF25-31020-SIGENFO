import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '@/i18n/context'
import { CloseIcon } from './Icons'

export type SheetDialogProps = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

function isOutside(event: PointerEvent, dialog: HTMLDialogElement): boolean {
  const rect = dialog.getBoundingClientRect()
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
}

export function SheetDialog({
  open,
  title,
  onClose,
  children,
}: SheetDialogProps) {
  const { t } = useI18n()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return
    let pressedOutside = false
    const onDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event, dialog)
    }
    const onUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event, dialog)) dialog.close()
    }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <header className="sheet-head">
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          className="icon-btn"
          aria-label={t.app.close}
          title={t.app.close}
          onClick={onClose}
        >
          <CloseIcon />
        </button>
      </header>
      <section className="sheet-body">{children}</section>
    </dialog>
  )
}
