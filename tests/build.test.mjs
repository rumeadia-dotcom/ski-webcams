import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

test('배포용 빌드', async (t) => {
  execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, stdio: 'pipe' });
  const html = readFileSync(path.join(dist, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/(?:href|src)="(assets\/[^"]+)"/g)].map((m) => m[1]);

  await t.test('첫 화면이 식별값이 붙은 파일 4개를 가리키고, 모두 실제로 있다', () => {
    assert.equal(refs.length, 4);
    for (const ref of refs) {
      assert.match(ref, /^assets\/[\w-]+\.[\w-]{8,}\.(js|css|png)$/, ref);
      assert.ok(existsSync(path.join(dist, ref)), ref);
    }
    assert.doesNotMatch(html, /\?v=\d+/);
    assert.doesNotMatch(html, /"(js|css)\//);
  });

  await t.test('자바스크립트는 파일 하나로 합쳐지고, 맨 위 그림 세 장이 실제로 있다', () => {
    const scripts = readdirSync(path.join(dist, 'assets')).filter((f) => /^app\..+\.js$/.test(f));
    assert.equal(scripts.length, 1);
    const code = readFileSync(path.join(dist, 'assets', scripts[0]), 'utf8');
    assert.doesNotMatch(code, /from\s*["']\.\//); // 남은 상대 경로 가져오기가 없어야 한다
    assert.ok(code.includes('img/mood-'), '맨 위 그림 경로');
    for (const mood of ['cold', 'happy', 'hot']) assert.ok(existsSync(path.join(dist, 'img', `mood-${mood}.png`)), mood);
    assert.ok(code.includes('/api/weather'));
    assert.ok(code.includes('live.yongpyong.co.kr'));
  });

  await t.test('통계 페이지도 식별값이 붙은 파일을 가리키고 검색에 노출되지 않는다', () => {
    const stats = readFileSync(path.join(dist, 'stats.html'), 'utf8');
    const statsRefs = [...stats.matchAll(/(?:href|src)="(assets\/[^"]+)"/g)].map((m) => m[1]);
    assert.equal(statsRefs.length, 3);
    for (const ref of statsRefs) assert.ok(existsSync(path.join(dist, ref)), ref);
    assert.match(stats, /name="robots" content="noindex/);
    assert.doesNotMatch(html, /stats/); // 사이트 첫 화면에서 통계 페이지로 가는 링크는 없다
  });

  await t.test('홈 화면 추가용 앱 정보와 아이콘이 함께 나간다', () => {
    assert.match(html, /rel="manifest" href="manifest\.webmanifest"/);
    const manifest = JSON.parse(readFileSync(path.join(dist, 'manifest.webmanifest'), 'utf8'));
    assert.equal(manifest.display, 'standalone');
    assert.ok(manifest.icons.some((i) => i.sizes === '192x192'));
    assert.ok(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
    for (const i of manifest.icons) assert.ok(existsSync(path.join(dist, i.src)), i.src);
  });

  await t.test('스키장마다 공유 미리보기 페이지가 있고 미리보기 그림이 실제로 있다', () => {
    const pages = readdirSync(path.join(dist, 'r'));
    assert.equal(pages.length, 25);
    const page = readFileSync(path.join(dist, 'r', 'yongpyong.html'), 'utf8');
    assert.match(page, /og:title" content="[^"]*용평[^"]*"/);
    assert.match(page, /#\/resort\/yongpyong/);
    const image = /og:image" content="https:\/\/ski-webcams\.vercel\.app\/([^"]+)"/.exec(html)[1];
    assert.ok(existsSync(path.join(dist, image)), image);
  });

  await t.test('같은 내용이면 같은 파일 이름이 나온다', () => {
    const before = readdirSync(path.join(dist, 'assets')).sort();
    execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, stdio: 'pipe' });
    assert.deepEqual(readdirSync(path.join(dist, 'assets')).sort(), before);
  });

  await t.test('앱이 받는 스키장 목록이 있다', () => {
    const data = JSON.parse(readFileSync(path.join(dist, 'app', 'resorts.json'), 'utf8'));
    assert.equal(data.version, 1);
    assert.ok(data.resorts.length > 0);
  });

  await t.test('개인정보 처리방침 페이지가 /privacy 로 나갈 파일로 있고, 사이트 화면이 그 주소로 링크한다', () => {
    const page = readFileSync(path.join(dist, 'privacy.html'), 'utf8');
    const pageRefs = [...page.matchAll(/(?:href|src)="(assets\/[^"]+)"/g)].map((m) => m[1]);
    assert.equal(pageRefs.length, 2); // 아이콘, 스타일
    for (const ref of pageRefs) assert.ok(existsSync(path.join(dist, ref)), ref);
    assert.doesNotMatch(page, /\?v=\d+/);
    assert.match(page, /<h1>개인정보 처리방침<\/h1>/);
    assert.match(page, /mailto:rumeadia@gmail\.com/);
    assert.match(page, /Google Analytics/);
    assert.match(page, /위치 권한을 요청하지 않/);
    assert.match(page, /IP 주소로 추정한 대략적인 지역/); // GA 가 IP 로 대략적인 지역을 추정한다는 사실을 숨기지 않는다
    assert.doesNotMatch(page, /<script/); // 처리방침 화면은 통계를 보내지 않는다
    const scripts = readdirSync(path.join(dist, 'assets')).filter((f) => /^app\..+\.js$/.test(f));
    assert.ok(readFileSync(path.join(dist, 'assets', scripts[0]), 'utf8').includes('"/privacy"'));
    const vercel = JSON.parse(readFileSync(path.join(root, 'vercel.json'), 'utf8'));
    assert.equal(vercel.cleanUrls, true); // privacy.html → /privacy
  });

  await t.test('유니버설 링크 확인 파일이 확장자 없이 있고, JSON 형식 헤더로 나간다', () => {
    const file = path.join(dist, '.well-known', 'apple-app-site-association');
    const aasa = JSON.parse(readFileSync(file, 'utf8'));
    assert.deepEqual(aasa.applinks.details[0].appIDs, ['ACYT69ZGU3.com.jhan.JJWebcam']);
    assert.deepEqual(aasa.applinks.details[0].components.map((c) => c['/']), ['/r/*']);
    const vercel = JSON.parse(readFileSync(path.join(root, 'vercel.json'), 'utf8'));
    const rule = vercel.headers.find((x) => x.source === '/.well-known/apple-app-site-association');
    assert.deepEqual(rule?.headers, [{ key: 'Content-Type', value: 'application/json' }]);
  });

  await t.test('App Store ID 가 없는 지금은 스마트 앱 배너가 없다', () => {
    assert.doesNotMatch(html, /apple-itunes-app/);
  });
});
