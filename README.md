# 원퍼센트 (one-percent)

**매일 1%씩.** 하루 일기 + 그날 자기개발 한 일을 기록하는 개인용 앱.
(매일 1%씩 나아지면 1년 뒤 1.01³⁶⁵ ≈ 37.8배)
2027-01-01부터 매일 쓰는 것이 목표 (MVP는 2026년 12월 안에 완성).

- **휴대폰**: 안드로이드 앱(APK, Capacitor)
- **PC**: Windows 설치 앱(Electron)
- 두 앱은 같은 React 화면 코드를 쓰고, 기록은 서버 DB에 저장돼 서로 동기화된다.

## 구조

```
one-percent/
├─ backend/     FastAPI + SQLAlchemy + Alembic + JWT, DB는 SQLite (PostgreSQL 전환 가능)
├─ frontend/    React 18 + Vite + Zustand + React Router(HashRouter)
│  ├─ capacitor.config.json   앱 ID com.kch.onepercent, 이름 "원퍼센트", webDir=dist
│  └─ android/                Capacitor 8 안드로이드 프로젝트
├─ desktop/     Electron 45 (main.js 하나, frontend/dist를 창에 띄움)
├─ tools/make_icons.py        앱 아이콘·스플래시 생성 (Pillow)
├─ assets/icon.png            아이콘 원본 512px
└─ builds/      OnePercent.apk, OnePercent-Setup.exe (git에 올리지 않음)
```

## 백엔드 로컬 실행

Python 3.11 이상 (개발은 3.13). 아래 명령은 모두 `backend` 폴더에서 PowerShell로 실행한다.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env        # 필요하면 .env 값 수정
.\.venv\Scripts\alembic.exe upgrade head   # DB 테이블 생성 (onepercent.db)
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000
```

- API 문서(직접 눌러 보며 테스트): http://localhost:8000/docs
  - `POST /api/auth/register`로 가입 → 응답의 `access_token`을 오른쪽 위 **Authorize**에 넣으면 나머지 API도 시험 가능
- `--host 0.0.0.0`: 같은 와이파이의 휴대폰에서 `http://<PC IP>:8000`으로 접속할 수 있게 함
- 내 계정을 만든 뒤에는 `.env`에서 `ALLOW_SIGNUP=false`로 바꿔 다른 사람이 가입하지 못하게 한다

### 테스트

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

테스트는 매번 임시 DB를 새로 만들어 쓰므로 `onepercent.db`에는 영향이 없다.

### DB 구조를 바꿀 때 (Alembic)

`app/models.py`를 고친 뒤:

```powershell
.\.venv\Scripts\alembic.exe revision --autogenerate -m "무엇을 바꿨는지"
.\.venv\Scripts\alembic.exe upgrade head
```

PostgreSQL로 옮길 때는 `.env`의 `DATABASE_URL`만 바꾸고 `alembic upgrade head`를 실행하면 된다
(드라이버 `psycopg[binary]` 추가 설치 필요).

## 프론트엔드 로컬 실행

Node 20 이상 (개발은 22). 백엔드를 먼저 띄운 상태에서, 새 PowerShell 창에서:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

- 브라우저에서 http://localhost:5173 → 회원가입 후 사용
- 개발 서버가 `/api` 요청을 백엔드(localhost:8000)로 넘겨 준다 (`vite.config.js`의 proxy)
- 같은 와이파이의 휴대폰 브라우저에서도 `http://<PC IP>:5173`으로 화면 확인 가능
- 빌드: `npm.cmd run build` → `frontend/dist/` (나중에 Capacitor·Electron이 이 폴더를 앱에 넣는다)

### 화면

| 화면 | 주소 | 내용 |
|---|---|---|
| 로그인 | `#/login` | 로그인·회원가입, "서버 설정"에서 접속할 서버 주소 변경 |
| 기록 | `#/entry/YYYY-MM-DD` | 기분(이모지 5단계) → 자기개발 항목 → 일기 → 내일 할 것 하나 → 저장 |
| 캘린더 | `#/calendar?m=YYYY-MM` | 기록한 날에 기분 이모지(기분 없으면 ●), 날짜 누르면 그날 기록으로 |

입력을 빠르게 하는 장치:
- 최근 쓴 카테고리가 `+ 공부 시간` 같은 버튼으로 떠서, 누르면 바로 수치 칸에 커서가 간다
- 수치를 0으로 적으면 "못 한 날"로 표시되고 메모 칸이 "못 한 이유"로 바뀐다 (`못 했어요` 버튼)
- PC에서는 `Ctrl+S`로 저장
- 저장 전 내용은 기기에 임시 저장돼서 앱이 꺼져도 남고, 저장 안 하고 다른 날로 가려 하면 확인을 묻는다
- 화면으로 돌아올 때마다 서버에서 다시 불러와 다른 기기에서 쓴 내용이 반영된다

### 서버 주소 (앱 빌드용)

`frontend/.env.example`을 `.env`로 복사해 `VITE_API_URL=https://내서버주소`를 넣고 빌드하면 그 주소를 기본으로 쓴다.
앱 안의 로그인 화면 → "서버 설정"에서도 바꿀 수 있다 (개발 중 휴대폰 앱 → `http://<PC IP>:8000`).

## 안드로이드 앱 (Capacitor)

필요한 것: Android Studio에 들어 있는 JDK 21(`C:\Program Files\Android\Android Studio\jbr`),
안드로이드 SDK(`C:\Users\kch36\android-sdk`, 위치는 `frontend/android/local.properties` — git에 안 올라감).

화면 코드를 고친 뒤 앱에 반영하는 순서 (`frontend` 폴더에서):

```powershell
npm.cmd run build            # dist/ 만들기
npx.cmd cap sync android     # dist/ → 안드로이드 프로젝트로 복사 + 플러그인 반영
```

