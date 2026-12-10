import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import type { MaterialResponse, SelectionSummary } from '../api/types'
import { plural } from '../common/plural'
import { Thumbnails } from '../materials/Thumbnails'
import { materialsListKey, useUpload } from '../materials/useUpload'
import ui from '../ui/ui.module.css'
import { clickPage } from './pageRange'
import styles from './Wizard.module.css'
import { materialsKey, type MaterialPick } from './wizardState'

/** Krok 2: pliki (nowe albo z ostatnich 30 dni), zakres stron i licznik limitu planu. */
export function StepMaterials({ picks, onChange, onBack, onNext, onSkip }: {
  picks: MaterialPick[]; onChange: (picks: MaterialPick[]) => void; onBack: () => void; onNext: () => void; onSkip: () => void
}) {
  const [over, setOver] = useState(false)
  const files = useQuery({ queryKey: materialsListKey, queryFn: () => apiFetch<MaterialResponse[]>('/api/materials') })
  // Kilka plików wgrywa się po kolei: każdy dokłada się do aktualnej listy, nie do tej z chwili wybrania plików.
  const latest = useRef(picks)
  useEffect(() => { latest.current = picks }, [picks])
  const { upload, uploading, errors } = useUpload((m) => {
    latest.current = [...latest.current, { materialId: m.id }]
    onChange(latest.current)
  })
  const check = useQuery({
    queryKey: ['selection-check', materialsKey(picks)],
    queryFn: () => apiFetch<SelectionSummary>('/api/materials/selection-check', { method: 'POST', json: { items: picks } }),
    enabled: picks.length > 0,
    retry: false,
  })
  const all = files.data ?? []
  const byId = new Map(all.map((f) => [f.id, f]))
  const available = all.filter((f) => !picks.some((p) => p.materialId === f.id))
  const update = (id: string, change: Partial<MaterialPick>) =>
    onChange(picks.map((p) => (p.materialId === id ? { materialId: id, pageFrom: change.pageFrom, pageTo: change.pageTo } : p)))
  const blocked = picks.length > 0 && (check.isFetching || check.isError || uploading.length > 0)

  return (
    <>
      <h1>Z czego przygotować lekcję?</h1>
      <p className={styles.wstep}>Zdjęcia stron, kserówki, PDF-y albo notatki. Z długiego PDF-u zaznacz tylko strony na te zajęcia.</p>
      <label className={`${styles.upuszczanie} ${over ? styles.nad : ''}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void upload(e.dataTransfer.files) }}>
        Przeciągnij pliki tutaj albo <b>wybierz z komputera</b> · PDF, JPG, PNG, WebP
        <input type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = '' }} />
      </label>
      {uploading.length > 0 && <p className={ui.male} role="status">Wgrywam: {uploading.join(', ')}…</p>}
      {errors.length > 0 && <ul className={styles.bledy}>{errors.map((e) => <li key={e}>{e}</li>)}</ul>}

      {picks.length > 0 && check.data && (
        <div className={styles.licznik}>
          <span>Pliki: <b>{check.data.files} z {check.data.filesLimit}</b></span>
          <span>Strony: <b>{check.data.pages} z {check.data.pagesLimit}</b></span>
          <span className={styles.ok}>Mieści się w planie</span>
        </div>
      )}
      {check.error instanceof ApiError && <p role="alert" className={ui.komunikat}>{check.error.detail}</p>}

      {picks.map((p) => {
        const f = byId.get(p.materialId)
        if (!f) return null
        const isPdf = f.mimeType === 'application/pdf'
        return (
          <div key={p.materialId} className={styles.plik}>
            <div className={styles.plikGora}>
              <span className={styles.n}>{f.originalName}</span>
              <span className={ui.male}>
                {isPdf ? plural(f.pageCount, 'strona', 'strony', 'stron') : 'zdjęcie'}
                {p.pageFrom ? ` · wybrane ${p.pageFrom}–${p.pageTo}` : isPdf ? ' · wszystkie strony' : ''} ·{' '}
                <button type="button" className={ui.link} onClick={() => onChange(picks.filter((x) => x !== p))}>usuń</button>
              </span>
            </div>
            {isPdf ? (
              <>
                <Thumbnails materialId={f.id} pageCount={f.pageCount} range={{ from: p.pageFrom, to: p.pageTo }}
                  onPick={(page) => { const r = clickPage({ from: p.pageFrom, to: p.pageTo }, page); update(f.id, { pageFrom: r.from, pageTo: r.to }) }} />
                <div className={styles.zakres}>
                  <label>Strony od <input type="number" min={1} max={f.pageCount} value={p.pageFrom ?? ''}
                    onChange={(e) => { const v = Number(e.target.value) || undefined; update(f.id, { pageFrom: v, pageTo: v && p.pageTo && p.pageTo >= v ? p.pageTo : v }) }} /></label>
                  <label>do <input type="number" min={1} max={f.pageCount} value={p.pageTo ?? ''}
                    onChange={(e) => { const v = Number(e.target.value) || undefined; update(f.id, { pageFrom: p.pageFrom ?? v, pageTo: v }) }} /></label>
                  <span className={ui.male}>albo kliknij miniatury</span>
                </div>
              </>
            ) : (
              <img src={`/api/materials/${f.id}/pages/1/thumbnail`} alt={`Miniatura: ${f.originalName}`} width={66} />
            )}
          </div>
        )
      })}

      {available.length > 0 && (
        <section className={styles.ostatnie}>
          <h2>Twoje pliki z ostatnich 30 dni</h2>
          <ul>
            {available.map((f) => (
              <li key={f.id}>
                <span>{f.originalName} <span className={ui.male}>· {f.mimeType === 'application/pdf' ? plural(f.pageCount, 'strona', 'strony', 'stron') : 'zdjęcie'}</span></span>
                <button type="button" className={ui.link} aria-label={`Dodaj ${f.originalName}`} onClick={() => onChange([...picks, { materialId: f.id }])}>Dodaj</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={styles.dalej}>
        <button type="button" className={ui.link} onClick={onBack}>Wstecz</button>
        <span>
          <button type="button" className={ui.link} onClick={onSkip}>Pomiń: bez materiałów</button>
          <button type="button" className={ui.przycisk} disabled={blocked} onClick={onNext}>Dalej: zajęcia</button>
        </span>
      </div>
    </>
  )
}
