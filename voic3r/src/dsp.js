/* Voic3r — classic signal processing: FFT, pitch, MFCC, DTW, WAV. © VTLO · MIT. */
(function (root) {
'use strict';
const V = root.Voic3r = root.Voic3r || {};
const SR = V.SR = 22050, HOP = V.HOP = 110;                 // 5 ms frames

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) for (let k = 0, cr = 1, ci = 0; k < len / 2; k++) {
      const p = i + k, q = p + len / 2, vr = re[q] * cr - im[q] * ci, vi = re[q] * ci + im[q] * cr;
      re[q] = re[p] - vr; im[q] = im[p] - vi; re[p] += vr; im[p] += vi;
      const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
    }
  }
}

function resample(x, from, to) {
  if (from === to) return Float32Array.from(x);
  const n = Math.floor(x.length * to / from), out = new Float32Array(n), step = from / to, cut = Math.min(1, to / from), W = 16;
  for (let i = 0; i < n; i++) {
    const t = i * step, i0 = Math.floor(t); let s = 0, w = 0;
    for (let k = i0 - W + 1; k <= i0 + W; k++) {
      const d = t - k, a = Math.PI * d * cut, h = (d ? Math.sin(a) / a : 1) * (.5 + .5 * Math.cos(Math.PI * d / W));
      if (k >= 0 && k < x.length) s += x[k] * h; w += h;
    }
    out[i] = s / (w || 1);
  }
  return out;
}

/* Remove DC and rumble, normalise the peak. */
function prepare(x) {
  const out = new Float32Array(x.length); let px = 0, py = 0, peak = 1e-6;
  for (let i = 0; i < x.length; i++) { const y = x[i] - px + .993 * py; px = x[i]; py = y; out[i] = y; if (Math.abs(y) > peak) peak = Math.abs(y); }
  for (let i = 0; i < out.length; i++) out[i] *= .89 / peak;
  return out;
}

/* One F0 value per frame (0 = unvoiced), by normalised autocorrelation. */
function pitch(full) {
  // Half the sample rate is plenty for F0 and four times faster.
  const x = new Float32Array(full.length >> 1); for (let i = 0; i < x.length; i++) x[i] = (full[2 * i] + full[2 * i + 1]) / 2;
  const sr = SR / 2, hop = HOP / 2, W = 331, lo = Math.floor(sr / 450), hi = Math.ceil(sr / 60), n = Math.ceil(full.length / HOP), f0 = new Float32Array(n), r = new Float64Array(hi + 2);
  let max = 0; const rms = new Float32Array(n);
  for (let f = 0; f < n; f++) { let e = 0, c = 0; for (let i = f * hop - 165; i < f * hop + 165; i++) if (i >= 0 && i < x.length) { e += x[i] * x[i]; c++; } rms[f] = Math.sqrt(e / (c || 1)); if (rms[f] > max) max = rms[f]; }
  for (let f = 0; f < n; f++) {
    if (rms[f] < max * .04) continue;
    const s = Math.max(0, Math.min(x.length - W - hi - 1, f * hop - W / 2 | 0));
    if (s + W + hi >= x.length) continue;
    let e0 = 0; for (let i = 0; i < W; i++) e0 += x[s + i] ** 2;
    let best = 0;
    for (let lag = lo; lag <= hi; lag++) {
      let num = 0, e = 0;
      for (let i = 0; i < W; i++) { num += x[s + i] * x[s + i + lag]; e += x[s + i + lag] ** 2; }
      r[lag] = num / Math.sqrt(e * e0 + 1e-12); if (r[lag] > best) best = r[lag];
    }
    if (best < .5) continue;
    // Smallest lag close to the best one avoids octave errors.
    for (let lag = lo + 1; lag < hi; lag++) if (r[lag] >= best * .9 && r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1]) {
      const d = r[lag - 1] - 2 * r[lag] + r[lag + 1], off = d ? .5 * (r[lag - 1] - r[lag + 1]) / d : 0;
      f0[f] = sr / (lag + off); break;
    }
  }
  const med = Float32Array.from(f0);
  for (let f = 2; f < n - 2; f++) { const w = [f0[f - 2], f0[f - 1], f0[f], f0[f + 1], f0[f + 2]].sort((a, b) => a - b); med[f] = w[2]; }
  return med;
}

