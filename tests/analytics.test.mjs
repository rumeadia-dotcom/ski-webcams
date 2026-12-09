import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnalytics, cleanLocation, MEASUREMENT_ID } from '../js/analytics.js';

// 브라우저 대신 쓰는 최소한의 가짜 환경
function fakeBrowser() {
  const scripts = [];
  const win = {};
  const doc = {
    createElement: () => ({}),
    head: { append: (el) => scripts.push(el) },
  };
  return { win, doc, scripts };
}
const events = (win) => (win.dataLayer ?? []).map((args) => Array.from(args));

test('운영 주소에서만 수집한다', () => {
  for (const host of ['localhost', '127.0.0.1', 'ski-webcams-git-test.vercel.app', '']) {
    const { win, doc, scripts } = fakeBrowser();
    const analytics = createAnalytics({ win, doc, host });
    analytics.track('view_resort', { resort_id: 'jisan' });
    assert.equal(scripts.length, 0, host);
    assert.equal(win.dataLayer, undefined, host);
  }
});

test('운영 주소에서는 측정 스크립트를 한 번 불러오고 설정을 보낸다', () => {
  const { win, doc, scripts } = fakeBrowser();
  createAnalytics({ win, doc, host: 'ski-webcams.vercel.app' });
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].async, true);
  assert.equal(scripts[0].src, `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`);
  assert.match(MEASUREMENT_ID, /^G-[A-Z0-9]+$/);
  const sent = events(win);
  assert.equal(sent[0][0], 'js');
  assert.deepEqual(sent[1], ['config', MEASUREMENT_ID]);
});

test('공유 표식이 붙은 주소로 들어오면 주소에 utm 을 붙여 출처가 공유로 잡히게 한다', () => {
  const shared = fakeBrowser();
  const replaced = [];
  shared.win.history = { state: { k: 1 }, replaceState: (...args) => replaced.push(args) };
  createAnalytics({ win: shared.win, doc: shared.doc, host: 'ski-webcams.vercel.app', href: 'https://ski-webcams.vercel.app/?s=1#/resort/jisan' });
  assert.deepEqual(replaced, [[{ k: 1 }, '', 'https://ski-webcams.vercel.app/?s=1&utm_source=share&utm_medium=social#/resort/jisan']]);
  assert.deepEqual(events(shared.win)[1], ['config', MEASUREMENT_ID]);

  const plain = fakeBrowser();
  const untouched = [];
  plain.win.history = { state: null, replaceState: (...args) => untouched.push(args) };
  createAnalytics({ win: plain.win, doc: plain.doc, host: 'ski-webcams.vercel.app', href: 'https://ski-webcams.vercel.app/?cam=3#/resort/jisan' });
  assert.deepEqual(untouched, []);
  assert.deepEqual(events(plain.win)[1], ['config', MEASUREMENT_ID]);
});

test('앱 안 방문은 첫 화면 기록보다 먼저 앱 표식을 정해 모든 기록에 붙게 한다', () => {
  const inApp = fakeBrowser();
  const analytics = createAnalytics({ win: inApp.win, doc: inApp.doc, host: 'ski-webcams.vercel.app', appPlatform: 'ios-app' });
  analytics.track('view_resort', { resort_id: 'jisan' });
  const sent = events(inApp.win);
  assert.equal(sent[0][0], 'js');
  assert.deepEqual(sent[1], ['set', { app_platform: 'ios-app' }]);
  assert.deepEqual(sent[2], ['config', MEASUREMENT_ID]);
  assert.deepEqual(sent.at(-1), ['event', 'view_resort', { resort_id: 'jisan' }]);

  // 웹 방문은 예전과 똑같이 보낸다(표식 없음).
  const web = fakeBrowser();
  createAnalytics({ win: web.win, doc: web.doc, host: 'ski-webcams.vercel.app' });
  assert.ok(!events(web.win).some((args) => args[0] === 'set'));
  assert.deepEqual(events(web.win)[1], ['config', MEASUREMENT_ID]);

  // 운영 주소가 아니면 앱 안이어도 아무것도 보내지 않는다.
  const local = fakeBrowser();
  createAnalytics({ win: local.win, doc: local.doc, host: 'localhost', appPlatform: 'ios-app' });
  assert.equal(local.win.dataLayer, undefined);
});

test('이벤트를 이름과 값으로 보낸다', () => {
  const { win, doc } = fakeBrowser();
  const analytics = createAnalytics({ win, doc, host: 'ski-webcams.vercel.app' });
  analytics.track('play_camera', { resort_id: 'jisan', camera_name: '레몬탑승장', auto: true });
  assert.deepEqual(events(win).at(-1), ['event', 'play_camera', { resort_id: 'jisan', camera_name: '레몬탑승장', auto: true }]);
});

test('측정 스크립트 삽입이 실패해도 예외를 던지지 않는다', () => {
  const win = {};
  const doc = { createElement: () => { throw new Error('blocked'); }, head: { append() {} } };
  const analytics = createAnalytics({ win, doc, host: 'ski-webcams.vercel.app' });
  assert.doesNotThrow(() => analytics.track('view_resort', { resort_id: 'muju' }));
});

test('측정 스크립트가 주소를 읽은 뒤에는 공유 표식을 주소에서 지운다', () => {
  assert.equal(cleanLocation('https://ski-webcams.vercel.app/?s=1&utm_source=share&utm_medium=social#/resort/jisan'), 'https://ski-webcams.vercel.app/#/resort/jisan');
  assert.equal(cleanLocation('https://ski-webcams.vercel.app/?cam=3&s=1#/resort/jisan'), 'https://ski-webcams.vercel.app/?cam=3#/resort/jisan');

  const replaced = [];
  const listeners = {};
  const win = {
    history: { state: null, replaceState: (_s, _t, url) => { replaced.push(url); win.location.href = url; } },
    location: { href: 'https://ski-webcams.vercel.app/?s=1#/resort/jisan' },
    setTimeout: (fn) => fn(),
  };
  const doc = {
    createElement: () => ({ addEventListener: (name, fn) => { listeners[name] = fn; } }),
    head: { append() {} },
  };
  createAnalytics({ win, doc, host: 'ski-webcams.vercel.app', href: win.location.href });
  assert.equal(replaced.length, 1);
  assert.match(replaced[0], /utm_source=share/);
  // 그 사이 방문자가 다른 스키장으로 옮겼어도 그 화면 주소를 지킨다
  win.location.href = replaced[0].replace('#/resort/jisan', '#/resort/phoenix');
  listeners.load();
  assert.equal(replaced.at(-1), 'https://ski-webcams.vercel.app/#/resort/phoenix');
});
