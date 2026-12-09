import test from 'node:test';
import assert from 'node:assert/strict';
import { canNavi, canSlopes, slopeAreas } from '../js/appui.js';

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

const niseko = { id: 'niseko', country: 'jp', slopes: ['niseko-annupuri', 'niseko-village', 'niseko-hirafu', 'niseko-hanazono'] };
const appInfo = { slopes: ['niseko-hirafu', 'niseko-village', 'kiroro'] };

test('3D 구역은 스키장 구역과 앱이 가진 구역이 겹치는 것만, 스키장 쪽 순서대로', () => {
  assert.deepEqual(slopeAreas(niseko, appInfo), ['niseko-village', 'niseko-hirafu']);
  assert.deepEqual(slopeAreas({ id: 'kiroro', slopes: ['kiroro'] }, appInfo), ['kiroro']);
  assert.deepEqual(slopeAreas({ id: 'rusutsu', slopes: ['rusutsu'] }, appInfo), []);
});

test('3D 버튼은 앱 안에서, 겹치는 구역이 있을 때만', () => {
  assert.equal(canSlopes(niseko, app, appInfo), true);
  assert.equal(canSlopes(niseko, web, appInfo), false); // 앱 밖
  assert.equal(canSlopes({ id: 'rusutsu', slopes: ['rusutsu'] }, app, appInfo), false); // 웹에만 있는 구역
  assert.equal(canSlopes({ id: 'kiroro', slopes: [] }, app, appInfo), false); // 웹에 구역이 없음
  assert.equal(canSlopes({ id: 'kiroro' }, app, appInfo), false); // slopes 값 자체가 없음
});

test('앱이 구역 목록을 안 줬거나 이상한 값이어도 예외 없이 숨긴다(옛 앱 빌드)', () => {
  for (const info of [undefined, null, {}, { slopes: null }, { slopes: 'niseko-hirafu' }, { slopes: [1, null, {}] }, 'x']) {
    assert.doesNotThrow(() => canSlopes(niseko, app, info));
    assert.equal(canSlopes(niseko, app, info), false, JSON.stringify(info));
  }
  assert.equal(canSlopes({ id: 'x', slopes: 'kiroro' }, app, appInfo), false);
  assert.equal(canSlopes(undefined, app, appInfo), false);
  assert.equal(canSlopes(niseko, undefined, appInfo), false);
});
