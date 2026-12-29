/* Voic3r — voice cloning by concatenation: align the reference with its transcript, reuse the speaker's own sounds. © VTLO · MIT. */
(function (root) {
'use strict';
const V = root.Voic3r = root.Voic3r || {};
const { SR, HOP, dsp, phones:P, render, phonemize } = V;
const frames = ms => Math.max(3, Math.round(ms * SR / HOP / 1000));
const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
const voiced = p => P[p] && P[p].av >= .3;

/* ------------------------------------------------------------------ analyse */
/* Speech frames of a clip, so leading/trailing silence does not disturb the alignment. */
function trim(x) {
  const e = []; for (let s = 0; s < x.length; s += HOP) e.push(rms(x, s, Math.min(x.length, s + HOP)));
  const thr = Math.max(...e) * .035; let a = 0, b = e.length - 1; while (a < b && e[a] < thr) a++; while (b > a && e[b] < thr) b--;
  return x.slice(Math.max(0, a - 8) * HOP, Math.min(x.length, (b + 9) * HOP));
}

function align(x, seq, voice) {
  const spec = seq.map(s => ({ p:s.p, frames:frames(s.p === '_' ? (s.end === 'start' || s === seq[seq.length - 1] ? 40 : s.end === ',' ? 160 : 260) : P[s.p].dur), f0:voice.f0 }));
  const guide = render(spec, voice), ref = dsp.mfcc(x), syn = dsp.mfcc(guide), map = dsp.dtw(syn.slice(0, guide.length / HOP), ref);
  let t = 0;
  const marks = spec.map(s => { const a = map[Math.min(map.length - 1, t)]; t += s.frames; return a; });
  marks[0] = 0; marks.push(ref.length - 1);
  // Every phone keeps at least 15 ms.
  for (let i = 1; i < marks.length; i++) if (marks[i] < marks[i - 1] + 3) marks[i] = Math.min(ref.length - 1, marks[i - 1] + 3);
  return { marks, feats:ref };
}

/**
 * clips: [{ samples (Float32 mono), sr, text, lang }] → voice profile.
 * progress(stage, message) is optional.
 */
function clone(clips, opts) {
  const progress = (opts && opts.progress) || (() => {});
  if (!clips.length) throw new Error('no reference audio');
  const lang = clips[0].lang;
  const prepared = clips.map((c, i) => {
    if (!c.text || !c.text.trim()) throw new Error(`clip ${i + 1}: transcript missing`);
    const x = trim(dsp.prepare(dsp.resample(c.samples, c.sr, SR)));
    if (x.length < SR * (clips.length > 1 ? .4 : 1)) throw new Error(`clip ${i + 1}: too short, record at least one second of speech`);
    progress('listen', `clip ${i + 1}: ${(x.length / SR).toFixed(1)} s of speech`);
    return { x, text:c.text, seq:phonemize(c.text, lang), f0:dsp.pitch(x) };
  });
  const all = prepared.flatMap(c => [...c.f0].filter(v => v > 0)).sort((a, b) => a - b);
  if (all.length < 40) throw new Error('no voiced speech found in the reference');
  const f0 = all[all.length >> 1], spread = Math.max(.03, Math.min(.35, (all[Math.floor(all.length * .85)] - all[Math.floor(all.length * .15)]) / f0 / 2));
  // Vocal-tract length estimate from pitch range: higher voices have higher formants.
  const scale = Math.max(.95, Math.min(1.2, 1 + (f0 - 120) / 600));
  progress('pitch', `median ${f0.toFixed(0)} Hz, range ±${(spread * 100).toFixed(0)} %`);
  const voice = { f0, scale, spread };
  let speech = 0, nominal = 0;
  for (const [i, c] of prepared.entries()) {
    const { marks } = align(c.x, c.seq, voice); c.marks = marks;
    c.seq.forEach((s, k) => { if (s.p !== '_') { speech += marks[k + 1] - marks[k]; nominal += frames(P[s.p].dur); } });
    progress('align', `clip ${i + 1}: ${c.seq.filter(s => s.p !== '_').length} sounds located`);
  }
  const rate = Math.max(.7, Math.min(1.5, speech / Math.max(1, nominal)));
  progress('tempo', `speaking rate ×${(1 / rate).toFixed(2)}`);
  return {
    format:'voic3r', version:1, lang, sr:SR, f0, spread, scale, rate,
    ltas:dsp.ltas(concat(prepared.map(c => c.x))),
    clips:prepared.map(c => ({ text:c.text, phones:c.seq.map(s => s.p), marks:c.marks, samples:c.x }))
  };
}
function concat(list) { const out = new Float32Array(list.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of list) { out.set(x, o); o += x.length; } return out; }

/* ------------------------------------------------------------- unit library */
/* Pitch marks: waveform peaks one period apart in voiced parts, 5 ms steps elsewhere. */
function pitchMarks(x, f0) {
  const marks = []; let t = 0;
  while (t < x.length) {
    const f = f0[Math.min(f0.length - 1, Math.floor(t / HOP))];
    if (!f) { marks.push({ t, T:HOP, v:false }); t += HOP; continue; }
    const T = Math.round(SR / f), a = marks.length && marks[marks.length - 1].v ? t + Math.round(T * .8) : t, b = marks.length && marks[marks.length - 1].v ? t + Math.round(T * 1.2) : t + T;
    let best = a, val = -Infinity; for (let i = a; i <= b && i < x.length; i++) if (x[i] > val) { val = x[i]; best = i; }
    if (best <= (marks.length ? marks[marks.length - 1].t : -1)) best = t + T;
    marks.push({ t:best, T, v:true }); t = best;
    t += 1;
    const last = marks[marks.length - 1], nf = f0[Math.min(f0.length - 1, Math.floor((last.t + T) / HOP))];
    t = nf ? last.t : last.t + Math.round(T / 2);
  }
  return marks;
}

/* Each phone is two halves; a diphone is the right half of one phone and the left half of the next. */
function library(profile) {
  const halves = new Map(), clips = profile.clips.map((c, ci) => {
    const feats = dsp.mfcc(c.samples), f0 = dsp.pitch(c.samples);
    c.phones.forEach((p, i) => {
      const a = c.marks[i], b = c.marks[i + 1], mid = (a + b) >> 1;
      [['L', a, mid, c.phones[i - 1] || '_'], ['R', mid, b, c.phones[i + 1] || '_']].forEach(([side, s, e, other]) => {
        if (e - s < 1) return;
        const unit = { ci, i, p, side, other, a:s * HOP, b:Math.min(c.samples.length, e * HOP), head:feats[s], tail:feats[Math.min(feats.length - 1, e)] };
        unit.rms = rms(c.samples, unit.a, unit.b);
        // A half that should be voiced but holds no pitch (or the reverse) was badly aligned.
        let v = 0; for (let k = s; k < e; k++) if (f0[k]) v++;
        unit.voicing = v / (e - s);
        let sum = 0; for (let k = s; k < e; k++) sum += f0[k]; unit.f0 = v ? sum / v : 0;
        const key = side + p; if (!halves.has(key)) halves.set(key, []); halves.get(key).push(unit);
      });
    });
    return { x:c.samples, marks:pitchMarks(c.samples, f0) };
  });
  // Typical length and loudness of each sound for this speaker: outliers are usually bad cuts.
  const typical = new Map();
  for (const [key, list] of halves) typical.set(key, { len:median(list.map(u => u.b - u.a)), rms:median(list.map(u => u.rms)) });
  return { halves, clips, typical };
}

function candidates(lib, side, p, other) {
  let list = lib.halves.get(side + p) || [];
  if (voiced(p) && P[p].type === 'vowel') list = list.filter(u => u.voicing > .4);
  const exact = list.filter(u => u.other === other);
  return { exact:exact.length > 0, list:(exact.length ? exact : list).slice(0, 60), typical:lib.typical && lib.typical.get(side + p) };
}

/* Viterbi search: the chain of recorded halves with the smoothest joins. */
function select(targets) {
  let prev = null;
  for (const t of targets) {
    t.cost = t.list.map(() => 0); t.from = t.list.map(() => -1);
    t.list.forEach((u, j) => {
      let own = (t.exact ? 0 : 2 + (context(u.other) === context(t.other) ? 0 : 2));
      if (t.typical) own += 1.2 * Math.abs(Math.log((u.b - u.a) / t.typical.len)) + .8 * Math.abs(Math.log((u.rms + 1e-4) / (t.typical.rms + 1e-4)));
      if (voiced(t.s.p)) own += 2 * (1 - u.voicing) + (u.f0 ? 1.5 * Math.abs(Math.log(u.f0 / t.s.f0)) : 0);
      if (!prev || !prev.list.length) { t.cost[j] = own; return; }
      let best = Infinity, from = 0;
      prev.list.forEach((w, k) => {
        const natural = w.ci === u.ci && w.b === u.a;
        const c = prev.cost[k] + (natural ? 0 : 1.5 + dsp.dist(w.tail, u.head) * .35 + (w.f0 && u.f0 ? 2 * Math.abs(Math.log(w.f0 / u.f0)) : 0));
        if (c < best) { best = c; from = k; }
      });
      t.cost[j] = best + own; t.from[j] = from;
    });
    prev = t.list.length ? t : null;
  }
  for (let i = targets.length - 1, j = null; i >= 0; i--) {
    const t = targets[i];
    if (!t.list.length) { j = null; continue; }
    if (j == null || j < 0) j = t.cost.indexOf(Math.min(...t.cost));
    t.unit = t.list[j]; j = t.from[j];
  }
}
const context = p => p === '_' ? '_' : !P[p] ? '?' : P[p].type === 'vowel' ? (P[p].f[1] > 1600 ? 'front' : 'back') : P[p].type;

/* ----------------------------------------------------------------- prosody */
function prosody(seq, voice, opts) {
  const speed = opts.speed || 1, semis = 2 ** ((opts.pitch || 0) / 12), expr = opts.expression == null ? 1 : opts.expression;
  const fr = opts.lang === 'fr';
  // Phrase = stretch between pauses.
  let start = 1;
  for (let i = 1; i < seq.length; i++) {
    const s = seq[i];
    if (s.p !== '_') continue;
    const n = i - start, q = s.end === '?', comma = s.end === ',' || s.end === ';' || s.end === ':';
    const words = seq.slice(start, i).map(x => x.word), lastWord = words[words.length - 1];
    for (let k = start; k < i; k++) {
      const u = seq[k], x = (k - start) / Math.max(1, n - 1), vow = P[u.p].type === 'vowel';
      let f = 1 + voice.spread * expr * (.7 - 1.2 * x);                            // declination
      if (vow && u.word !== lastWord) f += voice.spread * expr * (fr ? (u.last ? .5 : -.1) : (u.first ? .4 : -.1));
      if (u.word === lastWord) { const tail = (k - start) / Math.max(1, n); f += voice.spread * expr * (q ? 2.2 : comma ? .7 : -.9) * Math.max(0, (tail - .6) / .4); }
      u.f0 = voice.f0 * semis * f;
      let d = P[u.p].dur * voice.rate / speed;
      if (vow && fr && u.last && (u.word === lastWord || seq[k + 1].p === '_')) d *= 1.4;
      if (u.word === lastWord && !comma) d *= 1.12;
      u.frames = frames(d);
    }
    start = i + 1;
  }
  seq.forEach((s, i) => {
    if (s.p !== '_') return;
    s.frames = frames((i === 0 || i === seq.length - 1 ? 60 : s.end === ',' ? 180 : 350) / speed);
    s.f0 = voice.f0 * semis;
  });
}

/* -------------------------------------------------------------------- speak */
function overlapAdd(out, x, centre, at, left, right) {
  for (let i = -left; i < right; i++) {
    const s = centre + i, d = at + i;
    if (s < 0 || s >= x.length || d < 0 || d >= out.length) continue;
    out[d] += x[s] * (.5 + .5 * Math.cos(Math.PI * i / (i < 0 ? left : right)));
  }
}

/**
 * profile from clone() → { samples, coverage:{exact, borrowed, synthetic}, phones }.
 * Without a profile every sound comes from the rule synthesiser.
 */
function speak(profile, text, opts) {
  opts = Object.assign({ lang:(profile && profile.lang) || 'fr' }, opts);
  const seq = phonemize(text, opts.lang);
  if (seq.filter(s => s.p !== '_').length === 0) throw new Error('nothing to say');
  const voice = profile || { f0:opts.f0 || 115, spread:.1, scale:1, rate:1 };
  prosody(seq, voice, opts);
  // Too little audio to rebuild sentences from: speak with the synthesiser, shaped to the voice.
  const mode = !profile ? 'synth' : opts.mode === 'record' || opts.mode === 'synth' ? opts.mode : seconds(profile) >= MIN_RECORD ? 'record' : 'synth';
  const lib = mode === 'record' ? (profile._lib || (profile._lib = library(profile))) : { halves:new Map(), clips:[] };
  const targets = [];
  seq.forEach((s, i) => {
    if (s.p === '_') return;
    const l = Math.round(s.frames / 2) * HOP, r = s.frames * HOP - l;
    [['L', seq[i - 1].p, l], ['R', seq[i + 1].p, r]].forEach(([side, other, len]) => {
      const c = candidates(lib, side, s.p, other);
      targets.push({ s, side, other, len, exact:c.exact, list:c.list, typical:c.typical });
    });
  });
  select(targets);
  // Keep part of each recorded sound's own length: heavy stretching smears consonants.
  const natural = opts.natural == null ? .8 : opts.natural;
  for (const s of seq) if (s.p !== '_') {
    const own = targets.filter(t => t.s === s);
    own.forEach(t => { if (t.unit) t.len = Math.max(HOP * 3, Math.round(t.len ** (1 - natural) * ((t.unit.b - t.unit.a) / (opts.speed || 1)) ** natural / HOP) * HOP); });
    s.frames = own.reduce((n, t) => n + t.len, 0) / HOP;
  }

  const total = seq.reduce((n, s) => n + s.frames, 0) * HOP;
  const real = new Float32Array(total), synth = new Float32Array(total), mask = new Float32Array(total);
  const need = targets.some(t => !t.unit);
  if (need) synth.set(render(seq.map(s => ({ p:s.p, frames:s.frames, f0:s.f0 })), voice));
  const level = mode === 'record' ? median([...lib.halves.entries()].filter(([k]) => P[k.slice(1)] && P[k.slice(1)].type === 'vowel').flatMap(([, l]) => l.map(u => u.rms))) : profile ? median(profile.clips.map(c => rms(c.samples, 0, c.samples.length))) * 1.2 : 0;

  let at = 0, ti = 0, epoch = 0;
  const count = { exact:0, borrowed:0, synthetic:0 };
  const report = [];
  for (const s of seq) {
    if (s.p === '_') { at += s.frames * HOP; epoch = 0; continue; }
    const half = [targets[ti++], targets[ti++]];
    for (const t of half) {
      const end = at + t.len, u = t.unit;
      if (!u) { count.synthetic++; at = end; epoch = 0; continue; }
      count[t.exact ? 'exact' : 'borrowed']++;
      mask.fill(1, at, end);
      const clip = lib.clips[u.ci], marks = clip.marks;
      let first = 0; while (first < marks.length - 1 && marks[first].t < u.a) first++;
      let last = first; while (last < marks.length - 1 && marks[last + 1].t < u.b) last++;
      // Nudge loud or faint units toward the speaker's usual vowel level.
      const gain = P[s.p].type === 'vowel' && u.rms > 0 ? Math.max(.6, Math.min(1.7, Math.sqrt(level / u.rms))) : 1;
      let pos = epoch && epoch >= at - 300 ? epoch : at, flip = 0;
      const span = Math.max(1, u.b - u.a), x = gain === 1 ? clip.x : null;
      while (pos < end) {
        const src = u.a + Math.max(0, Math.min(1, (pos - at) / Math.max(1, t.len))) * span;
        let m = first; while (m < last && Math.abs(marks[m + 1].t - src) <= Math.abs(marks[m].t - src)) m++;
        const g = marks[m], T = g.v ? Math.round(SR / s.f0) : HOP;
        const w = g.v ? Math.min(g.T, T) : HOP;
        const centre = !g.v && ++flip % 2 ? Math.min(clip.x.length - 1, g.t + (HOP >> 1)) : g.t;
        const grain = x || clip.x.subarray(Math.max(0, centre - w), centre + w).map(v => v * gain);
        overlapAdd(real, grain, x ? centre : centre - Math.max(0, centre - w), pos, w, w);
        pos += T;
      }
      epoch = pos; at = end;
    }
    const kind = half.every(t => t.unit) ? (half.every(t => t.exact) ? 'exact' : 'borrowed') : 'synthetic';
    report.push({ p:s.p, kind, clip:half[0].unit ? half[0].unit.ci : -1 });
  }

  let out;
  if (!need) out = real;
  else {
    // Match the synthetic filler to the reference timbre and loudness before mixing it in.
    let fill = synth;
    if (profile) {
      const own = dsp.ltas(synth), gains = profile.ltas.map((v, i) => Math.max(-18, Math.min(18, v - own[i])));
      fill = dsp.equalize(synth, gains);
      const k = level / (rms(fill, 0, fill.length) || 1);
      fill = fill.map(v => v * k * .9);
    }
    // 8 ms cross-fades between recorded and synthetic stretches.
    const W = 180, soft = new Float32Array(total); let sum = 0;
    for (let i = 0; i < total + W / 2; i++) { sum += (i < total ? mask[i] : 0) - (i >= W ? mask[i - W] : 0); if (i >= W / 2) soft[i - W / 2] = sum / W; }
    out = new Float32Array(total);
    for (let i = 0; i < total; i++) out[i] = real[i] + fill[i] * (1 - soft[i]);
  }
  let peak = 1e-6; for (const v of out) if (Math.abs(v) > peak) peak = Math.abs(v);
  for (let i = 0; i < out.length; i++) out[i] *= .89 / peak;
  const n = count.exact + count.borrowed + count.synthetic;
  return { samples:out, sr:SR, mode, phones:report, coverage:{ exact:count.exact / n, borrowed:count.borrowed / n, synthetic:count.synthetic / n } };
}

const seconds = profile => profile.clips.reduce((n, c) => n + c.samples.length, 0) / SR;
const MIN_RECORD = 240;                                    // 4 minutes

/* Which sounds of a language the reference does not hold yet. */
const INVENTORY = { fr:'a i u e E o O @ y 2 9 a~ e~ o~ j w H p b t d k g f v s z S Z m n J l R'.split(' '), en:'i I E { A V @ U u O 3r eI aI OI aU oU j w p b t d k g f v T D s z S Z h tS dZ m n N l r'.split(' ') };
function missing(profile) { const have = new Set(profile.clips.flatMap(c => c.phones)); return INVENTORY[profile.lang].filter(p => !have.has(p)); }

/* ------------------------------------------------------------ profile files */
const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function save(profile) {
  const { _lib, clips, ...rest } = profile;
  return JSON.stringify(Object.assign(rest, { clips:clips.map(c => ({ text:c.text, phones:c.phones, marks:c.marks, pcm:b64(new Uint8Array(Int16Array.from(c.samples, v => Math.max(-1, Math.min(1, v)) * 32767).buffer)) })) }));
}
function load(json) {
  const p = JSON.parse(json);
  if (p.format !== 'voic3r' || p.version !== 1 || p.sr !== SR || !Array.isArray(p.clips) || !p.clips.length) throw new Error('not a .voic3r voice file');
  p.clips = p.clips.map(c => { const b = unb64(c.pcm); return { text:String(c.text), phones:c.phones, marks:c.marks, samples:Float32Array.from(new Int16Array(b.buffer, 0, b.length >> 1), v => v / 32767) }; });
  return p;
}

Object.assign(V, { clone, speak, missing, save, load, seconds, MIN_RECORD, INVENTORY });
})(typeof globalThis !== 'undefined' ? globalThis : window);
