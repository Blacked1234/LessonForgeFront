import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useState } from 'react'
import { apiDownload } from '../api/client'
import { ApiError } from '../api/errors'
import ui from '../ui/ui.module.css'
import styles from './Lesson.module.css'

const variants = [
  { value: 'teacher', label: 'Skrypt lektora', note: 'PDF z celami, etapami i notatkami' },
  { value: 'student', label: 'Karta ucznia', note: 'w języku nauczanym, bez odpowiedzi' },
  { value: 'key', label: 'Klucz odpowiedzi', note: 'osobno, tylko dla Ciebie' },
] as const

/** Druk: trzy PDF-y z backendu, pobierane jako pliki. */
export function PrintMenu({ lessonId }: { lessonId: string }) {
  const [error, setError] = useState<string>()
  async function download(variant: string) {
    setError(undefined)
    try {
      const { blob, fileName } = await apiDownload(`/api/lessons/${lessonId}/export?variant=${variant}`)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : 'Nie udało się pobrać pliku.')
    }
  }
  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className={ui.przycisk}>Drukuj ▾</DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content className={styles.menu} align="end" sideOffset={6}>
            {variants.map((v) => (
              <DropdownMenu.Item key={v.value} className={styles.pozycja} onSelect={() => void download(v.value)}>
                <b>{v.label}</b><small>{v.note}</small>
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {error && <span role="alert" className={ui.bladPola}>{error}</span>}
    </>
  )
}
