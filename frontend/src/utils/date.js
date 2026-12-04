// 날짜는 모두 'YYYY-MM-DD' 문자열로 다룬다. 기준은 기기의 현지 시간(한국 시간).
// toISOString()은 UTC라서 새벽에 하루가 밀리므로 쓰지 않는다.

const pad = (n) => String(n).padStart(2, '0')

export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const todayStr = () => toDateStr(new Date())

export function parseDateStr(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function isValidDateStr(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toDateStr(parseDateStr(s)) === s
}

export function addDays(s, n) {
  const d = parseDateStr(s)
  d.setDate(d.getDate() + n)
  return toDateStr(d)
}

/** '2027-01-01' → '1월 1일 (금)' */
export function formatDateLabel(s) {
  const d = parseDateStr(s)
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`
}

// ---------- 월 단위 ('YYYY-MM') ----------
export const isValidMonthStr = (s) => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s)

export function addMonths(ym, n) {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

export function monthRange(ym) {
  const [y, m] = ym.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return { from: `${ym}-01`, to: `${ym}-${pad(last)}` }
}

/** 캘린더 칸 목록: 앞쪽 빈칸(null) + 그 달의 날짜 문자열 */
export function monthCells(ym) {
  const [y, m] = ym.split('-').map(Number)
  const firstWeekday = new Date(y, m - 1, 1).getDay()
  const last = new Date(y, m, 0).getDate()
  const cells = Array(firstWeekday).fill(null)
  for (let d = 1; d <= last; d++) cells.push(`${ym}-${pad(d)}`)
  return cells
}