const mel = f => 2595 * Math.log10(1 + f / 700), imel = m => 700 * (10 ** (m / 2595) - 1);
const NF = 512, BANKS = 26, bankEdges = Array.from({ length:BANKS + 2 }, (_, i) => imel(mel(80) + (mel(7500) - mel(80)) * i / (BANKS + 1)) * NF / SR);
/* 12 cepstra + log energy per frame, plus their deltas. */
function mfcc(x) {
  const n = Math.ceil(x.length / HOP), re = new Float64Array(NF), im = new Float64Array(NF), base = [];
  for (let f = 0; f < n; f++) {
    for (let i = 0; i < NF; i++) { const k = f * HOP - NF / 2 + i; const v = k > 0 && k < x.length ? x[k] - .95 * x[k - 1] : 0; re[i] = v * (.54 - .46 * Math.cos(2 * Math.PI * i / (NF - 1))); im[i] = 0; }
    fft(re, im);
    const e = new Float64Array(BANKS); let tot = 1e-9;
    for (let b = 0; b < BANKS; b++) {
      const [a, m, c] = [bankEdges[b], bankEdges[b + 1], bankEdges[b + 2]]; let s = 1e-8;
      for (let k = Math.ceil(a); k < c; k++) s += (re[k] ** 2 + im[k] ** 2) * (k < m ? (k - a) / (m - a) : (c - k) / (c - m));
      e[b] = Math.log(s); tot += s;
    }
    const v = new Float32Array(13);
    for (let c = 1; c <= 12; c++) { let s = 0; for (let b = 0; b < BANKS; b++) s += e[b] * Math.cos(Math.PI * c * (b + .5) / BANKS); v[c - 1] = s; }
    v[12] = Math.log(tot);
    base.push(v);
  }
  // Mean/variance normalisation makes two different voices comparable.
  for (let c = 0; c < 13; c++) {
    let m = 0, q = 0; for (const v of base) m += v[c]; m /= n || 1; for (const v of base) q += (v[c] - m) ** 2; q = Math.sqrt(q / (n || 1)) || 1;
    for (const v of base) v[c] = (v[c] - m) / q * (c === 12 ? 2 : 1);
  }
  return base.map((v, f) => {
    const out = new Float32Array(26), a = base[Math.max(0, f - 2)], b = base[Math.min(n - 1, f + 2)];
    out.set(v); for (let c = 0; c < 13; c++) out[13 + c] = (b[c] - a[c]) * .6;
    return out;
  });
}

const dist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s); };

/* Dynamic time warping: for each frame of a, the matching frame of b. */
function dtw(a, b) {
  const n = a.length, m = b.length, band = Math.max(200, Math.abs(n - m) + 100, Math.round(m * .2));
  const start = new Int32Array(n), back = []; let prev = null, ps = 0;
  for (let i = 0; i < n; i++) {
    const centre = Math.round(i * (m - 1) / Math.max(1, n - 1)), s = Math.max(0, centre - band), e = Math.min(m - 1, centre + band);
    const cur = new Float64Array(e - s + 1), bk = new Uint8Array(e - s + 1); start[i] = s;
    for (let j = s; j <= e; j++) {
      const d = dist(a[i], b[j]);
      const get = k => prev && k >= ps && k - ps < prev.length ? prev[k - ps] : Infinity;
      let best = i === 0 && j === 0 ? 0 : get(j - 1) + d * 2, how = 0;          // diagonal
      if (get(j) + d < best) { best = get(j) + d; how = 1; }
      if (j > s && cur[j - 1 - s] + d < best) { best = cur[j - 1 - s] + d; how = 2; }
      cur[j - s] = best === 0 ? d : best; bk[j - s] = how;
    }
    back.push(bk); prev = cur; ps = s;
  }
  const map = new Int32Array(n);
  for (let i = n - 1, j = m - 1; i >= 0;) {
    map[i] = j; const how = back[i][j - start[i]];
    if (how === 0) { i--; j = Math.max(0, j - 1); } else if (how === 1) i--; else j--;
  }
  return map;
}

