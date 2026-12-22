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