APK 만들기 (요청할 때만):

```powershell
cd android
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
.\gradlew.bat assembleDebug --no-daemon
# 결과: android\app\build\outputs\apk\debug\app-debug.apk → builds\OnePercent.apk 로 복사
```

- 새 버전을 낼 때 `frontend/package.json`의 `version`(앱 화면 캘린더 아래에 표시)과
  `frontend/android/app/build.gradle`의 `versionCode`(+1)·`versionName`을 함께 올린다
- APK 없이 설정·자바 코드만 확인: `.\gradlew.bat :app:compileDebugJavaWithJavac --no-daemon`
- 아이콘·스플래시 다시 만들기: `python tools/make_icons.py` (글자·색은 파일 맨 위 상수)
- 앱 안에서 접속할 서버: 로그인 화면 → "서버 설정". 개발 중에는 같은 와이파이에서 `http://<PC IP>:8000`
  (백엔드를 `--host 0.0.0.0`으로 띄워야 함. http 접속을 위해 `usesCleartextTraffic`·`allowMixedContent`를 켜 둠 — HTTPS 배포 후에는 꺼도 됨)
- 휴대폰 뒤로가기: 이전 화면으로, 첫 화면이면 앱 종료 (`src/native.js`, `@capacitor/app`).
  날짜 ‹ › 이동은 기록에 쌓지 않아서 뒤로가기가 날짜를 하나씩 거슬러 가지 않는다

## PC 앱 (Electron)

`desktop` 폴더에서:

```powershell
npm.cmd install          # 처음 한 번
npm.cmd start            # 화면(frontend)을 빌드하고 창 띄우기
npm.cmd run dev          # frontend 개발 서버(npm run dev)를 창에 띄우기 — 고치면 바로 반영
```

- `npm install` 뒤 `node_modules\electron\dist\electron.exe`가 없으면 `node node_modules\electron\install.js`로 내려받는다
  (2026-12-04 설치 때 실제로 빠져 있었음)
- 서버 주소: 빌드 때 `VITE_API_URL`이 없으면 **같은 PC의 `http://localhost:8000`**을 쓴다. 로그인 화면 "서버 설정"에서 바꿀 수 있다
- 창 위치·크기를 기억한다 (`%APPDATA%\원퍼센트\window-state.json`), 두 번 실행하면 열린 창이 앞으로 나온다
- 메뉴는 숨김. `F5`/`Ctrl+R` 새로고침, `Ctrl+Shift+I` 개발자 도구, `Ctrl+S` 저장
- 화면 코드는 Node 기능을 쓸 수 없게 막아 둠(`contextIsolation`·`sandbox`). 바깥 링크는 기본 브라우저로 열린다

설치 파일 만들기 (요청할 때만):

```powershell
npm.cmd run dist         # → desktop\dist\OnePercent-Setup-<버전>.exe, builds\로 복사해서 전달
```

- 새 버전은 `desktop/package.json`의 `version`도 `frontend/package.json`과 같이 올린다
- 아이콘은 `assets/icon.png`(512px)를 electron-builder가 .ico로 바꿔 쓴다

### Claude 미리보기용 설정

`C:\dev\.claude\launch.json`의 `onepercent-backend` / `onepercent-frontend`.
백엔드는 실제 기록과 섞이지 않게 별도 DB `backend/dev-preview.db`를 쓴다 (확인용 계정 `dev@example.com` / `devpass1234`).

## API 요약

| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/api/auth/register` | 회원가입 → 토큰 |
| POST | `/api/auth/login` | 로그인 → 토큰 (기본 30일 유효) |
| GET | `/api/auth/me` | 내 정보 |
| GET | `/api/entries?from=YYYY-MM-DD&to=YYYY-MM-DD` | 기간 요약 (캘린더용, 최대 366일) |
| GET | `/api/entries/{date}` | 그날 기록 (없으면 404) |
| PUT | `/api/entries/{date}` | 그날 기록 저장 — 없으면 생성, 있으면 수정, 활동 목록은 통째로 교체 |
| DELETE | `/api/entries/{date}` | 그날 기록 삭제 |
| GET | `/api/categories` | 최근 쓴 (카테고리, 단위) — 입력 화면 빠른 선택용 |

인증이 필요한 API는 `Authorization: Bearer <토큰>` 헤더를 보낸다.

### 기록 저장 예시

```json
PUT /api/entries/2027-01-01
{
  "diary": "새해 첫날. 해돋이 보러 감.",
  "mood": 4,
  "tomorrow_task": "단어 50개",
  "activities": [
    { "category": "공부", "amount": 1.5, "unit": "시간", "memo": "정처기 실기" },
    { "category": "영어", "amount": 0, "unit": "분", "memo": "야근해서 못 함" }
  ]
}
```

- `mood`: 1(나쁨) ~ 5(좋음), 비워도 됨
- 자기개발을 못 한 날은 `amount: 0` + `memo`에 이유

## DB 모델

| 테이블 | 컬럼 |
|---|---|
| users | id, email(unique), password_hash, created_at |
| entries | id, user_id, date, diary, mood, tomorrow_task, created_at, updated_at — `(user_id, date)` unique |
| activities | id, entry_id, category, amount, unit, memo, sort_order |

## 나중에 추가할 기능 (구조만 고려해 둠)

- 카테고리별 누적 그래프: activities 집계 API(`/api/stats`) 추가
- 연속 기록일(스트릭): entries 날짜 목록으로 계산
- 자기 전 기록 알림: 휴대폰은 Capacitor 로컬 알림, PC는 Electron 알림 (서버 불필요)
- 1년 전 오늘: `GET /api/entries/{date}` 재사용
