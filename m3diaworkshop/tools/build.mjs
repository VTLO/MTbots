// Bundle src/ and the ffmpeg core into one offline file: dist/M3diaWorkshop.html (and a zip of it).
import fs from 'node:fs';
import zlib from 'node:zlib';
import { build } from 'esbuild';

const at = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => fs.readFileSync(at(p), 'utf8');
const out = await build({ entryPoints: [at('src/app.js').pathname], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none', charset: 'utf8', loader: { '.js': 'js' },
  plugins: [{ name: 'worker-as-text', setup: (b) => b.onLoad({ filter: /worker\.js$/ }, (a) => (a.path.endsWith('src/worker.js') ? { contents: fs.readFileSync(a.path, 'utf8'), loader: 'text' } : undefined)) }] });
const js = `/* M3diaWorkshop © VTLO · GPL-3.0 · source: https://github.com/VTLO/MTbots/tree/main/m3diaworkshop */\n${out.outputFiles[0].text}`.replace(/<\/script/gi, '<\\/script');
const gz = (p) => zlib.gzipSync(fs.readFileSync(at(p)), { level: 9 }).toString('base64');
const presets = Object.fromEntries(fs.readdirSync(at('src/presets')).map((n) => [n.replace('.ffpreset', ''), read(`src/presets/${n}`)]));
const asset = (id, body) => `<script type="application/octet-stream" id="${id}">${body}</script>`;
const assets = [asset('core-js', gz('node_modules/@ffmpeg/core/dist/umd/ffmpeg-core.js')), asset('core-wasm', gz('node_modules/@ffmpeg/core/dist/umd/ffmpeg-core.wasm')), asset('font', fs.readFileSync(at('src/DejaVuSans.ttf')).toString('base64')), asset('presets', JSON.stringify(presets))].join('\n');
const html = read('src/app.html').replace('/*__CSS__*/', () => read('src/app.css')).replace('<!--__ASSETS__-->', () => assets).replace('/*__JS__*/', () => js);
fs.mkdirSync(at('dist'), { recursive: true });
fs.writeFileSync(at('dist/M3diaWorkshop.html'), html);
/* zipped with real compression */
const NOTICE = `M3diaWorkshop (c) VTLO, GPL-3.0-or-later (see LICENSE).
Source: https://github.com/VTLO/MTbots/tree/main/m3diaworkshop
Contains @ffmpeg/core 0.12.10 (FFmpeg with x264, x265 and others), GPL-2.0-or-later.
Its source and build scripts: https://github.com/ffmpegwasm/ffmpeg.wasm
Font DejaVu Sans: see below. First recipes come from a cheatsheet (c) Julien Le Coupanec, MIT.

`;
fs.writeFileSync(at('dist/NOTICE.txt'), NOTICE + read('src/LICENSE-DejaVu.txt') + '\n' + read('LICENSE-ffmpeg.sh.txt'));
fs.rmSync(at('dist/M3diaWorkshop.zip'), { force: true });
const { execFileSync } = await import('node:child_process');
fs.copyFileSync(at('LICENSE'), at('dist/LICENSE'));
execFileSync('zip', ['-q', '-9', '-X', 'M3diaWorkshop.zip', 'M3diaWorkshop.html', 'LICENSE', 'NOTICE.txt'], { cwd: at('dist').pathname });
fs.rmSync(at('dist/LICENSE'));
console.log(`dist/M3diaWorkshop.html ${(html.length / 1048576).toFixed(1)} MB, zip ${(fs.statSync(at('dist/M3diaWorkshop.zip')).size / 1048576).toFixed(1)} MB`);
