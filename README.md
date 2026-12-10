# 러닝베이스

공무원 기출, 정보처리기사 실기, 코딩 문제를 한 서재에서 푸는 개인 학습 앱입니다.

- **9급 공무원** · 컴퓨터일반, 정보보호론, 영어, 국어
- **국가자격시험** · 정보처리기사 실기
- **코딩 학습** · C, Python, Java, C# 및 입문 문제 총 472문항

책을 골라 문제를 풀고 해설을 확인할 수 있습니다. 학습 기록은 사용 중인 브라우저나 Android 앱에 저장됩니다.

## PC에서 실행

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

## Android APK 빌드

웹 빌드를 마친 뒤 JDK 21, Gradle 8.14.3 및 Android SDK Platform 36을 준비합니다. `ANDROID_HOME`에 SDK 위치를 설정하고 아래 명령을 실행합니다.

```text
gradle -p study-library/android assembleDebug
```

APK는 `study-library/android/build/outputs/apk/debug/`에 생성됩니다. 빌드 때 포함한 CBT와 문제 자료를 오프라인으로 사용할 수 있습니다.

## 서재 동작 확인

Microsoft Edge가 설치된 Windows에서 영어와 국어 자료를 포함해 빌드하고 웹 서버를 실행합니다. `node study-library/check.cjs`로 휴대폰과 태블릿 크기에서 서재, 여섯 과목 진입, 알고리즘 채점 및 이어 풀기를 확인합니다.
