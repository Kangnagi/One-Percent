import { createHashRouter, Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { useAuth } from './store/authStore'
import { todayStr } from './utils/date'
import LoginPage from './pages/LoginPage'
import EntryPage from './pages/EntryPage'
import CalendarPage from './pages/CalendarPage'

// HashRouter(주소가 #/entry/2027-01-01 형태): 앱 안에서 파일로 열려도(Electron·Capacitor) 동작한다
function RequireAuth() {
  const token = useAuth((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return (
    <div className="app">
      <main className="page">
        <Outlet />
      </main>
      <TabBar />
    </div>
  )
}

function TabBar() {
  const { pathname } = useLocation()
  return (
    <nav className="tabbar">
      <NavLink to={`/entry/${todayStr()}`} className={pathname.startsWith('/entry') ? 'active' : ''}>
        <span aria-hidden>✏️</span>기록
      </NavLink>
      <NavLink to="/calendar">
        <span aria-hidden>📅</span>캘린더
      </NavLink>
    </nav>
  )
}

function TodayRedirect() {
  return <Navigate to={`/entry/${todayStr()}`} replace />
}

export const router = createHashRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      { path: '/', element: <TodayRedirect /> },
      { path: '/entry/:date', element: <EntryPage /> },
      { path: '/calendar', element: <CalendarPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
