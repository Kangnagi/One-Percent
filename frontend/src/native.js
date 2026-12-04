// 앱(Capacitor) 안에서만 필요한 처리. 브라우저·Electron에서는 아무것도 하지 않는다.
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'

export const isNativeApp = Capacitor.isNativePlatform()

export function setupNative() {
  if (!isNativeApp) return
  // 휴대폰 뒤로가기: Capacitor는 따로 처리하지 않으면 바로 앱이 꺼진다.
  // 이전 화면이 있으면 뒤로(저장 안 한 내용이 있으면 기록 화면의 확인 창이 뜸), 없으면 앱 종료.
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) window.history.back()
    else App.exitApp()
  })
}
