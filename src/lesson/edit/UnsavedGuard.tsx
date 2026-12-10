import * as Dialog from '@radix-ui/react-dialog'
import { useEffect } from 'react'
import { useBlocker } from 'react-router'
import ui from '../../ui/ui.module.css'
import styles from './Edit.module.css'

/** Ochrona przed utratą zmian: pytanie przy wyjściu z ekranu i przy zamykaniu karty. */
export function UnsavedGuard({ dirty }: { dirty: boolean }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (blocker.state !== 'blocked') return null
  return (
    <Dialog.Root open onOpenChange={(o) => !o && blocker.reset()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.nakladka} />
        <Dialog.Content className={styles.okno} role="alertdialog">
          <Dialog.Title asChild><h2>Masz niezapisane zmiany</h2></Dialog.Title>
          <Dialog.Description className={ui.male}>Jeśli wyjdziesz teraz, otwarte edycje etapów przepadną.</Dialog.Description>
          <div className={styles.akcje}>
            <button type="button" className={ui.link} onClick={() => blocker.proceed()}>Wyjdź bez zapisu</button>
            <button type="button" className={ui.przycisk} onClick={() => blocker.reset()}>Zostań</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
