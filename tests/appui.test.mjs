import test from 'node:test';
import assert from 'node:assert/strict';
import { canNavi, alarmView } from '../js/appui.js';

const kr = { id: 'yongpyong', country: 'kr' };
const jp = { id: 'niseko', country: 'jp' };
const app = { inApp: true };
const web = { inApp: false };

test('길안내는 앱 안의 국내 스키장에서만 보인다', () => {
  assert.equal(canNavi(kr, app), true);
  assert.equal(canNavi(jp, app), false);
  assert.equal(canNavi(kr, web), false);
  assert.equal(canNavi(jp, web), false);
});

const HINT = '매일 아침 8시에 즐겨찾기한 스키장의 눈·비·기온을 알려 줍니다';

test('알림 스위치 상태와 안내 문구', () => {
  assert.deepEqual(alarmView({ on: true, denied: false }), { checked: true, hint: HINT });
  assert.deepEqual(alarmView({ on: false, denied: false }), { checked: false, hint: HINT });
  assert.deepEqual(alarmView({ on: true, denied: true }), { checked: false, hint: '설정에서 알림을 허용해야 켤 수 있습니다' });
  assert.deepEqual(alarmView(undefined), { checked: false, hint: '' });
});
