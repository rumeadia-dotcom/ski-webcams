import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_STORE_ID, NOTICE_CLOSED_KEY, showInstallNotice, appStoreUrl, withSmartBanner, loadNoticeClosed, saveNoticeClosed,
} from '../js/install.js';
import { detectEnv } from '../js/browser.js';

const UA = {
  safari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  kakao: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 10.8.0',
  app: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 JJWebcamApp/1.0',
  android: 'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
};
const ID = '1234567890';

test('출시 전(ID 없음)에는 지금 값으로 아무것도 그리지 않는다', () => {
  assert.equal(APP_STORE_ID, '');
  assert.equal(showInstallNotice({ appStoreId: APP_STORE_ID, env: detectEnv(UA.safari), closed: false }), false);
  const html = '<html><head><title>x</title></head><body></body></html>';
  assert.equal(withSmartBanner(html, APP_STORE_ID), html);
});

test('안내는 iOS 이면서 우리 앱 밖일 때만, 닫은 적이 없을 때만', () => {
  const show = (ua, closed = false, touch = 0) => showInstallNotice({ appStoreId: ID, env: detectEnv(ua, touch), closed });
  assert.equal(show(UA.safari), true);
  assert.equal(show(UA.kakao), true); // 카카오톡 앱 안 브라우저에는 스마트 배너가 안 뜬다
  assert.equal(show(UA.mac, false, 5), true); // 맥 UA 를 쓰는 아이패드
  assert.equal(show(UA.app), false); // 이미 앱 안
  assert.equal(show(UA.android), false);
  assert.equal(show(UA.mac), false);
  assert.equal(show(UA.safari, true), false); // 닫았음
});

test('숫자가 아닌 ID 는 없는 것으로 본다', () => {
  for (const id of ['', ' ', 'abc', '12a', '"><script>', undefined, null, 123]) {
    assert.equal(showInstallNotice({ appStoreId: id, env: detectEnv(UA.safari), closed: false }), false, String(id));
    assert.equal(withSmartBanner('<head></head>', id), '<head></head>', String(id));
  }
});

test('ID 가 있으면 스마트 앱 배너 meta 를 head 안에 한 번 넣는다', () => {
  const out = withSmartBanner('<html><head>\n<title>x</title>\n</head><body></body></html>', ID);
  assert.equal(out.match(/apple-itunes-app/g).length, 1);
  assert.match(out, /<meta name="apple-itunes-app" content="app-id=1234567890">\n<\/head>/);
  assert.throws(() => withSmartBanner('<html></html>', ID));
  assert.equal(appStoreUrl(ID), 'https://apps.apple.com/app/id1234567890');
});

test('닫은 표시는 localStorage 에 남고, 저장소가 막혀도 예외가 없다', () => {
  const map = new Map();
  const storage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
  assert.equal(loadNoticeClosed(storage), false);
  saveNoticeClosed(storage);
  assert.equal(map.get(NOTICE_CLOSED_KEY), '1');
  assert.equal(loadNoticeClosed(storage), true);

  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(loadNoticeClosed(blocked), false);
  assert.doesNotThrow(() => saveNoticeClosed(blocked));
  assert.equal(loadNoticeClosed(undefined), false);
  assert.doesNotThrow(() => saveNoticeClosed(undefined));
});
