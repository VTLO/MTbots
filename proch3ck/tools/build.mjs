// Bundle src/ into one self-contained file: dist/ProCh3ck.html (and a zip of it).
import fs from 'node:fs';
import { build } from 'esbuild';
import { zip } from '../src/engine.js';

const at = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => fs.readFileSync(at(p), 'utf8');
const out = await build({ entryPoints: [at('src/app.js').pathname], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none', charset: 'utf8' });
const js = `/* ProCh3ck © VTLO · MIT · source: https://github.com/VTLO/MTbots/tree/main/proch3ck */\n${out.outputFiles[0].text}`.replace(/<\/script/gi, '<\\/script');
const html = read('src/app.html').replace('/*__CSS__*/', () => read('src/app.css')).replace('/*__JS__*/', () => js);
fs.mkdirSync(at('dist'), { recursive: true });
fs.writeFileSync(at('dist/ProCh3ck.html'), html);
fs.writeFileSync(at('dist/ProCh3ck.zip'), zip([{ path: 'ProCh3ck.html', data: html }, { path: 'LICENSE', data: read('../LICENSE') }, { path: 'LICENSE-third-party.txt', data: read('LICENSE-third-party.txt') }]));
console.log(`dist/ProCh3ck.html ${Math.round(html.length / 1024)} KB, dist/ProCh3ck.zip`);
