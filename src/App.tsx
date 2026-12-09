import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { setUnauthenticatedHandler } from './api/client'
import { createQueryClient } from './app/queryClient'
import { routes } from './app/routes'
import { meKey } from './auth/useMe'

/** Korzeń aplikacji: cache zapytań i router. Wygaśnięcie sesji (401) unieważnia dane konta. */
export default function App() {
  const [queryClient] = useState(createQueryClient)
  const [router] = useState(() => createBrowserRouter(routes))
  setUnauthenticatedHandler(() => void queryClient.invalidateQueries({ queryKey: meKey }))
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
