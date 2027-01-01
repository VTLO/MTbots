/* Voic3r — the worker that downloads, keeps and runs the neural models. © VTLO · MIT. */
(function () {
'use strict';
const P = self.Voic3rPacks;
let tts = null, stt = null, styles = {}, wasmReady = null;

const open = () => new Promise((res, rej) => { const r = indexedDB.open('voic3r-models', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
let dbp = null;
async function store(mode, fn) {
  const db = await (dbp ||= open());
  return new Promise((res, rej) => { const t = db.transaction('files', mode), q = fn(t.objectStore('files')); t.oncomplete = () => res(q.result); t.onerror = t.onabort = () => rej(t.error || new Error('storage refused')); });
}
const key = (pack, path) => P[pack].base + path;
async function missing(pack) { const have = new Set(await store('readonly', s => s.getAllKeys())); return P[pack].files.filter(f => !have.has(key(pack, f[0]))); }
const size = files => files.reduce((n, f) => n + f[1], 0);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

/* Each file is checked against its SHA-256 before it is kept; finished files are never fetched twice. */
async function install(pack, progress) {
  const todo = await missing(pack), all = size(P[pack].files);
  let done = all - size(todo);
  for (const [path, bytes, sha] of todo) {
    const res = await fetch(key(pack, path));
    if (!res.ok) throw new Error(`download failed (${res.status}): ${path}`);
    const buf = new Uint8Array(bytes), reader = res.body.getReader();
    let at = 0;
    for (;;) {
      const { done:end, value } = await reader.read(); if (end) break;
      if (at + value.length > bytes) throw new Error('unexpected size: ' + path);
      buf.set(value, at); at += value.length; progress((done + at) / all);
    }
    if (at !== bytes || hex(await crypto.subtle.digest('SHA-256', buf)) !== sha) throw new Error('the file did not pass its check, try again: ' + path);
    await store('readwrite', s => s.put(new Blob([buf]), key(pack, path)));
    done += bytes;
  }
}
async function file(pack, path) {
  const blob = await store('readonly', s => s.get(key(pack, path)));
  if (!blob) throw new Error('install the ' + pack + ' first');
  return blob;
}
const bytesOf = async (pack, path) => new Uint8Array(await (await file(pack, path)).arrayBuffer());
const jsonOf = async (pack, path) => JSON.parse(await (await file(pack, path)).text());
const session = async (pack, path) => self.ort.InferenceSession.create(await bytesOf(pack, path), { executionProviders:['wasm'], graphOptimizationLevel:'all' });

async function voices() {
  await wasmReady;
  if (tts) return tts;
  return tts = self.Voic3rTts.create(self.ort, { cfg:await jsonOf('voices', 'onnx/tts.json'), indexer:await jsonOf('voices', 'onnx/unicode_indexer.json'),
    dp:await session('voices', 'onnx/duration_predictor.onnx'), te:await session('voices', 'onnx/text_encoder.onnx'), ve:await session('voices', 'onnx/vector_estimator.onnx'), voc:await session('voices', 'onnx/vocoder.onnx') });
}
async function dictation() {
  await wasmReady;
  if (stt) return stt;
  return stt = self.Voic3rStt.create(self.ort, { enc:await session('dictation', 'onnx/encoder_model_quantized.onnx'), dec:await session('dictation', 'onnx/decoder_model_merged_quantized.onnx'),
    vocab:await jsonOf('dictation', 'vocab.json'), gen:await jsonOf('dictation', 'generation_config.json') });
}
async function runtime(b64) {
  const gz = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  self.ort.env.wasm.numThreads = 1;
  self.ort.env.wasm.wasmBinary = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
let queue = Promise.resolve();
async function run(m) {
  const post = extra => self.postMessage(Object.assign({ id:m.id }, extra));
  try {
    let out = {}, transfer = [];
    if (m.cmd === 'status') for (const pack in P) { const todo = await missing(pack); out[pack] = { installed:!todo.length, bytes:size(P[pack].files), left:size(todo) }; }
    else if (m.cmd === 'install') { let last = 0; await install(m.pack, p => { if (p - last > .004 || p >= 1) post({ progress:last = p }); }); }
    else if (m.cmd === 'remove') { for (const f of P[m.pack].files) await store('readwrite', s => s.delete(key(m.pack, f[0]))); if (m.pack === 'voices') { tts = null; styles = {}; } else stt = null; }
    else if (m.cmd === 'speak') {
      post({ stage:'load' });
      const engine = await voices();
      styles[m.voice] ||= engine.style(await jsonOf('voices', `voice_styles/${m.voice}.json`));
      post({ stage:'speak', progress:0 });
      const samples = await engine.speak(m.text, m.lang, styles[m.voice], { steps:m.steps, speed:m.speed, progress:p => post({ stage:'speak', progress:p }) });
      const wav = self.Voic3rTts.wav(samples, engine.sr);
      out = { wav, seconds:samples.length / engine.sr, sr:engine.sr }; transfer = [wav.buffer];
    } else if (m.cmd === 'transcribe') {
      post({ stage:'load' });
      const engine = await dictation();
      post({ stage:'listen' });
      out = { text:await engine.transcribe(m.samples, m.sr, m.lang) };
    }
    self.postMessage({ id:m.id, done:true, out }, transfer);
  } catch (e) { post({ error:/memory|allocat/i.test(String(e && e.message || e)) ? 'this device does not have enough memory for the natural voices' : String(e && e.message || e) }); }
}
self.onmessage = ({ data:m }) => {
  if (m.cmd === 'runtime') { wasmReady = runtime(m.wasm); return; }
  if (m.cmd === 'status') { run(m); return; }
  queue = queue.then(() => run(m));
};
})();
