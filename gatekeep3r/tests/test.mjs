import test from 'node:test';
import assert from 'node:assert/strict';
import { audit, safeRelease, seal, verify } from '../src/engine.js';
import { inspectMedia, stripMedia } from '../src/meta.js';
import { zip, unzip, safePath } from '../src/zip.js';
import { reportHtml } from '../src/report.js';
import { liveCheck, hostOf, PROOF } from '../src/live.js';
import { runPatrol, patrolBody, patrolHtml } from '../src/patrol.js';
import { plan, dayStatus, isDue, ics } from '../src/calendar.js';
import { STEPS, makeIdentity, guard, checkSeal, checkLedger, openVault } from '../src/vault.js';

const enc = new TextEncoder();
const f = (path, data) => ({ path, data: typeof data === 'string' ? enc.encode(data) : data });
const rules = (r) => r.findings.map((x) => x.rule);
// Fake values are assembled at run time so that no key-shaped text sits in the repository.
const FAKE = 'AKIA' + 'Q'.repeat(16);
// JPEG with an EXIF block holding a GPS pointer and a rotation of 6
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0, 46, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 2, 0x88, 0x25, 0, 4, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0, 0xff, 0xda, 0, 2, 0xff, 0xd9]);

test('secrets are found, masked, never echoed', () => {
  const r = audit([f('site/index.html', `<p></p>\n<script>const k="${FAKE}"</script>`)], { today: '2026-12-30' });
  assert.equal(r.gate, 'closed');
  assert.ok(rules(r).includes('key-cloud'));
  assert.ok(!JSON.stringify(r).includes(FAKE) && !reportHtml(r).includes(FAKE));
});

test('placeholders and ordinary code stay quiet', () => {
  const r = audit([f('a.js', 'const password = "changeme"; el.innerHTML = "<b>ok</b>"; re.exec("a" + b); const x = { apiKey: "your_api_key_here" };')]);
  assert.deepEqual(rules(r), []);
  assert.equal(r.gate, 'open');
});

test('public folder, private files and contact lists', () => {
  const list = Array.from({ length: 6 }, (_, i) => `p${i}@example.org`).join('\n');
  const r = audit([f('wibi.config.json', '{}'), f('site/index.html', '<h1>a</h1>'), f('site/clients.csv', list), f('site/.env', 'A=1')], { today: '2026-12-30' });
  assert.equal(r.root, 'site/');
  for (const x of ['file-home', 'file-private', 'pii-list', 'web-csp', 'web-headers', 'web-sectxt']) assert.ok(rules(r).includes(x), x);
  assert.deepEqual(r.bots, ['WiBi']);
});

test('web, code and supply chain checks', () => {
  const r = audit([
    f('index.html', '<script src="http://cdn.example/x.js"></script><form><input type="password"></form>'),
    f('a.js', 'eval(x); db.q("SELECT * FROM u WHERE id=" + id); exec(`rm ${x}`); addEventListener("message", h)'),
    f('package.json', '{"dependencies":{"a":"*"},"scripts":{"postinstall":"node x"}}'),
    f('.github/workflows/c.yml', 'on: pull_request_target\n- uses: someone/thing@v1'),
  ]);
  for (const x of ['web-http', 'web-sri', 'web-pwget', 'code-eval', 'code-sql', 'code-shell', 'code-origin', 'sup-unpinned', 'sup-lock', 'sup-hook', 'sup-action', 'sup-ci']) assert.ok(rules(r).includes(x), x);
});

test('location is found and removed, rotation is kept', () => {
  assert.equal(inspectMedia('a.jpg', jpeg).gps, true);
  const clean = stripMedia('a.jpg', jpeg);
  assert.deepEqual(inspectMedia('a.jpg', clean), { gps: false, meta: true, orientation: 6 });
});