/* Long-term spectrum in third-octave-ish bands (dB, level removed), speech frames only. */
const LT_EDGES = Array.from({ length:25 }, (_, i) => 80 * (9000 / 80) ** (i / 24));
function ltas(x) {
  const N = 1024, re = new Float64Array(N), im = new Float64Array(N), acc = new Float64Array(24); let frames = 0, max = 0;
  const es = []; for (let s = 0; s + N <= x.length; s += 512) { let e = 0; for (let i = 0; i < N; i++) e += x[s + i] ** 2; es.push(e); if (e > max) max = e; }
  es.forEach((e, f) => {
    if (e < max * .01) return;
    for (let i = 0; i < N; i++) { re[i] = x[f * 512 + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; }
    fft(re, im); frames++;
    for (let b = 0; b < 24; b++) { const a = Math.floor(LT_EDGES[b] * N / SR), z = Math.max(a + 1, Math.floor(LT_EDGES[b + 1] * N / SR)); let s = 0; for (let k = a; k < z; k++) s += re[k] ** 2 + im[k] ** 2; acc[b] += s / (z - a); }
  });
  const db = Array.from(acc, v => 10 * Math.log10(v / (frames || 1) + 1e-9)), mean = db.reduce((s, v) => s + v, 0) / 24;
  return db.map(v => v - mean);
}

/* Apply a band gain curve (dB per LTAS band) by overlap-add filtering. */
function equalize(x, gains) {
  const N = 1024, H = 256, re = new Float64Array(N), im = new Float64Array(N), out = new Float32Array(x.length), g = new Float64Array(N / 2 + 1);
  const centres = gains.map((_, b) => Math.log(Math.sqrt(LT_EDGES[b] * LT_EDGES[b + 1])));
  for (let k = 0; k <= N / 2; k++) {
    const f = Math.log(Math.max(1, k * SR / N)); let b = 0; while (b < 23 && centres[b + 1] < f) b++;
    const t = b >= 23 ? 0 : Math.max(0, Math.min(1, (f - centres[b]) / (centres[b + 1] - centres[b])));
    g[k] = 10 ** ((gains[b] + (gains[Math.min(23, b + 1)] - gains[b]) * t) / 20);
  }
  for (let s = -N + H; s < x.length; s += H) {
    for (let i = 0; i < N; i++) { const k = s + i; re[i] = k >= 0 && k < x.length ? x[k] * (.5 - .5 * Math.cos(2 * Math.PI * i / N)) : 0; im[i] = 0; }
    fft(re, im);
    for (let k = 0; k < N; k++) { const q = g[k <= N / 2 ? k : N - k]; re[k] *= q; im[k] = -im[k] * q; }
    fft(re, im);
    for (let i = 0; i < N; i++) { const k = s + i; if (k >= 0 && k < x.length) out[k] += re[i] / N / 2; }
  }
  return out;
}

function wav(x, sr = SR) {
  const b = new Uint8Array(44 + x.length * 2), d = new DataView(b.buffer), str = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  str(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); str(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); str(36, 'data'); d.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
  return b;
}
/* PCM 8/16/24/32-bit and float WAV → mono Float32 (used by the command line). */
function readWav(bytes) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), id = o => String.fromCharCode(...bytes.subarray(o, o + 4));
  if (id(0) !== 'RIFF' || id(8) !== 'WAVE') throw new Error('not a WAV file');
  let fmt;
  for (let o = 12; o + 8 <= bytes.length;) {
    const size = d.getUint32(o + 4, true);
    if (id(o) === 'fmt ') { let type = d.getUint16(o + 8, true); if (type === 0xfffe) type = d.getUint16(o + 32, true); fmt = { type, ch:d.getUint16(o + 10, true), sr:d.getUint32(o + 12, true), bits:d.getUint16(o + 22, true) }; }
    if (id(o) === 'data' && fmt) {
      const B = fmt.bits / 8, n = Math.floor(Math.min(size, bytes.length - o - 8) / B / fmt.ch), x = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let s = 0;
        for (let c = 0; c < fmt.ch; c++) {
          const p = o + 8 + (i * fmt.ch + c) * B;
          s += fmt.type === 3 ? (B === 8 ? d.getFloat64(p, true) : d.getFloat32(p, true)) : B === 1 ? (bytes[p] - 128) / 128 : B === 2 ? d.getInt16(p, true) / 32768 : B === 3 ? ((bytes[p] | bytes[p + 1] << 8 | bytes[p + 2] << 16) << 8 >> 8) / 8388608 : d.getInt32(p, true) / 2147483648;
        }
        x[i] = s / fmt.ch;
      }
      return { samples:x, sr:fmt.sr };
    }
    o += 8 + size + (size & 1);
  }
  throw new Error('no audio data in WAV');
}

V.dsp = { fft, resample, prepare, pitch, mfcc, dtw, dist, ltas, equalize, wav, readWav };
})(typeof globalThis !== 'undefined' ? globalThis : window);
