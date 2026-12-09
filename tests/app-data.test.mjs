import test from 'node:test';
import assert from 'node:assert/strict';
import { RESORTS, isJapan } from '../js/data.js';
import { weatherPoints } from '../js/weather.js';
import { buildAppResorts } from '../scripts/app-data.mjs';

test('목록 JSON 모양', () => {
  const out = buildAppResorts(RESORTS);
  assert.equal(out.version, 1);
  assert.equal(out.resorts.length, RESORTS.length);
  const yp = out.resorts.find((r) => r.id === 'yongpyong');
  assert.deepEqual(yp, { id: 'yongpyong', name: '모나용평', country: 'kr', navi: true, drive: { lat: 37.64433, lon: 128.67927 }, slopes: ['yongpyong'] });
  const niseko = out.resorts.find((r) => r.id === 'niseko');
  assert.equal(niseko.country, 'jp');
  assert.equal(niseko.navi, false);
  assert.equal(niseko.drive, null);
});

test('날씨 지점 순서가 웹과 같다', () => {
  const out = buildAppResorts(RESORTS);
  assert.deepEqual(out.weatherPoints, weatherPoints(RESORTS).map(({ id, level }) => ({ id, level })));
});

test('국내 스키장은 모두 차로 도착하는 지점이 따로 있다', () => {
  for (const r of RESORTS.filter((x) => !isJapan(x))) assert.ok(r.drive, r.id);
});
