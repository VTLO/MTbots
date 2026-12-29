/* Voic3r — rule-based formant synthesiser. It gives the alignment guide and fills sounds missing from the reference. © VTLO · MIT. */
(function (root) {
'use strict';
const V = root.Voic3r = root.Voic3r || {};
const SR = V.SR, HOP = V.HOP;

/* type, duration (ms), F1 F2 F3, voice, noise, noise centre, noise bandwidth */
const P = {};
const def = (names, type, dur, f, av, an, nf, nb) => names.split(' ').forEach(n => { P[n] = { type, dur, f, av, an:an || 0, nf:nf || 0, nb:nb || 0 }; });
const vow = (n, f, dur) => def(n, 'vowel', dur || 100, f, 1);
vow('i', [280,2250,2900]); vow('e', [400,2100,2650]); vow('E', [550,1850,2550]); vow('a', [750,1300,2500]); vow('A', [720,1100,2500]);
vow('O', [550,950,2450]); vow('o', [400,800,2450]); vow('u', [300,800,2300]); vow('y', [280,1800,2150]); vow('2', [400,1500,2350]);
vow('9', [550,1400,2400]); vow('@', [480,1450,2450], 70); vow('I', [400,1950,2600], 80); vow('U', [450,1100,2300], 80); vow('V', [620,1200,2500], 85);
vow('{', [690,1700,2500], 120); vow('3r', [480,1350,1700], 120); vow('e~', [600,1600,2500], 120); vow('a~', [650,950,2500], 130); vow('o~', [450,750,2400], 130); vow('9~', [550,1350,2350], 120);
const di = (n, a, b) => def(n, 'vowel', 150, a, 1), DI = { eI:[[500,1900,2550],[350,2200,2800]], aI:[[750,1250,2500],[380,2050,2600]], OI:[[550,900,2450],[380,2050,2600]], aU:[[750,1350,2500],[420,900,2350]], oU:[[500,950,2400],[350,800,2300]] };
Object.entries(DI).forEach(([n, [a, b]]) => { di(n, a, b); P[n].to = b; });
def('j', 'glide', 60, [280,2250,2900], .7); def('w', 'glide', 65, [300,700,2300], .7); def('H', 'glide', 60, [280,1800,2150], .7);
def('l', 'liquid', 65, [350,1300,2700], .6); def('r', 'liquid', 70, [380,1200,1600], .65); def('R', 'liquid', 70, [500,1300,2400], .45, .25, 1400, 900);
def('m', 'nasal', 75, [260,1100,2200], .45); def('n', 'nasal', 70, [260,1600,2500], .45); def('J', 'nasal', 85, [260,2000,2700], .45); def('N', 'nasal', 75, [260,1900,2300], .45);
def('f', 'fric', 100, [400,1200,2400], 0, .12, 6500, 6000); def('T', 'fric', 95, [400,1500,2600], 0, .1, 7000, 5000); def('s', 'fric', 110, [350,1700,2600], 0, .55, 7000, 2500); def('S', 'fric', 110, [350,1900,2500], 0, .6, 3200, 1500);
def('h', 'fric', 60, [600,1500,2500], 0, .12, 1500, 2500);
def('v', 'fric', 70, [350,1200,2400], .35, .08, 6000, 6000); def('D', 'fric', 50, [350,1500,2600], .4, .07, 6500, 5000); def('z', 'fric', 85, [300,1700,2600], .3, .35, 7000, 2500); def('Z', 'fric', 85, [300,1900,2500], .3, .4, 3000, 1500);
def('p', 'stop', 95, [300,900,2300], 0, .35, 1200, 2000); def('t', 'stop', 90, [300,1700,2700], 0, .5, 4500, 3000); def('k', 'stop', 100, [300,1900,2400], 0, .45, 2200, 1200);
def('b', 'stop', 80, [250,900,2300], .15, .2, 1000, 2000); def('d', 'stop', 75, [250,1700,2700], .15, .3, 4000, 3000); def('g', 'stop', 80, [250,1900,2400], .15, .3, 2000, 1200);
def('tS', 'affric', 130, [300,1800,2500], 0, .55, 3200, 1800); def('dZ', 'affric', 110, [300,1800,2500], .2, .45, 3000, 1800);
def('_', 'pause', 180, [500,1500,2500], 0);

/* One phone → control points over its own duration: [position 0..1, F1,F2,F3, av, an]. */
function points(ph) {
  const s = P[ph], f = s.f;
  if (s.type === 'stop') return [[0, ...f, s.av, 0], [.6, ...f, s.av, 0], [.63, ...f, 0, s.an], [.8, ...f, 0, s.an * .4], [1, ...f, s.av, s.an * .1]];
  if (s.type === 'affric') return [[0, ...f, s.av, 0], [.35, ...f, s.av, 0], [.45, ...f, s.av, s.an], [1, ...f, s.av, s.an * .7]];
  if (s.to) return [[0, ...f, s.av, 0], [.3, ...f, s.av, 0], [.85, ...s.to, s.av, 0], [1, ...s.to, s.av, 0]];
  return [[.2, ...f, s.av, s.an], [.8, ...f, s.av, s.an]];
}

/**
 * phones: [{p, frames, f0}] ; voice: {scale, breath}. Returns samples (frames * HOP).
 */
function render(phones, voice) {
  const scale = voice.scale || 1, keys = []; let t = 0;
  for (const ph of phones) {
    const s = P[ph.p] ? ph.p : '@';
    for (const k of points(s)) keys.push({ t:t + k[0] * ph.frames, f:[k[1], k[2], k[3]], av:k[4], an:k[5], nf:P[s].nf, nb:P[s].nb, nasal:P[s].type === 'nasal' || s.includes('~'), stop:P[s].type === 'stop' });
    t += ph.frames;
  }
  const total = t, out = new Float32Array(total * HOP);
  const f0 = new Float32Array(total); { let i = 0; for (const ph of phones) for (let k = 0; k < ph.frames; k++) f0[i++] = ph.f0 || 110; }
  const res = () => ({ y1:0, y2:0 }), R = [res(), res(), res(), res(), res()], N = res(), Nz = res();
  const step = (st, x, f, bw) => { const r = Math.exp(-Math.PI * bw / SR), b = 2 * r * Math.cos(2 * Math.PI * f / SR), c = -r * r, y = (1 - b - c) * x + b * st.y1 + c * st.y2; st.y2 = st.y1; st.y1 = y; return y; };
  let k = 0, phase = 0, seed = 1, prevG = 0, lp = 0;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  for (let f = 0; f < total; f++) {
    while (k < keys.length - 1 && keys[k + 1].t <= f) k++;
    const a = keys[k], b = keys[Math.min(keys.length - 1, k + 1)], u = b.t > a.t ? Math.max(0, Math.min(1, (f - a.t) / (b.t - a.t))) : 0, mix = (x, y) => x + (y - x) * u;
    const F = [0, 1, 2].map(i => Math.min(SR * .45, mix(a.f[i], b.f[i]) * scale)), av = mix(a.av, b.av), an = mix(a.an, b.an), src = a.an >= b.an ? a : b;
    for (let i = 0; i < HOP; i++) {
      phase += f0[f] * (1 + noise() * .012) / SR; if (phase >= 1) phase -= 1;
      // Glottal flow derivative: smooth opening, sharp closing.
      const g = phase < .4 ? .5 - .5 * Math.cos(Math.PI * phase / .4) : phase < .56 ? Math.cos(Math.PI * (phase - .4) / .32) : 0;
      const dg = (g - prevG) * SR / f0[f] / 8; prevG = g;
      lp += (noise() - lp) * .5;
      let y = (dg + lp * (voice.breath || .03)) * av;
      y = step(R[0], y, F[0], a.nasal ? 130 : 70); y = step(R[1], y, F[1], 100); y = step(R[2], y, F[2], 150);
      y = step(R[3], y, 3500 * scale, 250); y = step(R[4], y, 4500 * scale, 350);
      if (a.nasal && av > 0) y = y * .7 + step(N, dg * av, 270 * scale, 100) * .4;
      const nz = an > 0 && src.nf ? step(Nz, noise(), Math.min(SR * .45, src.nf), src.nb) * an * (1.2 + src.nf / 2500) : (step(Nz, 0, 1000, 500), 0);
      out[f * HOP + i] = y * .5 + nz * .22;
    }
  }
  return out;
}
V.phones = P;
V.render = render;
})(typeof globalThis !== 'undefined' ? globalThis : window);
