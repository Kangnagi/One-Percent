import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../store/authStore'
import { useEntries } from '../store/entryStore'
import { addMonths, isValidMonthStr, monthCells, todayStr, WEEKDAYS } from '../utils/date'
import { moodEmoji } from '../utils/mood'

export default function CalendarPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const today = todayStr()
  const m = params.get('m')
  const ym = isValidMonthStr(m) ? m : today.slice(0, 7)

  const rows = useEntries((s) => s.months[ym])
  const loadMonth = useEntries((s) => s.loadMonth)
  const resetEntries = useEntries((s) => s.reset)
  const { user, logout } = useAuth()
  const [error, setError] = useState('')

  // 들어올 때마다 새로 불러와서 다른 기기에서 쓴 기록도 바로 보이게 한다
  useEffect(() => {
    setError('')
    const load = () => loadMonth(ym).catch((e) => setError(e.message))
    load()
    const onVisible = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [ym, loadMonth])

  const byDate = useMemo(() => Object.fromEntries((rows ?? []).map((r) => [r.date, r])), [rows])
  const cells = monthCells(ym)
  const [y, mo] = ym.split('-').map(Number)

  function doLogout() {
    if (!window.confirm('로그아웃할까요?')) return
    logout()
    resetEntries()
  }

  return (
    <div className="calendar">
      <header className="date-nav">
        <button className="icon-btn" onClick={() => setParams({ m: addMonths(ym, -1) })} aria-label="이전 달">‹</button>
        <div className="date-title">
          <strong>{y}년 {mo}월</strong>
          <small>{rows ? `${rows.length}일 기록` : '불러오는 중…'}</small>
        </div>
        <button className="icon-btn" onClick={() => setParams({ m: addMonths(ym, 1) })} aria-label="다음 달">›</button>
      </header>
      {ym !== today.slice(0, 7) && (
        <button className="link center" onClick={() => setParams({})}>이번 달로</button>
      )}
      {error && <p className="error center">{error}</p>}

      <div className="card">
        <div className="grid weekdays">
          {WEEKDAYS.map((w, i) => (
            <span key={w} className={i === 0 ? 'sun' : i === 6 ? 'sat' : ''}>{w}</span>
          ))}
        </div>
        <div className="grid days">
          {cells.map((d, i) => {
            if (!d) return <span key={`b${i}`} />
            const s = byDate[d]
            const weekday = i % 7
            const cls = [
              'day',
              s && 'has',
              d === today && 'today',
              d > today && 'future',
              weekday === 0 && 'sun',
              weekday === 6 && 'sat',
            ].filter(Boolean).join(' ')
            return (
              <button key={d} className={cls} onClick={() => navigate(`/entry/${d}`)} aria-label={`${d}${s ? ' 기록 있음' : ''}`}>
                <span className="num">{Number(d.slice(8))}</span>
                <span className="mark">{s ? moodEmoji(s.mood) || '●' : ''}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="account">
        <span className="muted small">{user?.email} · v{__APP_VERSION__}</span>
        <button className="link" onClick={doLogout}>로그아웃</button>
      </div>
    </div>
  )
}
