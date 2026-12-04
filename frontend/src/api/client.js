import { useAuth } from '../store/authStore'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// 기본 서버 주소: 빌드할 때 넣은 VITE_API_URL →
// 없으면 Electron(file://로 열림)은 같은 PC의 서버, 브라우저 개발 서버는 같은 주소(/api 프록시)
const FALLBACK_API_URL = window.location.protocol === 'file:' ? 'http://localhost:8000' : ''
export const DEFAULT_API_URL = (import.meta.env.VITE_API_URL || FALLBACK_API_URL).replace(/\/+$/, '')

export const apiBase = () => useAuth.getState().serverUrl || DEFAULT_API_URL

function errorMessage(data, status) {
  const d = data?.detail
  if (typeof d === 'string') return d
  // FastAPI 입력 검사 오류(422)는 배열로 온다
  if (Array.isArray(d) && d.length) {
    if (d.some((e) => e.loc?.includes('email'))) return '이메일 주소 형식이 올바르지 않아요.'
    return d.map((e) => String(e.msg).replace(/^Value error, /, '')).join(', ')
  }
  return `요청을 처리하지 못했습니다 (${status})`
}

/** 서버 API 호출. 토큰을 자동으로 붙이고, 토큰이 만료되면(401) 로그아웃시킨다. */
export async function api(path, { method = 'GET', body, params, base } = {}) {
  const { token } = useAuth.getState()
  let url = (base ?? apiBase()) + path
  if (params) url += '?' + new URLSearchParams(params)

  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined })
  } catch {
    throw new ApiError(0, '서버에 연결할 수 없어요. 인터넷 연결과 서버 주소를 확인해 주세요.')
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && token) useAuth.getState().logout()
    throw new ApiError(res.status, errorMessage(data, res.status))
  }
  return data
}
