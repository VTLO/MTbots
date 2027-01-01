/* Voic3r — dictation: Whisper speech-to-text run on this device. © VTLO · MIT. */
(function (root) {
'use strict';
const SR = 16000, NFFT = 400, HOP = 160, FRAMES = 3000, BINS = 201, MELS = 80;
const EOT = 50257, SOT = 50258, LANG = { en:50259, fr:50265 }, TRANSCRIBE = 50359, NOTIME = 50363, LAYERS = 6;

/* Slaney mel filter bank, as used to train Whisper. */
function filters() {
  const sp = 200 / 3, logStep = Math.log(6.4) / 27;
  const toMel = f => f < 1000 ? f / sp : 15 + Math.log(f / 1000) / logStep;
  const toHz = m => m < 15 ? m * sp : 1000 * Math.exp((m - 15) * logStep);
  const top = toMel(8000), hz = Array.from({ length:MELS + 2 }, (_, i) => toHz(top * i / (MELS + 1)));
  return Array.from({ length:MELS }, (_, m) => Float32Array.from({ length:BINS }, (_, k) => {
    const f = k * SR / NFFT, lo = (f - hz[m]) / (hz[m + 1] - hz[m]), hi = (hz[m + 2] - f) / (hz[m + 2] - hz[m + 1]);
    return Math.max(0, Math.min(lo, hi)) * 2 / (hz[m + 2] - hz[m]);
  }));
}
/* 30 s log-mel spectrogram, [80 × 3000]. */
function mel(x) {
  const bank = filters(), cos = new Float32Array(NFFT), sin = new Float32Array(NFFT), win = new Float32Array(NFFT);
  for (let i = 0; i < NFFT; i++) { cos[i] = Math.cos(2 * Math.PI * i / NFFT); sin[i] = Math.sin(2 * Math.PI * i / NFFT); win[i] = .5 - .5 * cos[i]; }
  const n = Math.min(x.length, FRAMES * HOP), at = i => { if (i < 0) i = -i; return i < n ? x[i] : 0; };
  const out = new Float32Array(MELS * FRAMES).fill(-10), frame = new Float32Array(NFFT), power = new Float32Array(BINS);
  let max = -10;
  for (let t = 0; t < FRAMES; t++) {
    const start = t * HOP - NFFT / 2; if (start >= n) break;
    for (let i = 0; i < NFFT; i++) frame[i] = at(start + i) * win[i];
    for (let k = 0; k < BINS; k++) { let re = 0, im = 0; for (let i = 0, p = 0; i < NFFT; i++, p = (p + k) % NFFT) { re += frame[i] * cos[p]; im -= frame[i] * sin[p]; } power[k] = re * re + im * im; }
    for (let m = 0; m < MELS; m++) { let s = 0; for (let k = 0; k < BINS; k++) s += bank[m][k] * power[k]; const v = Math.log10(Math.max(s, 1e-10)); out[m * FRAMES + t] = v; if (v > max) max = v; }
  }
  for (let i = 0; i < out.length; i++) out[i] = (Math.max(out[i], max - 8) + 4) / 4;
  return out;
}
function resample(x, sr) {
  if (sr === SR) return x;
  const r = sr / SR, out = new Float32Array(Math.floor(x.length / r));
  for (let i = 0; i < out.length; i++) {                  // box average, then linear: enough for speech
    const a = i * r, b = Math.min(x.length - 1, a + r); let s = 0, c = 0;
    for (let k = Math.ceil(a); k < b; k++) { s += x[k]; c++; }
    out[i] = c > 1 ? s / c : x[Math.floor(a)] + (x[Math.min(x.length - 1, Math.floor(a) + 1)] - x[Math.floor(a)]) * (a % 1);
  }
  return out;
}
/* GPT-2 byte alphabet, reversed. */
function byteMap() {
  const keep = []; for (const [a, b] of [[33, 126], [161, 172], [174, 255]]) for (let i = a; i <= b; i++) keep.push(i);
  const map = new Map(keep.map(b => [String.fromCharCode(b), b])); let n = 0;
  for (let b = 0; b < 256; b++) if (!keep.includes(b)) map.set(String.fromCharCode(256 + n++), b);
  return map;
}
function create(ort, { enc, dec, vocab, gen }) {
  const words = []; for (const [k, v] of Object.entries(vocab)) words[v] = k;
  const bytes = byteMap(), banned = gen.suppress_tokens || [], first = gen.begin_suppress_tokens || [220, EOT];
  async function window30(x, lang) {
    const { last_hidden_state } = await enc.run({ input_features:new ort.Tensor('float32', mel(x), [1, MELS, FRAMES]) });
    const ids = [SOT, LANG[lang] || LANG.en, TRANSCRIBE, NOTIME], out = [];
    const past = {};
    for (let l = 0; l < LAYERS; l++) for (const who of ['decoder', 'encoder']) for (const kv of ['key', 'value'])
      past[`${l}.${who}.${kv}`] = new ort.Tensor('float32', new Float32Array(0), [1, 8, 0, 64]);
    for (let step = 0; step < 220; step++) {
      const feed = step ? ids.slice(-1) : ids;
      const input = { input_ids:new ort.Tensor('int64', BigInt64Array.from(feed, BigInt), [1, feed.length]), encoder_hidden_states:last_hidden_state,
        use_cache_branch:new ort.Tensor('bool', Uint8Array.of(step ? 1 : 0), [1]) };
      for (const k in past) input['past_key_values.' + k] = past[k];
      const res = await dec.run(input);
      for (const k in past) if (!step || k.includes('.decoder.')) past[k] = res['present.' + k];   // the encoder part is computed once
      const [, len, size] = res.logits.dims, row = res.logits.data.subarray((len - 1) * size);
      for (const t of banned) row[t] = -Infinity;
      if (!step) for (const t of first) row[t] = -Infinity;
      let best = 0; for (let i = 1; i <= EOT; i++) if (row[i] > row[best]) best = i;
      if (best === EOT) break;
      ids.push(best); out.push(best);
      const k = out.length; if (k >= 24 && out.slice(-8).join() === out.slice(-16, -8).join() && out.slice(-8).join() === out.slice(-24, -16).join()) { out.length -= 16; break; } // stuck in a loop
    }
    const raw = []; for (const t of out) for (const c of words[t] || '') raw.push(bytes.get(c));
    return new TextDecoder().decode(Uint8Array.from(raw)).trim();
  }
  return {
    async transcribe(samples, sr, lang, progress) {
      const x = resample(samples, sr), parts = [];
      let peak = 0; for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
      if (x.length < SR * .3 || peak < .01) return '';
      for (let a = 0; a < x.length;) {
        let b = Math.min(x.length, a + 30 * SR);
        if (b < x.length) {                               // cut long takes at the quietest spot near the end
          let low = Infinity, cut = b;
          for (let i = b - 5 * SR; i < b; i += 800) { let e = 0; for (let k = i; k < i + 800; k++) e += x[k] * x[k]; if (e < low) { low = e; cut = i + 400; } }
          b = cut;
        }
        if (progress) progress(a / x.length);
        parts.push(await window30(x.subarray(a, b), lang)); a = b;
      }
      return parts.filter(Boolean).join(' ');
    }
  };
}
root.Voic3rStt = { create, mel, resample };
})(typeof self !== 'undefined' ? self : globalThis);
