// Bundle src/ into one self-contained file: dist/Mark3ter.html (and a zip of it).
import fs from 'node:fs';
import { build } from 'esbuild';
import { zip } from '../src/engine.js';

const at = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => fs.readFileSync(at(p), 'utf8');
const out = await build({ entryPoints: [at('src/app.js').pathname], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none', charset: 'utf8' });
const js = `/* Mark3ter © VTLO · GPL-3.0 · source: https://github.com/VTLO/MTbots/tree/main/mark3ter */\n${out.outputFiles[0].text}`.replace(/<\/script/gi, '<\\/script');
const html = read('src/app.html').replace('/*__CSS__*/', () => read('src/app.css')).replace('/*__JS__*/', () => js);
fs.mkdirSync(at('dist'), { recursive: true });
fs.writeFileSync(at('dist/Mark3ter.html'), html);
fs.writeFileSync(at('dist/Mark3ter.zip'), zip([{ path: 'Mark3ter.html', data: html }, { path: 'LICENSE', data: read('LICENSE') }]));
console.log(`dist/Mark3ter.html ${Math.round(html.length / 1024)} KB, dist/Mark3ter.zip`);
