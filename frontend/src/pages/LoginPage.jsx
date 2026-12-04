import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { api, DEFAULT_API_URL } from '../api/client'
import { isNativeApp } from '../native'
import { useAuth } from '../store/authStore'

export default function LoginPage() {
  const navigate = useNavigate()
  const { token, setSession, serverUrl, setServerUrl } = useAuth()
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (token) return <Navigate to="/" replace />

  const isRegister = mode === 'register'

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (isRegister && password.length < 8) {
      setError('비밀번호는 8자 이상으로 해 주세요.')
      return
    }
    setBusy(true)
    try {
      const res = await api(isRegister ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST',
        body: { email, password },
      })
      setSession(res.access_token, res.user)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <div className="login-card">
        <h1 className="brand">원퍼센트</h1>
        <p className="muted">매일 1%씩, 오늘 하루와 나를 위해 한 일을 남겨요.</p>

        <form onSubmit={submit} className="stack">
          <label className="field">
            <span>이메일</span>
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span>비밀번호{isRegister && ' (8자 이상)'}</span>
            <input
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="btn primary" disabled={busy}>
            {busy ? '잠시만요…' : isRegister ? '가입하기' : '로그인'}
          </button>
        </form>

        <button className="link" onClick={() => { setMode(isRegister ? 'login' : 'register'); setError('') }}>
          {isRegister ? '이미 계정이 있어요 → 로그인' : '처음이에요 → 회원가입'}
        </button>

        <ServerSettings serverUrl={serverUrl} setServerUrl={setServerUrl} />
      </div>
    </div>
  )
}

/** 앱에서 접속할 서버 주소 (예: 개발 중 같은 와이파이의 PC 주소 http://192.168.0.5:8000) */
function ServerSettings({ serverUrl, setServerUrl }) {
  const [value, setValue] = useState(serverUrl)
  const [status, setStatus] = useState('')
  // 휴대폰 앱인데 서버 주소가 정해져 있지 않으면 처음부터 펼쳐 둔다
  const needsServer = isNativeApp && !serverUrl && !DEFAULT_API_URL

  async function check() {
    const url = value.trim().replace(/\/+$/, '')
    setStatus('확인 중…')
    try {
      await api('/api/health', { base: url || DEFAULT_API_URL })
      setServerUrl(url)
      setStatus('✓ 연결됐어요. 저장했어요.')
    } catch (e) {
      setStatus('✗ ' + e.message)
    }
  }

  return (
    <details className="server-settings" open={needsServer}>
      <summary>서버 설정</summary>
      {needsServer && <p className="small">먼저 접속할 서버 주소를 넣고 확인을 눌러 주세요.</p>}
      <div className="row">
        <input
          type="url"
          placeholder={DEFAULT_API_URL || '비우면 기본 주소'}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button type="button" className="btn" onClick={check}>확인</button>
      </div>
      {status && <p className="muted small">{status}</p>}
    </details>
  )
}
