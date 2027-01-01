/* Voic3r — natural speech: Supertonic 3 run on this device with ONNX Runtime. © VTLO · MIT.
   The inference steps follow Supertone's reference web example (© 2025 Supertone Inc., MIT). */
(function (root) {
'use strict';
const LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt', 'nl', 'pl', 'ro', 'ru', 'uk', 'ar', 'tr', 'sv', 'da', 'fi', 'el', 'cs', 'sk', 'sl', 'hr', 'bg', 'hu', 'lt', 'lv', 'et', 'hi', 'id', 'vi', 'ko', 'ja'];
const VOICES = ['F1', 'F2', 'F3', 'F4', 'F5', 'M1', 'M2', 'M3', 'M4', 'M5'];
const ABBREV = /\b(?:M|Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|etc|vs|Inc|Ltd|Co|Corp|Ave|Blvd|Mme|Mlle|[A-Z])\.$/;

/* Text as the model expects it: plain punctuation, no emoji, a final stop. */
function clean(text) {
  let s = text.normalize('NFKD').replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F♥☆♡©\\]/gu, '')
    .replace(/[–‑—]/g, '-').replace(/[_[\]|/#→←]/g, ' ').replace(/[“”]/g, '"').replace(/[‘’´`]/g, "'")
    .replace(/@/g, ' at ').replace(/ ([,.!?;:'])/g, '$1').replace(/"{2,}/g, '"').replace(/'{2,}/g, "'").replace(/\s+/g, ' ').trim();
  if (s && !/[.!?;:,'")\]}…。」』】〉》›»]$/.test(s)) s += '.';
  return s;
}
/* Paragraphs, then sentences packed up to the model's comfortable length; very long sentences are cut at commas, then spaces. */
function chunks(text, max = 300) {
  const out = [];
  for (const para of text.split(/\n\s*\n+/)) {
    const sentences = [];
    for (const piece of para.replace(/\s+/g, ' ').trim().split(/(?<=[.!?…。])\s+/)) {
      const last = sentences.length - 1;
      if (last >= 0 && ABBREV.test(sentences[last])) sentences[last] += ' ' + piece; else if (piece) sentences.push(piece);
    }
    let cur = '';
    const push = () => { if (cur) out.push({ text:cur, end:false }); cur = ''; };
    for (let s of sentences) {
      while (s.length > max) {
        let cut = s.lastIndexOf(', ', max); if (cut < max / 3) cut = s.lastIndexOf(' ', max); if (cut < 1) cut = max - 1;
        push(); out.push({ text:s.slice(0, cut + 1).trim(), end:false }); s = s.slice(cut + 1).trim();
      }
      if (cur && cur.length + s.length + 1 > max) push();
      cur += (cur ? ' ' : '') + s;
    }
    push();
    if (out.length) out[out.length - 1].end = true;
  }
  return out;
}
function create(ort, { cfg, indexer, dp, te, ve, voc }) {
  const sr = cfg.ae.sample_rate, chunk = cfg.ae.base_chunk_size * cfg.ttl.chunk_compress_factor, dim = cfg.ttl.latent_dim * cfg.ttl.chunk_compress_factor;
  const tensor = (data, dims) => new ort.Tensor('float32', data, dims);
  /* A voice style file: { style_ttl:{dims,data}, style_dp:{dims,data} }. */
  const style = json => Object.fromEntries(['style_ttl', 'style_dp'].map(k => [k, tensor(Float32Array.from(json[k].data.flat(Infinity)), json[k].dims)]));
  async function one(text, lang, st, steps, speed, progress) {
    const points = Array.from(`<${lang}>${clean(text)}</${lang}>`, c => c.codePointAt(0));
    const ids = BigInt64Array.from(points, p => BigInt(p < indexer.length && indexer[p] >= 0 ? indexer[p] : 0));
    const textIds = new ort.Tensor('int64', ids, [1, ids.length]), mask = tensor(new Float32Array(ids.length).fill(1), [1, 1, ids.length]);
    const seconds = (await dp.run({ text_ids:textIds, style_dp:st.style_dp, text_mask:mask })).duration.data[0] / speed;
    const { text_emb } = await te.run({ text_ids:textIds, style_ttl:st.style_ttl, text_mask:mask });
    const samples = Math.floor(seconds * sr), len = Math.ceil(samples / chunk);
    let xt = new Float32Array(dim * len);
    for (let i = 0; i < xt.length; i++) xt[i] = Math.sqrt(-2 * Math.log(Math.max(1e-4, Math.random()))) * Math.cos(2 * Math.PI * Math.random());
    const latentMask = tensor(new Float32Array(len).fill(1), [1, 1, len]), total = tensor(Float32Array.of(steps), [1]);
    for (let i = 0; i < steps; i++) {
      if (progress) progress(i / (steps + 1));
      const r = await ve.run({ noisy_latent:tensor(xt, [1, dim, len]), text_emb, style_ttl:st.style_ttl, latent_mask:latentMask, text_mask:mask, current_step:tensor(Float32Array.of(i), [1]), total_step:total });
      xt = r.denoised_latent.data;
    }
    const wav = (await voc.run({ latent:tensor(xt, [1, dim, len]) })).wav_tts.data;
    return wav.slice(0, samples);
  }
  return {
    sr, style,
    async speak(text, lang, st, { steps = 8, speed = 1.05, progress } = {}) {
      if (!LANGS.includes(lang)) throw new Error('unknown language: ' + lang);
      const list = chunks(text, lang === 'ko' || lang === 'ja' ? 120 : 300).filter(c => clean(c.text));
      if (!list.length) throw new Error('nothing to read');
      const parts = [];
      for (let i = 0; i < list.length; i++) {
        parts.push(await one(list[i].text, lang, st, steps, speed, p => progress && progress((i + p) / list.length)));
        if (i < list.length - 1) parts.push(new Float32Array(Math.floor(sr * (list[i].end ? .6 : .25))));
      }
      const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
      let at = 0; for (const p of parts) { out.set(p, at); at += p.length; }
      return out;
    }
  };
}
function wav(samples, sr) {
  const b = new ArrayBuffer(44 + samples.length * 2), v = new DataView(b), str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  return new Uint8Array(b);
}
root.Voic3rTts = { create, clean, chunks, wav, LANGS, VOICES };
})(typeof self !== 'undefined' ? self : globalThis);
