import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 로그인 정보와 서버 주소. localStorage에 저장돼서 앱을 껐다 켜도 로그인이 유지된다.
export const useAuth = create(
  persist(
    (set) => ({
      token: null,
      user: null,
      // 비어 있으면 빌드할 때 넣은 VITE_API_URL(없으면 같은 주소)을 쓴다
      serverUrl: '',
      setSession: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
      setServerUrl: (url) => set({ serverUrl: url.trim().replace(/\/+$/, '') }),
    }),
    { name: 'onepercent-auth' },
  ),
)
