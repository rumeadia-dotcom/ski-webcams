// iOS 앱 안에서만 보이는 화면 요소의 판단 함수. 화면 그리기는 app.js 가 한다.
import { isJapan } from './data.js';

// 길안내는 앱 안의 국내 스키장에서만(일본은 교통상황과 마찬가지로 대상이 아니다).
export function canNavi(resort, bridge) {
  return Boolean(bridge?.inApp) && !isJapan(resort);
}

const ids = (value) => (Array.isArray(value) ? value.filter((id) => typeof id === 'string' && id) : []);

// 3D 슬로프로 열 수 있는 구역: 이 스키장의 구역(resort.slopes) 중 설치된 앱이 실제로 가진 것
// (앱이 문서 시작 때 넣는 window.__jjAppInfo.slopes). 웹이 먼저 배포됐거나 옛 앱이 남아 있어
// 둘이 어긋나도 앱에 없는 구역은 열지 않는다. 앱이 알려 준 것이 없으면(옛 앱) 빈 배열이다.
export function slopeAreas(resort, appInfo) {
  const have = ids(appInfo?.slopes);
  return ids(resort?.slopes).filter((id) => have.includes(id));
}

export function canSlopes(resort, bridge, appInfo) {
  return Boolean(bridge?.inApp) && slopeAreas(resort, appInfo).length > 0;
}
