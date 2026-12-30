import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inflateSync } from 'node:zlib';
import { run, ROLES } from '../src/engine.js';
import { EXAMPLE, normalize } from '../src/brief.js';
import { preflight, validBundleId } from '../src/rules.js';
import { APP_WORDS } from '../src/strings.js';
import { parseScreens, compile, screenErrors, STARTERS } from '../src/records.js';
import { codeProblems, CODE_LIMITS, CODE_SAMPLE } from '../src/custom.js';
import { kt } from '../src/android.js';
import { sw } from '../src/ios.js';

const full = { ...EXAMPLE, privacyUrl: 'https://atelier-rivet.fr/privacy', supportUrl: 'https://atelier-rivet.fr/support' };
const get = (r, p) => r.files.find((f) => f.path === p)?.data;
const today = '2026-12-30';

test('full brief: eight roles in order, both projects, ready', async () => {
  const r = await run(full, { today });
  assert.equal(r.status, 'ready');
  assert.deepEqual(r.log.map((s) => s.id), ROLES.map((x) => x[0]));
  for (const p of ['android/app/build.gradle.kts', 'android/gradlew', 'ios/StoreApp.xcodeproj/project.pbxproj', 'ios/StoreApp/PrivacyInfo.xcprivacy', 'store/privacy-policy.html', 'HOW-TO-FINALIZE.md', '.github/workflows/build.yml']) assert.ok(get(r, p), p);
  assert.match(get(r, 'android/app/build.gradle.kts'), /targetSdk = 36/);
  assert.equal(r.files.find((f) => f.path === 'android/gradlew').exec, true);
  assert.ok(r.pack().length > 50000);
});

test('missing public pages: built but on hold', async () => {
  const r = await run(EXAMPLE, { today });
  assert.equal(r.status, 'hold');
  assert.deepEqual(r.checks.filter((c) => c.level === 'hold').map((c) => c.id).sort(), ['privacy-url', 'support-url']);
});

test('invalid name, app ID or e-mail stops the line', async () => {
  const r = await run({ ...full, bundleId: 'com.example.app', email: 'nope' }, { today });
  assert.equal(r.status, 'stop');
  assert.equal(r.files.length, 0);
  assert.equal(validBundleId('fr.class.app'), false);
  assert.equal(validBundleId('fr.my_shop.app'), false);
  assert.equal(validBundleId('fr.monshop.app'), true);
});

test('one platform only, French note', async () => {
  const r = await run({ ...full, lang: 'fr', platforms: ['android'], modules: [] }, { today });
  assert.ok(!r.files.some((f) => f.path.startsWith('ios/')));
  assert.ok(get(r, 'A-LIRE-FINALISER.md').includes('Google Play'));
  assert.ok(r.checks.some((c) => c.id === 'minimum-function' && c.level === 'warn'));
});

test('personal and organisation accounts differ; old rules are flagged', () => {
  const ids = (b, d = today) => preflight(normalize(b), d).map((c) => c.id);
  assert.ok(ids(full).includes('closed-test'));
  assert.ok(!ids({ ...full, account: 'organization' }).includes('closed-test'));
  assert.ok(ids(full, '2027-05-01').includes('sdk-2027'));
  assert.ok(ids(full, '2027-05-01').includes('rules-age'));
});

test('user text cannot break out of source strings', () => {
  assert.equal(kt('a"$b\\'), '"a\\"\\$b\\\\"');
  assert.equal(sw('a"\\(b)'), '"a\\"\\\\(b)"');
});

test('icons are valid PNG with the size the stores ask', async () => {
  const r = await run(full, { today });
  for (const [path, w, h, type] of [['store/graphics/play-icon-512.png', 512, 512, 6], ['store/graphics/feature-graphic-1024x500.png', 1024, 500, 2], ['store/graphics/appstore-icon-1024.png', 1024, 1024, 2]]) {
    const d = Buffer.from(get(r, path));
    assert.deepEqual([d.readUInt32BE(16), d.readUInt32BE(20), d[25]], [w, h, type], path);
    assert.equal(inflateSync(d.subarray(41, 41 + d.readUInt32BE(33))).length, h * (w * (type === 6 ? 4 : 3) + 1));
  }
});

