// iOS 앱 안에서만 보이는 화면 요소의 판단 함수. 화면 그리기는 app.js 가 한다.
import { isJapan } from './data.js';

// 길안내는 앱 안의 국내 스키장에서만(일본은 교통상황과 마찬가지로 대상이 아니다).
export function canNavi(resort, bridge) {
  return Boolean(bridge?.inApp) && !isJapan(resort);
}

const ALARM_HINT = '매일 아침 8시에 즐겨찾기한 스키장의 눈·비·기온을 알려 줍니다';

// 앱이 알려 준 알림 상태 → 스위치 모양. 아직 모르면(undefined) 꺼진 채 문구 없이 둔다.
export function alarmView(state) {
  if (!state) return { checked: false, hint: '' };
  if (state.denied) return { checked: false, hint: '설정에서 알림을 허용해야 켤 수 있습니다' };
  return { checked: Boolean(state.on), hint: ALARM_HINT };
}
