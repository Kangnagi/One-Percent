import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import pkg from './package.json' with { type: 'json' }

export default defineConfig({
  // 상대 경로로 빌드: Electron(file://)과 Capacitor 안에서도 파일을 찾을 수 있게
  base: './',
  plugins: [react()],
  // 화면에 앱 버전 표시 (package.json의 version. APK를 만들 때 android/app/build.gradle의 versionName과 맞춘다)
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: {
    host: true, // 같은 와이파이의 휴대폰에서도 접속 가능
    port: 5173,
    // 개발 중에는 /api 요청을 백엔드(8000)로 넘긴다
    proxy: { '/api': 'http://localhost:8000' },
  },
})
