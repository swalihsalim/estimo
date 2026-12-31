import { X } from 'lucide-react'
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
}

/** A modal that slides up on phones and is centred on larger screens. */
export function Sheet({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    // React's autoFocus runs before the dialog is shown, so focus has to be set here.
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={titleId}
      onCancel={(e) => {
        if (e.target !== ref.current) return // e.g. a file picker being cancelled
        e.preventDefault()
        onClose()
      }}
      onClose={() => {
        if (ref.current && !ref.current.open) onClose()
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <header className="flex items-center justify-between pt-2 pr-2 pl-5">
        <h2 id={titleId} className="text-xl font-bold">
          {title}
        </h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
          <X />
        </button>
      </header>
      {children}
    </dialog>
  )
}

interface ConfirmProps {
  title: string
  message: string
  action: string
  danger?: boolean
  onConfirm: () => void
  onClose: () => void
}

export function Confirm({ title, message, action, danger, onConfirm, onClose }: ConfirmProps) {
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="grid gap-5 p-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <p className="text-muted">{message}</p>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="btn btn-quiet" data-autofocus onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'bg-danger text-surface' : 'btn-primary'}`}
            onClick={() => {
              onConfirm()
              onClose()
            }}
          >
            {action}
          </button>
        </div>
      </div>
    </Sheet>
  )
}
