<!-- s-mile:app-icon v1 -->
<img src="./smile-app-icon.png" alt="앱 아이콘" width="72" height="72" />

# 러닝베이스

공무원 기출, 정보처리기사 실기, 코딩 문제와 어학책을 한 서재에서 공부하는 개인 학습 앱입니다.

- **9급 공무원** · 컴퓨터일반, 정보보호론, 영어, 국어
- **국가자격시험** · 정보처리기사 실기
- **코딩 학습** · C, Python, Java, C# 및 입문 문제 총 472문항
- **어학 학습** · 일본어 입문, 일본 여행 회화, JLPT N5 기초, 토익 학습, 영어 회화 각 336문항

책을 골라 문제를 풀고 해설을 확인할 수 있습니다. Windows 앱, 브라우저, Android 앱은 학습 기록을 각각 저장합니다.

## Windows 앱 설치

64비트 Windows 10 또는 11에서 `LearningBase-1.7.1-x64.msi`를 실행합니다. 설치가 끝나면 시작 메뉴나 바탕화면에서 **러닝베이스**를 엽니다. 설치 파일에 Node.js 런타임과 책이 들어 있어 오프라인으로 실행할 수 있습니다. Microsoft Edge가 있으면 전용 프로필의 독립 앱 창으로 열립니다. Edge가 없으면 기본 브라우저로 열리며 그 브라우저에 기록을 저장합니다.

바로가기는 이 PC에서만 접속 가능한 주소 `http://127.0.0.1:43871/`에 서재를 열고, 마지막 앱 창을 닫은 뒤 약 1분이 지나면 로컬 서버도 종료합니다.

설치 대상은 현재 사용자입니다. 기존 앱을 닫은 뒤 업데이트하세요. Windows 설정의 설치된 앱에서 제거할 수 있습니다. 학습 기록은 `%LOCALAPPDATA%\LearningBase\Profile`에 보관되며 앱 제거 후에도 남습니다.

## 웹 빌드와 브라우저에서 실행

Node.js 22 이상과 npm이 필요합니다. 저장소 루트에서 다음 명령을 실행합니다.

```powershell
foreach ($subject in @('컴퓨터일반', '정보보호론', '영어', '국어')) {
  if (-not (Test-Path "$subject/src/data/questions.json")) { continue }
  npm ci --prefix $subject
  if ($LASTEXITCODE -ne 0) { throw "$subject 의존성 설치 실패" }
  npm run --prefix $subject build:web
  if ($LASTEXITCODE -ne 0) { throw "$subject 웹 빌드 실패" }
}
node study-library/build.mjs
node study-library/serve.mjs
```

브라우저에서 [러닝베이스](http://127.0.0.1:4186/)를 엽니다. 웹 빌드 후에는 Windows에서 `study-library/PC-Start.cmd`로도 실행할 수 있습니다.

영어와 국어의 문제은행은 각 과목 폴더의 `src/data/questions.json`에서 불러옵니다. 원문 뷰어는 영어의 `public/english-paper` 및 `public/english-source`, 국어의 `public/korean-source`를 사용합니다. 이 자료는 로컬 파일입니다. 자료를 갖고 있다면 위 경로에 넣고 다시 빌드하세요. 문제은행이 없는 과목의 책을 열면 자료 설치 안내가 표시됩니다.

## Windows MSI 빌드

웹 빌드 후 Windows x64에서 PowerShell 7로 아래 명령을 실행합니다. OpenJS Foundation이 서명한 Node.js 22 이상 x64를 사용합니다. 처음 빌드할 때 NuGet에서 WiX를 받아 SHA-256을 검사하고, 포함할 Node.js 버전에 맞는 라이선스를 받습니다.

```powershell
./study-library/desktop/build.ps1
```

결과물은 `study-library/desktop/dist/LearningBase-1.7.1-x64.msi`입니다. 설치 파일에는 현재 `study-library/site`에 있는 로컬 자료도 함께 들어갑니다. 공개 저장소에는 소스와 빌드 절차를 관리합니다.

설치한 앱을 실행한 상태에서 별도 테스트 프로필로 11권을 검사하려면 아래 명령을 실행합니다. 영어·국어 문제은행까지 포함된 빌드가 필요합니다.

```powershell
node study-library/desktop/check.cjs
```

## Android APK 빌드

웹 빌드를 마친 뒤 JDK 21, Gradle 8.14.3 및 Android SDK Platform 36을 준비합니다. `ANDROID_HOME`에 SDK 위치를 설정하고 아래 명령을 실행합니다.

```text
gradle -p study-library/android assembleDebug
```

APK는 `study-library/android/build/outputs/apk/debug/`에 생성됩니다. 빌드 때 포함한 CBT와 문제 자료를 오프라인으로 사용할 수 있습니다.

## 서재 동작 확인

Microsoft Edge가 설치된 Windows에서 영어와 국어 자료를 포함해 빌드하고 웹 서버를 실행합니다. `node study-library/check.cjs`로 서재와 기존 교재를 검사합니다. `node study-library/check-guides.mjs --browser`로 [어학책 검수](study-library/어학책-검수.md)를 실행합니다. `check-copy.cjs`와 `check-theme.cjs`는 복사 및 테마 동작을 확인합니다.
