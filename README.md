# J·J 웹캠

국내 스키장의 실시간 웹캠과 날씨를 한곳에서 보는 모바일 웹입니다.

- 사이트 안에서 재생: 모나용평, 휘닉스파크, 웰리힐리파크, 지산포레스트, 알펜시아, 오크밸리
- 공식 웹캠 페이지로 연결: 곤지암, 하이원, 무주덕유산, 오투리조트, 엘리시안 강촌, 비발디파크
- 즐겨찾기한 스키장은 목록 상단에 표시됩니다(브라우저에 저장).
- 날씨: 현재 기온·강수량과 지난 3일·앞으로 7일 예보 ([Open-Meteo](https://open-meteo.com/), CC BY 4.0)
- 교통상황: 수도권·충청권 7개 도시에서 스키장까지 실시간 소요 시간과 정체 정도 (카카오모빌리티 길찾기)

영상은 각 스키장이 공개한 웹캠이며, 이 사이트는 영상을 저장하거나 중계하지 않습니다.

## 앱 전용 요소

iOS 앱(WKWebView)은 사용자 에이전트에 `JJWebcamApp/` 표식을 붙이고(`js/browser.js` 가 이것으로 앱을 판별), 웹과는 `js/appbridge.js` 의 다리로 메시지를 주고받습니다. 일반 브라우저에서는 다리의 모든 호출이 아무 일도 하지 않습니다. 앱 코드는 별도 저장소에 있습니다.

앱 안에서만 보이는 것(판단 함수는 `js/appui.js`):

- 목록 화면 맨 오른쪽 위의 메뉴 단추: `menu` 메시지를 보내고, 메뉴(아침 날씨 알림, 공유, 출처, 처리방침)는 앱이 그립니다.
- 스키장 화면 카메라 단추 아래의 "3D 슬로프" 단추: `slopes` 메시지(`{ resortId }`). 스키장의 `slopes`(`js/data.js`)와 앱이 문서 시작 때 넣는 `window.__jjAppInfo.slopes`(앱에 실제로 든 구역)가 겹칠 때만 그립니다. `__jjAppInfo` 가 없는 옛 앱에서는 그리지 않습니다.
- 국내 스키장 교통상황 카드의 길안내 단추: `navi` 메시지(`{ resortId }`).

`npm run build` 가 앱을 위해 만드는 파일:

- `/app/resorts.json`(`scripts/app-data.mjs`): 형식은 `{version, resorts[], weatherPoints[]}` 이고, `weatherPoints` 의 순서는 `/api/weather` 응답의 지점 순서와 같아야 합니다(앱이 이 순서로 날씨를 짝짓습니다).
- `/.well-known/apple-app-site-association`(확장자 없음): 공유 주소 `/r/*` 를 앱으로 여는 유니버설 링크 설정. `vercel.json` 이 `Content-Type: application/json` 헤더를 붙입니다.

설치 안내(`js/install.js`): `APP_STORE_ID` 에 App Store 숫자 ID 를 넣으면 배포용 `index.html` 에 Safari 스마트 앱 배너가 들어가고, iOS 웹 방문자(우리 앱 밖)의 목록 화면에 닫을 수 있는 "앱으로 보기" 안내가 나옵니다. 비어 있으면(지금) 둘 다 없습니다.

방문 통계: 앱 안에서 연 방문은 모든 기록에 `app_platform: 'ios-app'` 이 붙습니다(`gtag('set')`). Google Analytics 보고서에서 보려면 관리 화면에서 `app_platform` 을 맞춤 측정기준으로 등록해야 합니다.

## 개인정보 처리방침

`privacy.html` 이 배포본에서 `/privacy` 로 나갑니다(`vercel.json` 의 `cleanUrls`). 화면 아래 안내 줄에 링크가 있고, 앱 메뉴와 App Store 제출에도 이 주소를 씁니다. 저장하거나 보내는 값이 바뀌면 이 페이지도 함께 고칩니다.

## 개발

개발 중에는 빌드 없이 저장소 루트를 그대로 띄웁니다. 배포할 때는 `npm run build` 가 자바스크립트를 하나로 합치고 파일 이름에 내용 기반 식별값을 붙여 `dist/` 에 만듭니다(Vercel 이 자동 실행). 날씨만 `api/weather.js`(Vercel 서버 기능)를 거쳐 받으며, 로컬에서는 이 기능이 없어 날씨 서버에 직접 요청합니다.

```
npm start   # http://localhost:5173
npm test    # Node 내장 테스트 러너
npm run preview   # 배포용 빌드를 만들어 http://localhost:5174 로 확인
```

스키장과 카메라는 `js/data.js` 에서 관리합니다.
