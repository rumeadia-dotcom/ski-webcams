// 웹 방문자에게 iOS 앱을 알리는 두 가지: Safari 스마트 앱 배너(meta)와 목록 화면의 "앱으로 보기" 안내.
// 앱은 선택이다(PRODUCT.md 원칙 4). App Store ID 가 없으면(출시 전) 둘 다 그리지 않는다.

// App Store 에 올라간 뒤 숫자 ID 를 넣는다. 빈 문자열이면 배너와 안내 모두 없다.
export const APP_STORE_ID = '';

// 방문자가 안내를 닫았다는 표시(localStorage). 한 번 닫으면 다시 보이지 않는다.
export const NOTICE_CLOSED_KEY = 'ski.appNoticeClosed';

// 숫자만 받는다. 잘못 넣은 값이 HTML 에 그대로 들어가지 않게 한다.
const validId = (id) => typeof id === 'string' && /^\d+$/.test(id);

// 안내는 ID 가 있고, iOS 이고, 우리 앱 밖(Safari·카카오톡 등 앱 안 브라우저 포함)이고, 닫은 적 없을 때만.
export function showInstallNotice({ appStoreId, env, closed }) {
  return validId(appStoreId) && env?.os === 'ios' && env?.inApp !== 'jjapp' && !closed;
}

export function appStoreUrl(appStoreId) {
  return `https://apps.apple.com/app/id${appStoreId}`;
}

// 배포용 index.html 에 스마트 앱 배너를 넣는다. ID 가 없으면 그대로 돌려준다.
// 배너는 Safari 가 iOS 에서만 그린다(카카오톡 같은 앱 안 브라우저에는 뜨지 않아 목록 안내를 따로 둔다).
export function withSmartBanner(html, appStoreId) {
  if (!validId(appStoreId)) return html;
  if (!html.includes('</head>')) throw new Error('HTML 에 </head> 가 없습니다');
  return html.replace('</head>', `  <meta name="apple-itunes-app" content="app-id=${appStoreId}">\n</head>`);
}

export function loadNoticeClosed(storage) {
  try {
    return storage?.getItem(NOTICE_CLOSED_KEY) === '1';
  } catch {
    return false; // 저장소 접근이 막힌 환경
  }
}

export function saveNoticeClosed(storage) {
  try {
    storage?.setItem(NOTICE_CLOSED_KEY, '1');
  } catch {
    // 저장하지 못하면 이번 화면에서만 닫힌다.
  }
}
