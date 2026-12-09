import type { RouteObject } from 'react-router'
import { LoginPage } from '../auth/LoginPage'
import { RegisterPage } from '../auth/RegisterPage'
import { HomePage } from '../home/HomePage'
import { AppLayout } from './AppLayout'
import { Placeholder } from './Placeholder'

/** Trasy z rozdz. 6 specyfikacji; ekrany zastępowane przez kolejne zadania planu. */
export const routes: RouteObject[] = [
  { path: '/', element: <HomePage /> },
  { path: '/zaloguj', element: <LoginPage /> },
  { path: '/rejestracja', element: <RegisterPage /> },
  {
    element: <AppLayout />,
    children: [
      { path: '/pulpit', element: <Placeholder title="Pulpit" /> },
      { path: '/lekcje', element: <Placeholder title="Lekcje" /> },
      { path: '/lekcje/nowa', element: <Placeholder title="Nowa lekcja" /> },
      { path: '/lekcje/:id', element: <Placeholder title="Lekcja" /> },
      { path: '/kursy', element: <Placeholder title="Kursy" /> },
      { path: '/kursy/nowy', element: <Placeholder title="Nowy kurs" /> },
      { path: '/kursy/:id', element: <Placeholder title="Kurs" /> },
      { path: '/biblioteka', element: <Placeholder title="Biblioteka" /> },
      { path: '/konto', element: <Placeholder title="Konto i plan" /> },
    ],
  },
]
