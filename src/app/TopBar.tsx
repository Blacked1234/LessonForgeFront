import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { apiFetch } from '../api/client'
import { useMe } from '../auth/useMe'
import { useUsage } from '../quota/useUsage'
import { Logo } from '../ui/Logo'
import styles from './TopBar.module.css'

/** Górny pasek (wariant B): menu, miejsce na wyszukiwarkę, licznik limitu i menu konta. */
export function TopBar({ search }: { search?: ReactNode }) {
  const me = useMe().data
  const usage = useUsage().data
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  async function logout() {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined)
    queryClient.clear()
    navigate('/', { replace: true })
  }

  return (
    <header className={styles.pasek}>
      <Link to="/pulpit" className={styles.logo} aria-label="LessonForge, pulpit"><Logo /></Link>
      <nav className={styles.menu} aria-label="Główne menu">
        <NavLink to="/pulpit">Pulpit</NavLink>
        <NavLink to="/lekcje">Lekcje</NavLink>
        <NavLink to="/kursy">Kursy</NavLink>
        <NavLink to="/biblioteka">Biblioteka <small>wkrótce</small></NavLink>
      </nav>
      <div className={styles.prawo}>
        {search && <div className={styles.wyszukiwarka}>{search}</div>}
        {usage && (
          <span className={styles.limit}><b>{usage.lessons.used} z {usage.lessons.limit}</b> lekcji w 7 dni</span>
        )}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger className={styles.konto}>{me?.name ?? 'Konto'} ▾</DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className={styles.lista} align="end" sideOffset={6}>
              <DropdownMenu.Item asChild className={styles.pozycja}><Link to="/konto">Konto i plan</Link></DropdownMenu.Item>
              <DropdownMenu.Item className={styles.pozycja} onSelect={logout}>Wyloguj</DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  )
}
