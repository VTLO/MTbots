// Inline src/ and the pronouncing dictionary into one self-contained file: dist/Voic3r.html (and a zip of it).
import fs from 'node:fs';
import zlib from 'node:zlib';

const url = f => new URL(`../src/${f}`, import.meta.url);
const src = f => fs.readFileSync(url(f), 'utf8');
const script = code => `<script>\n${code.replace(/<\/script/g, '<\\/script')}</script>`;

const engine = ['g2p.js', 'dsp.js', 'synth.js', 'clone.js', 'worker.js'].map(src).join('\n');
// Poppins (SIL Open Font License) is embedded so the page looks the same offline.
const fonts = `/*\n${src('vendor/LICENSE-poppins')}*/\n` + [300, 500].map(w => `@font-face{font-family:Poppins;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(url(`vendor/poppins-latin-${w}-normal.woff2`)).toString('base64')}) format("woff2")}`).join('\n');
let html = src('app.html').replace('<link rel="stylesheet" href="app.css">', () => `<style>\n${fonts}\n${src('app.css')}</style>`);
// The neural side: ONNX Runtime, the two models' code and the pinned file list run in their own worker.
const neural = ['vendor/ort.iife.js', 'manifest.js', 'tts.js', 'stt.js', 'neural.js'].map(src).join('\n;\n');
const wasm = fs.readFileSync(url('vendor/ort-wasm-simd-threaded.wasm.gz')).toString('base64');
const data = `/*\n${src('vendor/NOTICE-cmudict.txt')}*/\nwindow.Voic3rWorker=${JSON.stringify(engine)};\n/*\n${src('vendor/NOTICE-onnxruntime.txt')}*/\nwindow.Voic3rNeural=${JSON.stringify(neural)};\nwindow.Voic3rWasm="${wasm}";\nwindow.Voic3rDict="${fs.readFileSync(url('vendor/cmudict.txt.gz')).toString('base64')}";\n`;
html = html.replace('<script src="prompts.js"></script>', () => `${script(data)}\n${script(src('tts.js'))}\n${script(src('prompts.js'))}`)
  .replace('<script src="app.js"></script>', () => script(src('app.js')));
fs.mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../dist/Voic3r.html', import.meta.url), html);

// Minimal deflate zip with one entry: a .zip downloads straight from GitHub.
const raw = Buffer.from(html), comp = zlib.deflateRawSync(raw, { level: 9 }), name = Buffer.from('Voic3r.html'), crc = zlib.crc32(raw);
const head = (sig, central) => {
  const b = Buffer.alloc(central ? 46 : 30); let o = 0;
  const u16 = v => { b.writeUInt16LE(v, o); o += 2; }, u32 = v => { b.writeUInt32LE(v >>> 0, o); o += 4; };
  u32(sig); if (central) u16(20); u16(20); u16(0); u16(8); u16(0); u16(0x21); u32(crc); u32(comp.length); u32(raw.length); u16(name.length); u16(0);
  if (central) { u16(0); u16(0); u16(0); u32(0); u32(0); }
  return b;
};
const local = [head(0x04034b50), name, comp], dir = [head(0x02014b50, true), name];
const size = list => list.reduce((n, b) => n + b.length, 0), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(size(dir), 12); end.writeUInt32LE(size(local), 16);
fs.writeFileSync(new URL('../dist/Voic3r.zip', import.meta.url), Buffer.concat([...local, ...dir, end]));
console.log(`dist/Voic3r.html ${(raw.length / 1024).toFixed(0)} KB, dist/Voic3r.zip`);
