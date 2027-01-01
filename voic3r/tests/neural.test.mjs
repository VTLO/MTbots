import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as N from '../tools/neural.mjs';

test('text is cleaned and cut into readable pieces', () => {
  assert.equal(N.TTS.clean('Bonjour 👋 à tous'), 'Bonjour à tous.'.normalize('NFKD'));
  const long = 'Une phrase assez courte. '.repeat(40) + '\n\nM. Durand arrive.';
  const parts = N.TTS.chunks(long);
  assert.ok(parts.length > 3 && parts.every(p => p.text.length <= 300));
  assert.equal(parts.at(-1).text, 'M. Durand arrive.');
  assert.ok(N.TTS.chunks('mot '.repeat(400)).every(p => p.text.length <= 300));
});

test('every model file is pinned to a revision, a size and a SHA-256', () => {
  for (const pack of Object.values(N.PACKS)) {
    assert.match(pack.base, /\/resolve\/[0-9a-f]{40}\/$/);
    for (const [, bytes, hash] of pack.files) { assert.ok(bytes > 0); assert.match(hash, /^[0-9a-f]{64}$/); }
  }
});

test('a silent recording is not turned into words', async () => {
  const stt = N.STT.create(null, { enc: null, dec: null, vocab: {}, gen: {} });
  assert.equal(await stt.transcribe(new Float32Array(16000), 16000, 'fr'), '');
});

test('the built page carries the runtime and asks for nothing but the pinned models', () => {
  const html = fs.readFileSync(new URL('../dist/Voic3r.html', import.meta.url), 'utf8');
  assert.ok(html.includes('Voic3rWasm') && html.includes('Voic3rNeural'));
  assert.ok(!/<script[^>]+src=/.test(html) && !/<link[^>]+href=["']http/.test(html));
});

const ready = N.installed('voices') && N.installed('dictation');
test('a natural voice reads a sentence that dictation writes back', { skip: !ready && 'models not downloaded' }, async () => {
  const a = await N.speak('Rendez-vous samedi matin au marché.', { lang: 'fr', voice: 'F1' });
  assert.ok(a.samples.length / a.sr > 1);
  assert.match((await N.transcribe(a.samples, a.sr, 'fr')).toLowerCase(), /samedi|matin|march/);
});
