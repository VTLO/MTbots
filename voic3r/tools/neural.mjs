// The natural voices and dictation on Node: same code and same pinned files as the page.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const src = f => new URL(`../src/${f}`, import.meta.url);
export const DIR = process.env.VOIC3R_MODELS || new URL('../models/', import.meta.url).pathname;
const W = {};
for (const f of ['manifest.js', 'tts.js', 'stt.js']) new Function('self', fs.readFileSync(src(f), 'utf8'))(W);
export const { Voic3rPacks: PACKS, Voic3rTts: TTS, Voic3rStt: STT } = W;

const local = (pack, file) => path.join(DIR, pack, file);
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
export const installed = pack => PACKS[pack].files.every(([f, n]) => fs.existsSync(local(pack, f)) && fs.statSync(local(pack, f)).size === n);
export async function install(pack, log = () => {}) {
  for (const [file, bytes, hash] of PACKS[pack].files) {
    const out = local(pack, file);
    if (fs.existsSync(out) && fs.statSync(out).size === bytes) continue;
    log(`${file} (${(bytes / 1e6).toFixed(1)} MB)`);
    const res = await fetch(PACKS[pack].base + file);
    if (!res.ok) throw new Error(`download failed (${res.status}): ${file}`);
    const data = Buffer.from(await res.arrayBuffer());
    if (data.length !== bytes || sha(data) !== hash) throw new Error(`the file did not pass its check: ${file}`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, data);
  }
}
let runtime = null;
function ort() {
  if (runtime) return runtime;
  runtime = new Function(fs.readFileSync(src('vendor/ort.iife.js'), 'utf8') + ';return ort')();
  runtime.env.wasm.numThreads = 1;
  runtime.env.wasm.wasmBinary = zlib.gunzipSync(fs.readFileSync(src('vendor/ort-wasm-simd-threaded.wasm.gz')));
  return runtime;
}
const need = pack => { if (!installed(pack)) throw new Error(`run "node voic3r.mjs setup${pack === 'dictation' ? ' --dictation' : ''}" first`); };
const json = (pack, f) => JSON.parse(fs.readFileSync(local(pack, f), 'utf8'));
const session = (pack, f) => ort().InferenceSession.create(new Uint8Array(fs.readFileSync(local(pack, f))));

export async function speak(text, { lang = 'fr', voice = 'F1', steps = 8, speed = 1.05 } = {}) {
  need('voices');
  if (!TTS.VOICES.includes(voice)) throw new Error(`--voice is one of ${TTS.VOICES.join(' ')}`);
  const engine = TTS.create(ort(), { cfg: json('voices', 'onnx/tts.json'), indexer: json('voices', 'onnx/unicode_indexer.json'),
    dp: await session('voices', 'onnx/duration_predictor.onnx'), te: await session('voices', 'onnx/text_encoder.onnx'),
    ve: await session('voices', 'onnx/vector_estimator.onnx'), voc: await session('voices', 'onnx/vocoder.onnx') });
  const samples = await engine.speak(text, lang, engine.style(json('voices', `voice_styles/${voice}.json`)), { steps, speed });
  return { samples, sr: engine.sr };
}
export async function transcribe(samples, sr, lang = 'fr') {
  need('dictation');
  const engine = STT.create(ort(), { enc: await session('dictation', 'onnx/encoder_model_quantized.onnx'), dec: await session('dictation', 'onnx/decoder_model_merged_quantized.onnx'),
    vocab: json('dictation', 'vocab.json'), gen: json('dictation', 'generation_config.json') });
  return engine.transcribe(samples, sr, lang);
}
