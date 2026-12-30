import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from '../tools/load.mjs';

const { WiBi, WiBiCore: C } = load();
const example = n => JSON.parse(fs.readFileSync(new URL(`../examples/${n}.json`, import.meta.url), 'utf8'));
const page = (r, p) => r.site.find(f => f.path === p).data;

test('both examples build with a full score', async () => {
  for (const n of ['boulangerie', 'portfolio']) {
    const r = await WiBi.build(example(n));
    assert.deepEqual(r.checks.filter(c => !c.ok), []);
    assert.equal(r.score, 100);
    assert.equal(r.zip[0], 0x50);
  }
});

test('required fields block the build', async () => {
  await assert.rejects(WiBi.build({}), e => e.errors.some(x => x.field === 'name'));
  assert.ok(C.validate({ ...example('boulangerie'), siren: '12' }).some(e => e.code === 'siren'));
  assert.ok(C.validate({ ...example('boulangerie'), socials: 'javascript:alert(1)' }).some(e => e.field === 'socials'));
});

test('user text is escaped everywhere', async () => {
  const x = '"><script>alert(1)</script>';
  const r = await WiBi.build({ ...example('boulangerie'), name: x, tagline: x, about: x, services: x, hours: x, owner: x });
  for (const f of r.files.filter(f => f.path.endsWith('.html'))) assert.ok(!f.data.includes('<script>alert'), f.path);
});

test('every theme and accent stays readable', () => {
  for (const t of Object.values(C.THEMES)) for (const a of ['#ffff00', '#000000', '#ffffff', '#777777', t.accent]) {
    const c = C.readable(a, t);
    assert.ok(C.contrast(c, t.bg) >= 4.5 && C.contrast(c, t.bg2) >= 4.5, `${a} on ${t.bg}`);
  }
});

test('GitHub Pages warns a business', async () => {
  const r = await WiBi.build({ ...example('boulangerie'), host: 'github' });
  assert.ok(r.warnings.some(w => w.code === 'gh-commercial'));
  assert.ok(page(r, 'mentions-legales.html').includes('GitHub, Inc.'));
});

test('images: raster only, EXIF removed', async () => {
  const jpg = new Uint8Array([255,216, 255,225,0,10, 69,120,105,102,0,0,1,2, 255,218,0,2, 255,217]);
  const r = await WiBi.build({ ...example('boulangerie'), images: [{ name: 'a.jpg', data: jpg }, { name: 'b.svg', data: new TextEncoder().encode('<svg/>') }] });
  const photos = r.site.filter(f => f.path.includes('photo-'));
  assert.equal(photos.length, 1);
  assert.ok(!Buffer.from(photos[0].data).includes('Exif'));
});

test('every template builds with a full score, both languages, with and without photos', async () => {
  const png = await C.png(64, 40, '#336699', '#000000');
  for (const t of globalThis.WiBiTemplates.LIST) for (const siteLang of ['fr', 'en']) for (const images of [[], [{ name: 'a.png', data: png }, { name: 'b.png', data: png }]]) {
    const r = await WiBi.build({ ...example('boulangerie'), template: t.id, siteLang, images });
    assert.deepEqual(r.checks.filter(c => !c.ok), [], `${t.id} ${siteLang} ${images.length}`);
    const css = page(r, 'assets/css/style.css');
    assert.ok(!css.includes('__HERO__') && !css.includes('../assets/img/'), t.id);
    for (const m of css.matchAll(/url\("\.\.\/img\/([^"]+)"\)/g)) assert.ok(r.site.some(f => f.path === `assets/img/${m[1]}`), `${t.id}: ${m[1]}`);
  }
});

test('motion can be switched off', async () => {
  const r = await WiBi.build({ ...example('boulangerie'), template: 'signal', motion: 'off' });
  assert.ok(!r.site.some(f => f.path.endsWith('fx.js')));
  assert.ok(!page(r, 'index.html').includes('data-fx'));
});

test('templates escape user text too', async () => {
  const x = '"><script>alert(1)</script>';
  for (const t of globalThis.WiBiTemplates.LIST) {
    const r = await WiBi.build({ ...example('boulangerie'), template: t.id, name: x, tagline: x, about: x, services: `${x}|${x}|${x}`, hours: x, city: x, email: 'a@b.fr' });
    for (const f of r.site.filter(f => f.path.endsWith('.html'))) assert.ok(!f.data.includes('<script>alert'), `${t.id} ${f.path}`);
  }
});

const bytes = s => [...Buffer.from(s, 'latin1')];
test('photo metadata is removed from JPEG, PNG and WebP; damaged files are refused', () => {
  const tiff = [77,77,0,42,0,0,0,8,0,1,1,18,0,3,0,0,0,1,0,6,0,0,0,0,0,0];
  const app1 = [0xff,0xe1,0,2 + 6 + tiff.length + 6, ...bytes('Exif\0\0'), ...tiff, ...bytes('SECRET')];
  const jpg = new Uint8Array([0xff,0xd8, ...app1, 0xff,0xda,0,4,1,1, 9,9,0xff,0x00,9, 0xff,0xd9, ...bytes('SECRET-VIDEO')]);
  const j = C.cleanPhoto(jpg, 'jpg');
  assert.ok(!Buffer.from(j).includes('SECRET') && Buffer.from(j).includes('Exif'));
  const chunk = (t, d) => [0,0,0,d.length, ...bytes(t), ...d, 0,0,0,0];
  const png = new Uint8Array([137,80,78,71,13,10,26,10, ...chunk('tEXt', bytes('SECRET')), ...chunk('IEND', []), ...bytes('SECRET')]);
  assert.ok(!Buffer.from(C.cleanPhoto(png, 'png')).includes('SECRET'));
  const le = n => [n & 255, n >> 8 & 255, 0, 0];
  const rc = (t, d) => [...bytes(t), ...le(d.length), ...d, ...(d.length & 1 ? [0] : [])];
  const body = [...bytes('WEBP'), ...rc('VP8X', [0x0c,0,0,0,0,0,0,0,0,0]), ...rc('EXIF', bytes('SECRET!')), ...rc('XMP ', bytes('SECRET'))];
  const w = C.cleanPhoto(new Uint8Array([...bytes('RIFF'), ...le(body.length), ...body]), 'webp');
  assert.ok(!Buffer.from(w).includes('SECRET') && w[20] === 0);
  assert.equal(C.cleanPhoto(new Uint8Array([0xff,0xd8,1,2,3]), 'jpg'), null);
});

test('built sites pass the accessibility checks and GateKeep3r', async () => {
  for (const url of ['', 'https://example.org']) {
    const r = await WiBi.build({ ...example('boulangerie'), socials: 'https://example.org/page', url });
    assert.deepEqual(r.checks.filter(c => !c.ok), []);
    assert.match(page(r, '_headers'), /Strict-Transport-Security/);
  }
});