test('safe release drops private files and reopens the gate', () => {
  const files = [f('site/index.html', '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'"><h1>a</h1>'), f('site/.env', 'A=1'), f('site/p.jpg', jpeg), f('notes.txt', 'home')];
  const rel = safeRelease(files, audit(files, { today: '2026-12-30' }));
  assert.equal(rel.blocked, false);
  assert.deepEqual(rel.files.map((x) => x.path).sort(), ['_headers', 'index.html', 'p.jpg']);
  assert.equal(inspectMedia('p.jpg', rel.files.find((x) => x.path === 'p.jpg').data).gps, false);
  assert.equal(files[2].data, jpeg);
});

test('safe release is refused while a secret remains', () => {
  const files = [f('index.html', `<p>${FAKE}</p>`)];
  assert.equal(safeRelease(files, audit(files)).blocked, true);
});

test('seal detects every change', async () => {
  const a = [f('a', '1'), f('b', '2')], m = await seal(a, '2026-12-30');
  assert.equal((await verify(a, m)).intact, true);
  assert.deepEqual(await verify([f('a', 'x'), f('c', '3')], m), { changed: ['a'], added: ['c'], removed: ['b'], intact: false });
});

test('zip round trip and path safety', async () => {
  const { files } = await unzip(zip([{ path: 'd/a.txt', data: 'hello' }]));
  assert.equal(new TextDecoder().decode(files[0].data), 'hello');
  assert.equal(safePath('../x'), null);
  assert.equal((await unzip(zip([{ path: '../evil', data: 'x' }]))).files.length, 0);
});

test('report escapes file names', () => {
  const html = reportHtml(audit([f('<img src=x>.js', 'eval(a)')]), 'fr');
  assert.ok(!html.includes('<img src=x>'));
});

test('live check refuses a site that did not publish the token', async () => {
  const asked = [];
  const fetcher = async (u) => { asked.push(u); return new Response('other', { status: 200 }); };
  await assert.rejects(liveCheck('example.com', 'abc', { fetcher, cert: async () => 90 }), /ownership/);
  assert.deepEqual(asked, [`https://example.com${PROOF}`]);
  assert.throws(() => hostOf('127.0.0.1'));
  assert.throws(() => hostOf('localhost'));
});

test('live check on an owned site', async () => {
  const fetcher = async (u) => {
    if (u.endsWith(PROOF)) return new Response('abc\n');
    if (u.startsWith('http://')) return new Response(null, { status: 301, headers: { location: 'https://example.com/' } });
    if (u.endsWith('/.env')) return new Response('TOKEN=1');
    return new Response('', { status: u.endsWith('/') ? 200 : 404 });
  };
  const r = await liveCheck('example.com', 'abc', { fetcher, cert: async () => 90 });
  assert.ok(r.findings.some((x) => x.proof === '/.env' && x.severity === 'critical'));
});

test('patrol levels, comparison with the last seal, escaped report', async () => {
  const now = new Date(2026, 11, 30, 10, 0);
  const clean = [f('a.txt', 'hello')];
  const first = await runPatrol(clean, { now, name: 'x' });
  assert.equal(first.level, 'secured');
  assert.equal(first.changes, null);
  const second = await runPatrol([f('a.txt', 'changed'), f('<b>.js', 'eval(a)')], { previous: first, now, name: 'x' });
  assert.equal(second.level, 'watch');
  assert.deepEqual(second.changes.changed, ['a.txt']);
  const html = patrolHtml(second, 'fr');
  assert.ok(html.includes('MTBots GateKeep3r') && !html.includes('<b>.js'));
  assert.equal((await runPatrol([f('a.txt', FAKE)], { now })).level, 'danger');
  await assert.rejects(runPatrol([], { now }), /nothing/);
});

test('a secured patrol shows no red or orange', async () => {
  const body = patrolBody(await runPatrol([f('a.txt', 'ok')]), 'en');
  assert.ok(body.includes('lv-secured') && !/#ff3b30|#ff6a1f|#ffab00/.test(body));
});

test('one patrol a day, 30 days, calendar file', () => {
  const today = '2026-12-30';
  assert.equal(plan(today).length, 30);
  assert.equal(plan(today)[2], '2027-01-01');
  const at = (h) => new Date(2026, 11, 30, h, 0);
  assert.equal(isDue(at(8), '09:00'), false);
  assert.equal(isDue(at(10), '09:00'), true);
  assert.equal(isDue(at(10), '09:00', [{ day: today }]), false);
  assert.equal(isDue(at(10), '09:00', [], [today]), false);
  assert.equal(dayStatus('2026-12-29', { today, since: '2026-12-28' }), 'missed');
  const cal = ics(plan(today), '07:30');
  assert.equal(cal.match(/BEGIN:VEVENT/g).length, 30);
  assert.ok(cal.includes('DTSTART:20261230T073000\r\n') && cal.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
});

test('sealed vault: fail closed, signed, encrypted, restorable, tamper evident', async () => {
  const pass = 'test-only ' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  await assert.rejects(makeIdentity('short'), /short/);
  const id = await makeIdentity(pass);
  const files = [f('a.txt', 'asset-one'), f('dir/b.txt', 'asset-two')];
  assert.equal((await guard(files, { identity: id, pass: pass + 'x' })).sealed, false);
  assert.equal((await guard(files, { identity: id, pass, skipped: 1 })).sealed, false);
  assert.equal((await guard([f('a.js', FAKE)], { identity: id, pass })).sealed, false);
  const one = await guard(files, { identity: id, pass });
  assert.equal(one.sealed, true);
  assert.equal(one.stages.length, STEPS.length);
  assert.ok(!Buffer.from(one.vault).includes('asset-one'));
  assert.equal((await openVault(one.vault, pass)).length, 2);
  const bad = one.vault.slice(); bad[bad.length - 1] ^= 1;
  await assert.rejects(openVault(bad, pass), /altered/);
  assert.equal((await checkSeal(files, one.certificate, id.fingerprint)).trusted, true);
  assert.equal((await checkSeal(files, one.certificate)).trusted, false);
  assert.equal((await checkSeal([f('a.txt', 'x'), files[1]], one.certificate, id.fingerprint)).trusted, false);
  const forged = structuredClone(one.certificate); forged.body.score = 1;
  assert.equal((await checkSeal(files, forged, id.fingerprint)).signedBy, 'invalid');
  const other = await makeIdentity(pass);
  const theirs = await guard(files, { identity: other, pass });
  assert.equal((await checkSeal(files, theirs.certificate, id.fingerprint)).signedBy, 'other');
  const two = await guard(files, { identity: id, pass, previous: one.certificate });
  assert.equal((await checkLedger([one.certificate, two.certificate], id.fingerprint)).ok, true);
  assert.equal((await checkLedger([two.certificate], id.fingerprint)).ok, false);
});
