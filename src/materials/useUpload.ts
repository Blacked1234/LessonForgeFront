import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import type { MaterialResponse } from '../api/types'

export const materialsListKey = ['materials'] as const

/** Wgrywa pliki po kolei; błąd każdego pliku trafia na listę „nazwa: komunikat”. */
export function useUpload(onUploaded: (m: MaterialResponse) => void) {
  const queryClient = useQueryClient()
  const [uploading, setUploading] = useState<string[]>([])
  const [errors, setErrors] = useState<string[]>([])

  async function upload(files: FileList | File[]) {
    setErrors([])
    for (const file of Array.from(files)) {
      setUploading((u) => [...u, file.name])
      try {
        const body = new FormData()
        body.append('file', file)
        const material = await apiFetch<MaterialResponse>('/api/materials', { method: 'POST', body })
        onUploaded(material)
        void queryClient.invalidateQueries({ queryKey: materialsListKey })
      } catch (e) {
        setErrors((list) => [...list, `${file.name}: ${e instanceof ApiError ? e.detail : 'nie udało się wgrać pliku.'}`])
      } finally {
        setUploading((u) => u.filter((n) => n !== file.name))
      }
    }
  }

  return { upload, uploading, errors }
}
