import { create } from 'zustand'
import { api } from '../api/client'
import { monthRange } from '../utils/date'

// 서버 데이터 캐시: 월별 캘린더 요약, 최근 카테고리.
// 하루치 기록 내용은 입력 화면이 직접 불러와서 폼 상태로 들고 있는다.
export const useEntries = create((set, get) => ({
  months: {}, // 'YYYY-MM' → [{date, mood, has_diary, activity_count}]
  categories: [], // [{category, unit}] 최근 사용 순

  async loadMonth(ym) {
    const { from, to } = monthRange(ym)
    const rows = await api('/api/entries', { params: { from, to } })
    set((s) => ({ months: { ...s.months, [ym]: rows } }))
    return rows
  },

  async loadCategories() {
    const categories = await api('/api/categories')
    set({ categories })
  },

  /** 없으면 null */
  async getEntry(date) {
    try {
      return await api(`/api/entries/${date}`)
    } catch (e) {
      if (e.status === 404) return null
      throw e
    }
  },

  async saveEntry(date, body) {
    const entry = await api(`/api/entries/${date}`, { method: 'PUT', body })
    get().invalidateMonth(date)
    get().loadCategories().catch(() => {})
    return entry
  },

  async deleteEntry(date) {
    await api(`/api/entries/${date}`, { method: 'DELETE' })
    get().invalidateMonth(date)
  },

  invalidateMonth(date) {
    const ym = date.slice(0, 7)
    set((s) => {
      const months = { ...s.months }
      delete months[ym]
      return { months }
    })
  },

  reset: () => set({ months: {}, categories: [] }),
}))
