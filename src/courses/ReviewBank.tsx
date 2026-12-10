import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import type { ReviewItemResponse, ReviewItemsResponse } from '../api/types'
import { plural } from '../common/plural'
import { Modal } from '../ui/Modal'
import ui from '../ui/ui.module.css'
import styles from './Courses.module.css'
import { coursesKey, reviewItemsKey } from './useCourses'

/** Bank powtórek kursu: podsumowanie i okno z pełną listą, dodawaniem i usuwaniem. */
export function ReviewBank({ courseId }: { courseId: string }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [kind, setKind] = useState<ReviewItemResponse['kind']>('VOCAB')
  const bank = useQuery({
    queryKey: [...reviewItemsKey(courseId), 'all'],
    queryFn: () => apiFetch<ReviewItemsResponse>(`/api/courses/${courseId}/review-items`),
  }).data
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: reviewItemsKey(courseId) })
    void queryClient.invalidateQueries({ queryKey: coursesKey })
  }
  const add = useMutation({
    mutationFn: () => apiFetch(`/api/courses/${courseId}/review-items`, { method: 'POST', json: { kind, text: text.trim() } }),
    onSuccess: () => { setText(''); refresh() },
  })
  const remove = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/courses/${courseId}/review-items/${id}`, { method: 'DELETE' }),
    onSuccess: refresh,
  })
  if (!bank) return null
  const error = add.error ?? remove.error
  const mastered = bank.items.filter((i) => i.mastered).length

  return (
    <>
      <p className={styles.bank}>
        Bank powtórek: {plural(bank.items.length, 'element', 'elementy', 'elementów')}, {plural(mastered, 'opanowany', 'opanowane', 'opanowanych')}.{' '}
        <button type="button" className={ui.link} onClick={() => setOpen(true)}>Zobacz wszystkie</button>
      </p>
      <Modal open={open} onClose={() => setOpen(false)} title="Bank powtórek" description="Słowa i struktury, które wracają na kolejnych lekcjach: po 1, 2, 4 i 8 lekcjach.">
        <form className={styles.dodaj} onSubmit={(e) => { e.preventDefault(); if (text.trim()) add.mutate() }}>
          <div className={ui.pole}><label htmlFor="bank-tekst">Słowo albo struktura</label>
            <input id="bank-tekst" maxLength={200} value={text} onChange={(e) => { setText(e.target.value); add.reset() }} /></div>
          <div className={ui.pole}><label htmlFor="bank-rodzaj">Rodzaj</label>
            <select id="bank-rodzaj" value={kind} onChange={(e) => setKind(e.target.value as ReviewItemResponse['kind'])}>
              <option value="VOCAB">słowo</option><option value="STRUCTURE">struktura</option>
            </select></div>
          <button type="submit" className={ui.cichy} disabled={add.isPending}>Dodaj</button>
        </form>
        {error && <p role="alert" className={ui.bladPola}>{error instanceof ApiError ? error.detail : 'Nie udało się zapisać.'}</p>}
        {bank.items.length === 0 && <p className={ui.male}>Bank jest pusty. Wypełni się po pierwszej lekcji.</p>}
        <ul className={styles.lista}>
          {bank.items.map((i) => (
            <li key={i.id}>
              <span>{i.text} <span className={styles.skad}>{i.mastered ? 'opanowane' : `wraca na lekcji ${Math.max(i.dueLessonNo, bank.nextLessonNo)}`}</span></span>
              <button type="button" className={ui.link} aria-label={`Usuń ${i.text}`} disabled={remove.isPending} onClick={() => remove.mutate(i.id)}>usuń</button>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  )
}
