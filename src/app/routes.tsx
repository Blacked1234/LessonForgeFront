import type { RouteObject } from 'react-router'
import { LoginPage } from '../auth/LoginPage'
import { RegisterPage } from '../auth/RegisterPage'
import { HomePage } from '../home/HomePage'
import { AccountPage } from '../account/AccountPage'
import { CoursePage } from '../courses/CoursePage'
import { CoursesPage, NewCoursePage } from '../courses/CoursesPage'
import { DashboardPage } from '../dashboard/DashboardPage'
import { LibraryPage } from '../library/LibraryPage'
import { PrivacyPage } from '../site/PrivacyPage'
import { WizardPage } from '../wizard/WizardPage'
import { LessonsPage } from '../lessons/LessonsPage'
import { LessonPage } from '../lesson/LessonPage'
import { AppLayout } from './AppLayout'

/** Trasy z rozdz. 6 specyfikacji; ekrany zastępowane przez kolejne zadania planu. */
export const routes: RouteObject[] = [
  { path: '/', element: <HomePage /> },
  { path: '/zaloguj', element: <LoginPage /> },
  { path: '/rejestracja', element: <RegisterPage /> },
  { path: '/prywatnosc', element: <PrivacyPage /> },
  {
    element: <AppLayout />,
    children: [
      { path: '/pulpit', element: <DashboardPage /> },
      { path: '/lekcje', element: <LessonsPage /> },
      { path: '/lekcje/nowa', element: <WizardPage /> },
      { path: '/lekcje/:id', element: <LessonPage /> },
      { path: '/kursy', element: <CoursesPage /> },
      { path: '/kursy/nowy', element: <NewCoursePage /> },
      { path: '/kursy/:id', element: <CoursePage /> },
      { path: '/biblioteka', element: <LibraryPage /> },
      { path: '/konto', element: <AccountPage /> },
    ],
  },
]
