import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { setUnauthenticatedHandler } from './api/client'
import { createQueryClient } from './app/queryClient'
import { routes } from './app/routes'
import { meKey } from './auth/useMe'

/**
 * Korzeń aplikacji: cache zapytań i router. Wygaśnięcie sesji (401) unieważnia dane konta, chyba że to właśnie
 * pytanie o konto dostało 401: ponawianie go w kółko zapętliłoby aplikację.
 */
export default function App() {
  const [queryClient] = useState(createQueryClient)
  const [router] = useState(() => createBrowserRouter(routes))
  setUnauthenticatedHandler(() => {
    if (queryClient.isFetching({ queryKey: meKey }) === 0) void queryClient.invalidateQueries({ queryKey: meKey })
  })
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
