import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../tools/load.mjs';

const V = load();
const say = (t, l) => V.phonemize(t, l).map(x => x.p).filter(p => p !== '_').join(' ');
// A test "speaker" made by the rule synthesiser: no recording is stored in the repo.
const speaker = (text, f0) => ({ samples: V.speak(null, text, { lang: 'fr', f0 }).samples, sr: V.SR, text, lang: 'fr' });
const TEXT = 'Le petit chat dort sur la grande chaise bleue du salon, devant la fenêtre.';

test('French pronunciation', () => {
  assert.equal(say('bonjour', 'fr'), 'b o~ Z u R');
  assert.equal(say('les amis', 'fr'), 'l e z a m i');
  assert.equal(say('oiseau', 'fr'), 'w a z o');
  assert.equal(say('21', 'fr'), say('vingt et un', 'fr'));
});

test('English pronunciation uses the dictionary', () => {
  assert.equal(say('hello world', 'en'), 'h @ l oU w 3r l d');
});

test('cloning follows the pitch of the reference', () => {
  for (const f0 of [100, 210]) {
    const p = V.clone([speaker(TEXT, f0)]);
    assert.ok(Math.abs(p.f0 - f0) / f0 < .12, `${p.f0} vs ${f0}`);
  }
});

test('short reference → shaped synthesiser; recordings on request', () => {
  const p = V.clone([speaker(TEXT, 130)]);
  const auto = V.speak(p, 'La grande fenêtre du salon.');
  assert.equal(auto.mode, 'synth');
  assert.equal(auto.coverage.synthetic, 1);
  const real = V.speak(p, 'La grande fenêtre du salon.', { mode: 'record' });
  assert.equal(real.mode, 'record');
  assert.ok(real.coverage.synthetic < .2);
  for (const r of [auto, real]) assert.ok(r.samples.every(v => Number.isFinite(v) && Math.abs(v) <= 1));
});

test('a voice file round-trips', () => {
  const p = V.clone([speaker(TEXT, 120)]);
  const q = V.load(V.save(p));
  assert.equal(q.clips[0].samples.length, p.clips[0].samples.length);
  assert.throws(() => V.load('{"format":"other"}'), /voic3r/);
});

test('speed and WAV reading', () => {
  const fast = V.speak(null, TEXT, { lang: 'fr', speed: 1.4 }), slow = V.speak(null, TEXT, { lang: 'fr', speed: .7 });
  assert.ok(slow.samples.length > fast.samples.length * 1.5);
  const back = V.dsp.readWav(V.dsp.wav(fast.samples));
  assert.equal(back.sr, V.SR);
  assert.equal(back.samples.length, fast.samples.length);
});
