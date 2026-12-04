import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router'
import ActivityRow from '../components/ActivityRow'
import MoodPicker from '../components/MoodPicker'
import { useAuth } from '../store/authStore'
import { useEntries } from '../store/entryStore'
import { addDays, formatDateLabel, isValidDateStr, todayStr } from '../utils/date'

const COMMON_UNITS = ['시간', '분', '개', '쪽', '회', '세트', 'km', '문제']

// ---------- 폼 ↔ 서버 데이터 변환 ----------
let keySeq = 0
const newRow = (p = {}) => ({ key: ++keySeq, category: '', amount: '', unit: '', memo: '', ...p })
const emptyForm = () => ({ diary: '', mood: null, tomorrow_task: '', activities: [] })
const fromEntry = (e) => ({
  diary: e.diary,
  mood: e.mood,
  tomorrow_task: e.tomorrow_task,
  activities: e.activities.map((a) => newRow({ category: a.category, amount: String(a.amount), unit: a.unit, memo: a.memo })),
})

/** 폼 → 서버로 보낼 본문. 완전히 빈 줄은 버린다. 문제가 있으면 { error } */
function toPayload(form) {
  const activities = []
  for (const r of form.activities) {
    const category = r.category.trim()
    const amountStr = r.amount.trim().replace(',', '.')
    const unit = r.unit.trim()
    const memo = r.memo.trim()
    if (!category && !amountStr && !unit && !memo) continue
    if (!category) return { error: '카테고리가 비어 있는 항목이 있어요.' }
    const amount = amountStr === '' ? 0 : Number(amountStr)
    if (!Number.isFinite(amount) || amount < 0) return { error: `'${category}'의 수치를 숫자로 적어 주세요.` }
    activities.push({ category, amount, unit, memo })
  }
  return { payload: { diary: form.diary, mood: form.mood, tomorrow_task: form.tomorrow_task.trim(), activities } }
}

// ---------- 임시 저장 ----------
// 저장 버튼을 누르기 전에 앱이 꺼져도 작성 중인 내용이 남도록 기기에 임시로 보관한다.
const draftKey = (uid, date) => `onepercent-draft:${uid}:${date}`
function readDraft(uid, date) {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(uid, date)))
    return d ? { ...d, activities: d.activities.map((a) => newRow(a)) } : null
  } catch {
    return null
  }
}
const writeDraft = (uid, date, form) => {
  const activities = form.activities.map(({ category, amount, unit, memo }) => ({ category, amount, unit, memo }))
  localStorage.setItem(draftKey(uid, date), JSON.stringify({ ...form, activities }))
}
const clearDraft = (uid, date) => localStorage.removeItem(draftKey(uid, date))

