import { Navigate, Outlet, useLocation } from 'react-router'
import { ApiError } from '../api/errors'
import { useMe } from '../auth/useMe'
import { SearchBox } from '../search/SearchBox'
import { TopBar } from './TopBar'

/** Część dla zalogowanych: bez sesji przekierowanie do logowania z adresem powrotu. */
export function AppLayout() {
  const me = useMe()
  const location = useLocation()
  if (me.isPending) return null
  if (me.error instanceof ApiError && me.error.status === 401) {
    return <Navigate to={`/zaloguj?dalej=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  return (
    <>
      <TopBar search={<SearchBox />} />
      <Outlet />
    </>
  )
}