test('own screens: text becomes a data model, mistakes stop the line', async () => {
  const s = parseScreens('# Jobs\nClient*: text\nHours: number\nRate: money\nTotal: = -(Hours + 1) * Rate\nState: choice(A, B)');
  assert.deepEqual(s[0].fields.map((f) => f.type), ['TEXT', 'NUMBER', 'MONEY', 'CALC', 'CHOICE']);
  assert.deepEqual(compile(s[0].fields[3].formula, s[0].fields, 3), ['f1', 'n1', '+', 'neg', 'f2', '*']);
  assert.equal(compile('Client * 2', s[0].fields, 3), null);
  assert.equal(compile('Total + 1', s[0].fields, 3), null);
  assert.equal(compile('(Hours', s[0].fields, 3), null);
  for (const starter of STARTERS) for (const text of starter.slice(2)) assert.deepEqual(screenErrors(parseScreens(text)), [], starter[0]);
  const r = await run({ ...full, screens: '# Jobs\nX: rainbow' }, { today });
  assert.equal(r.status, 'stop');
});

test('own screens reach the Android app, and iOS says it does not have them', async () => {
  const r = await run(full, { today, acceptCustom: true });
  const plain = await run({ ...full, screens: '# Jobs\nClient: text' }, { today });
  assert.ok(get(plain, 'android/app/src/main/java/fr/atelierrivet/app/RecordScreens.kt'));
  assert.ok(plain.checks.some((c) => c.id === 'android-only'));
  assert.ok(r.ok);
  const none = await run({ ...full, screens: [] }, { today });
  assert.ok(!none.files.some((f) => /Record|Work\.kt/.test(f.path)));
});

test('own code needs consent, stays within the limits and passes the guard', async () => {
  const brief = { ...full, custom: [{ title: 'Tip', code: CODE_SAMPLE }] };
  assert.equal((await run(brief, { today })).status, 'stop');
  const r = await run(brief, { today, acceptCustom: true });
  assert.equal(r.status, 'ready');
  assert.match(get(r, 'android/app/src/main/java/fr/atelierrivet/app/custom1/Custom1.kt'), /package fr\.atelierrivet\.app\.custom1/);
  const screen = (body, head = '') => `${head}@Composable\nfun T() {\n${body}\n}`;
  for (const code of [screen('Runtime.getRuntime()'), screen('val u = java . net . URL("x")'), screen('kotlin.system.exitProcess(0)'), screen('val c = LocalContext.current'), screen('', 'import java.io.File\n'),
    screen('val a = "\u202E"'), screen('//' + 'x'.repeat(CODE_LIMITS.width)), screen('val a = 1\n'.repeat(CODE_LIMITS.lines)), 'fun nothing() = 1']) assert.ok(codeProblems(code).length, code.slice(0, 60));
  const four = Array.from({ length: CODE_LIMITS.blocks + 1 }, () => ({ title: 'x', code: CODE_SAMPLE }));
  assert.equal((await run({ ...full, custom: four }, { today, acceptCustom: true })).status, 'stop');
});

test('brief used by the examples stays readable', () => {
  for (const f of ['../examples/brief.json', './hard.brief.json']) assert.ok(normalize(JSON.parse(fs.readFileSync(new URL(f, import.meta.url)))).appName);
});

test('app words are legal identifiers in Swift and Kotlin', () => {
  const reserved = new Set('as associatedtype break case catch class continue default defer deinit do else enum extension fallthrough false fileprivate for func guard if import in init inout internal is let nil open operator private protocol public repeat rethrows return self static struct subscript super switch throw throws true try typealias var where while'.split(' '));
  for (const words of Object.values(APP_WORDS)) for (const key of Object.keys(words)) assert.ok(!reserved.has(key), key);
});
