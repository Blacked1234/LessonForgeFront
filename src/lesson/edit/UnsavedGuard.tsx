import { useEffect } from 'react'
import { useBlocker } from 'react-router'
import { Modal } from '../../ui/Modal'
import ui from '../../ui/ui.module.css'

/** Ochrona przed utratą zmian: pytanie przy wyjściu z ekranu i przy zamykaniu karty. */
export function UnsavedGuard({ dirty }: { dirty: boolean }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  return (
    <Modal alert open={blocker.state === 'blocked'} onClose={() => blocker.reset?.()} title="Masz niezapisane zmiany"
      description="Jeśli wyjdziesz teraz, otwarte edycje etapów przepadną."
      actions={
        <>
          <button type="button" className={ui.link} onClick={() => blocker.proceed?.()}>Wyjdź bez zapisu</button>
          <button type="button" className={ui.przycisk} onClick={() => blocker.reset?.()}>Zostań</button>
        </>
      } />
  )
}