export default function EntryPage() {
  const { date } = useParams()
  const navigate = useNavigate()
  const userId = useAuth((s) => s.user?.id ?? 'me')
  const { getEntry, saveEntry, deleteEntry, categories, loadCategories } = useEntries()

  const [form, setForm] = useState(emptyForm)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [loadError, setLoadError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)
  const [exists, setExists] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [restored, setRestored] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null) // { type: 'ok' | 'error' | 'info', text }
  const [focus, setFocus] = useState(null) // { key, field } 새로 추가한 줄에 커서 두기
  const serverFormRef = useRef(emptyForm())
  const loadedDateRef = useRef(null)

  const today = todayStr()
  const valid = isValidDateStr(date)

  // 잘못된 날짜 주소면 오늘로
  useEffect(() => {
    if (!valid) navigate(`/entry/${today}`, { replace: true })
  }, [valid, today, navigate])

  useEffect(() => {
    loadCategories().catch(() => {})
  }, [loadCategories])

  // 날짜가 바뀌면 서버에서 그날 기록을 불러온다 (임시 저장본이 있으면 그걸 우선)
  useEffect(() => {
    if (!valid) return
    let cancelled = false
    setStatus((s) => (s === 'ready' && loadedDateRef.current === date ? s : 'loading'))
    setMessage(null)
    getEntry(date)
      .then((entry) => {
        if (cancelled) return
        const base = entry ? fromEntry(entry) : emptyForm()
        serverFormRef.current = base
        loadedDateRef.current = date
        setExists(!!entry)
        const draft = readDraft(userId, date)
        setForm(draft ?? base)
        setDirty(!!draft)
        setRestored(!!draft)
        setStatus('ready')
      })
      .catch((e) => {
        if (cancelled) return
        setLoadError(e.message)
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [date, valid, userId, getEntry, reloadTick])

  // 작성 중인 내용 임시 저장
  useEffect(() => {
    if (dirty && loadedDateRef.current) writeDraft(userId, loadedDateRef.current, form)
  }, [form, dirty, userId])

  // 다른 기기에서 고쳤을 수 있으니, 앱으로 돌아왔을 때 저장 안 한 내용이 없으면 다시 불러온다
  useEffect(() => {
    if (dirty) return
    const onVisible = () => document.visibilityState === 'visible' && setReloadTick((t) => t + 1)
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [dirty])

  // 저장 안 하고 다른 날짜·화면으로 가려 하면 확인
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('저장하지 않은 내용이 있어요. 저장하지 않고 이동할까요?')) {
      clearDraft(userId, loadedDateRef.current)
      setDirty(false)
      blocker.proceed()
    } else {
      blocker.reset()
    }
  }, [blocker, userId])

  function update(patch) {
    setForm((f) => (typeof patch === 'function' ? patch(f) : { ...f, ...patch }))
    setDirty(true)
    setMessage(null)
  }

  const updateRow = (key, patch) =>
    update((f) => ({ ...f, activities: f.activities.map((r) => (r.key === key ? { ...r, ...patch } : r)) }))
  const removeRow = (key) => update((f) => ({ ...f, activities: f.activities.filter((r) => r.key !== key) }))
  function addRow(p = {}, field = 'category') {
    const row = newRow(p)
    update((f) => ({ ...f, activities: [...f.activities, row] }))
    setFocus({ key: row.key, field })
  }

  async function save() {
    if (saving || status !== 'ready') return
    const { payload, error } = toPayload(form)
    if (error) {
      setMessage({ type: 'error', text: error })
      return
    }
    setSaving(true)
    try {
      await saveEntry(date, payload)
      clearDraft(userId, date)
      serverFormRef.current = form
      setExists(true)
      setDirty(false)
      setRestored(false)
      setMessage({ type: 'ok', text: '저장했어요 ✓' })
    } catch (e) {
      setMessage({ type: 'error', text: e.message })
    } finally {
      setSaving(false)
    }
  }

  // PC에서 Ctrl+S로 저장
  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function discardDraft() {
    clearDraft(userId, date)
    setForm(serverFormRef.current)
    setDirty(false)
    setRestored(false)
  }

  async function remove() {
    if (!window.confirm(`${formatDateLabel(date)} 기록을 지울까요? 되돌릴 수 없어요.`)) return
    try {
      await deleteEntry(date)
      clearDraft(userId, date)
      serverFormRef.current = emptyForm()
      setForm(emptyForm())
      setExists(false)
      setDirty(false)
      setMessage({ type: 'info', text: '기록을 지웠어요.' })
    } catch (e) {
      setMessage({ type: 'error', text: e.message })
    }
  }

  // 빠른 선택: 최근 쓴 카테고리 중 아직 이 날 목록에 없는 것
  const quickPicks = useMemo(() => {
    const used = new Set(form.activities.map((r) => `${r.category.trim()}|${r.unit.trim()}`))
    return categories.filter((c) => !used.has(`${c.category}|${c.unit}`)).slice(0, 8)
  }, [categories, form.activities])
  const categoryNames = useMemo(() => [...new Set(categories.map((c) => c.category))], [categories])
  const unitNames = useMemo(() => [...new Set([...categories.map((c) => c.unit).filter(Boolean), ...COMMON_UNITS])], [categories])

  if (!valid) return null

  const isToday = date === today
  const saveLabel = saving ? '저장 중…' : dirty || !exists ? '저장' : '저장됨 ✓'

  return (
    <div className="entry">
      <header className="date-nav">
        <button className="icon-btn" onClick={() => navigate(`/entry/${addDays(date, -1)}`, { replace: true })} aria-label="전날">‹</button>
        <Link to={`/calendar?m=${date.slice(0, 7)}`} className="date-title">
          <strong>{formatDateLabel(date)}</strong>
          <small>{isToday ? '오늘' : date.slice(0, 4) + '년'}</small>
        </Link>
        <button className="icon-btn" onClick={() => navigate(`/entry/${addDays(date, 1)}`, { replace: true })} aria-label="다음날">›</button>
      </header>
      {!isToday && (
        <button className="link center" onClick={() => navigate(`/entry/${today}`, { replace: true })}>오늘로 가기</button>
      )}

      {status === 'loading' && <p className="muted center pad">불러오는 중…</p>}
      {status === 'error' && (
        <div className="center pad">
          <p className="error">{loadError}</p>
          <button className="btn" onClick={() => setReloadTick((t) => t + 1)}>다시 시도</button>
        </div>
      )}

      {status === 'ready' && (
        <>
          {restored && (
            <div className="notice">
              저장하지 않고 남겨 둔 내용을 불러왔어요.
              <button className="link" onClick={discardDraft}>버리기</button>
            </div>
          )}

          <section className="card">
            <h2>기분</h2>
            <MoodPicker value={form.mood} onChange={(mood) => update({ mood })} />
          </section>

          <section className="card">
            <h2>자기개발</h2>
            {form.activities.map((row) => (
              <ActivityRow
                key={row.key}
                row={row}
                onChange={(p) => updateRow(row.key, p)}
                onRemove={() => removeRow(row.key)}
                focusField={focus?.key === row.key ? focus.field : null}
              />
            ))}
            {quickPicks.length > 0 && (
              <div className="chips">
                {quickPicks.map((c) => (
                  <button
                    key={`${c.category}|${c.unit}`}
                    type="button"
                    className="chip"
                    onClick={() => addRow({ category: c.category, unit: c.unit }, 'amount')}
                  >
                    + {c.category}
                    {c.unit && <small> {c.unit}</small>}
                  </button>
                ))}
              </div>
            )}
            <div className="row gap">
              <button type="button" className="btn ghost" onClick={() => addRow()}>+ 항목 추가</button>
              {form.activities.length === 0 && (
                <button type="button" className="btn ghost" onClick={() => addRow({ category: '자기개발', amount: '0' }, 'memo')}>
                  못 했어요
                </button>
              )}
            </div>
            <datalist id="op-categories">
              {categoryNames.map((c) => <option key={c} value={c} />)}
            </datalist>
            <datalist id="op-units">
              {unitNames.map((u) => <option key={u} value={u} />)}
            </datalist>
          </section>

          <section className="card">
            <h2>일기</h2>
            <textarea
              className="diary"
              placeholder="오늘 있었던 일, 기분이나 생각을 적어요"
              value={form.diary}
              onChange={(e) => update({ diary: e.target.value })}
            />
          </section>

          <section className="card">
            <h2>내일 할 것 하나</h2>
            <input
              className="full"
              placeholder="예) 영어 단어 50개"
              maxLength={200}
              value={form.tomorrow_task}
              onChange={(e) => update({ tomorrow_task: e.target.value })}
            />
          </section>

          {exists && (
            <button className="link danger center" onClick={remove}>이 날 기록 지우기</button>
          )}

          <div className="savebar">
            {message && <span className={`msg ${message.type}`}>{message.text}</span>}
            <button className="btn primary" onClick={save} disabled={saving || (!dirty && exists)}>
              {saveLabel}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
