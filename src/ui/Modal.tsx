import * as Dialog from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'
import styles from './Modal.module.css'
import ui from './ui.module.css'

/** Okno nad ekranem: tytuł, opcjonalny opis, treść i przyciski. Esc i kliknięcie tła zamykają. */
export function Modal({ open, onClose, title, description, alert, actions, children }: {
  open: boolean; onClose: () => void; title: string; description?: string; alert?: boolean; actions?: ReactNode; children?: ReactNode
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.nakladka} />
        <Dialog.Content className={styles.okno} role={alert ? 'alertdialog' : 'dialog'} {...(description ? {} : { 'aria-describedby': undefined })}>
          <Dialog.Title asChild><h2>{title}</h2></Dialog.Title>
          {description && <Dialog.Description className={ui.male}>{description}</Dialog.Description>}
          {children}
          {actions && <div className={styles.akcje}>{actions}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
