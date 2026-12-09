import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppBridge } from '../js/appbridge.js';

const appEnv = { os: 'ios', browser: 'other', inApp: 'jjapp' };
const fakeWin = () => { const sent = []; return { sent, webkit: { messageHandlers: { jj: { postMessage: (m) => sent.push(m) } } } }; };

test('앱 안에서는 메시지를 보낸다', () => {
  const win = fakeWin();
  const bridge = createAppBridge({ env: appEnv, win });
  assert.equal(bridge.inApp, true);
  bridge.send('navi', { resortId: 'yongpyong' });
  assert.deepEqual(win.sent, [{ type: 'navi', resortId: 'yongpyong' }]);
});
test('일반 브라우저에서는 아무 일도 하지 않는다', () => {
  const bridge = createAppBridge({ env: { os: 'ios', browser: 'safari', inApp: null }, win: {} });
  assert.equal(bridge.inApp, false);
  assert.doesNotThrow(() => bridge.send('navi', { resortId: 'x' }));
});
test('UA 표식만 있고 다리가 없으면 앱이 아니다', () => {
  assert.equal(createAppBridge({ env: appEnv, win: {} }).inApp, false);
});
test('앱이 보낸 메시지를 등록한 곳에 넘긴다', () => {
  const win = fakeWin();
  const bridge = createAppBridge({ env: appEnv, win });
  const got = [];
  bridge.on('alarmState', (m) => got.push(m));
  win.__jjApp.receive({ type: 'alarmState', on: true, denied: false });
  win.__jjApp.receive({ type: 'unknown' });
  win.__jjApp.receive(null);
  assert.deepEqual(got, [{ type: 'alarmState', on: true, denied: false }]);
});
test('보내다 예외가 나도 화면은 멈추지 않는다', () => {
  const win = { webkit: { messageHandlers: { jj: { postMessage() { throw new Error('x'); } } } } };
  assert.doesNotThrow(() => createAppBridge({ env: appEnv, win }).send('navi'));
});
