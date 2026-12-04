// 원퍼센트 Windows 앱: frontend 빌드 결과(dist)를 Electron 창에 띄운다.
//   npm.cmd start      화면을 빌드하고 창 띄우기
//   npm.cmd run dev    개발 서버(http://localhost:5173, npm run dev)를 창에 띄우기 (고치면 바로 반영)
//   npm.cmd run dist   설치 파일 만들기 → dist\OnePercent-Setup-<버전>.exe (요청할 때만)
const { app, BrowserWindow, Menu, shell, screen } = require('electron')
const fs = require('fs')
const path = require('path')

const DEV = process.argv.includes('--dev')
const DEV_URL = 'http://localhost:5173'

// 설치본: resources/web, 개발 실행: ../frontend/dist
const WEB_DIR = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, '..', 'frontend', 'dist')
const ICON = app.isPackaged ? path.join(process.resourcesPath, 'icon.png') : path.join(__dirname, '..', 'assets', 'icon.png')

// 점검용: ONEPERCENT_USER_DATA 환경변수가 있으면 그 폴더에 저장 (실제 로그인 정보와 섞이지 않게)
if (process.env.ONEPERCENT_USER_DATA) app.setPath('userData', process.env.ONEPERCENT_USER_DATA)

// 창 위치·크기 기억 (%APPDATA%\원퍼센트\window-state.json)
const STATE_FILE = path.join(app.getPath('userData'), 'window-state.json')
const DEFAULT_BOUNDS = { width: 520, height: 860 }

function loadBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))
    // 모니터를 떼어 낸 경우 등 화면 밖이면 기본 위치로
    const visible = screen.getAllDisplays().some(({ workArea: w }) =>
      b.x >= w.x - 50 && b.y >= w.y - 50 && b.x < w.x + w.width - 100 && b.y < w.y + w.height - 100)
    return visible ? b : { width: b.width, height: b.height }
  } catch {
    return DEFAULT_BOUNDS
  }
}

function saveBounds(win) {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(win.getNormalBounds()))
  } catch {
    // 저장 못 해도 앱 동작에는 지장 없음
  }
}

let mainWindow = null

function createWindow() {
  mainWindow = new BrowserWindow({
    ...loadBounds(),
    minWidth: 360,
    minHeight: 560,
    title: '원퍼센트',
    icon: ICON,
    backgroundColor: '#f7f4ee',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      // 화면(웹) 코드는 Node 기능을 못 쓰게 막는다 (서버 API만 부름)
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  if (DEV) mainWindow.loadURL(DEV_URL)
  else mainWindow.loadFile(path.join(WEB_DIR, 'index.html'))

  mainWindow.once('ready-to-show', () => mainWindow.show())
  // 옮기거나 크기를 바꾸면 0.5초 뒤 저장 (닫는 방법에 따라 close 이벤트가 안 올 수도 있어서)
  let saveTimer = null
  const scheduleSave = () => {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => mainWindow && saveBounds(mainWindow), 500)
  }
  mainWindow.on('move', scheduleSave)
  mainWindow.on('resize', scheduleSave)
  mainWindow.on('close', () => saveBounds(mainWindow))
  mainWindow.on('closed', () => (mainWindow = null))

  // 화면 안의 링크는 앱 안에서 열지 않고 기본 브라우저로
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (e, url) => {
    const inApp = url.startsWith('file://') || (DEV && url.startsWith(DEV_URL))
    if (!inApp) {
      e.preventDefault()
      if (/^https?:\/\//.test(url)) shell.openExternal(url)
    }
  })

  // 메뉴는 숨기되 새로고침(F5/Ctrl+R)과 개발자 도구(Ctrl+Shift+I)는 단축키로 쓸 수 있게
  mainWindow.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return
    const key = input.key.toLowerCase()
    if (key === 'f5' || (input.control && key === 'r')) {
      mainWindow.webContents.reload()
      e.preventDefault()
    } else if (input.control && input.shift && key === 'i') {
      mainWindow.webContents.toggleDevTools()
      e.preventDefault()
    }
  })
}

// 두 번 실행하면 새 창 대신 이미 열린 창을 앞으로
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })

  app.whenReady().then(() => {
    // 나중에 Windows 알림(자기 전 기록 알림)을 띄우려면 필요
    app.setAppUserModelId(app.isPackaged ? 'com.kch.onepercent' : process.execPath)
    Menu.setApplicationMenu(null)
    createWindow()
  })

  app.on('window-all-closed', () => app.quit())
}
