// Bundle the hub and the seven bots into one offline file: dist/MTBots_Teamwork.html (and a zip of it).
import fs from 'node:fs';
import zlib from 'node:zlib';
import { build } from 'esbuild';
import { BOTS } from '../src/bots.js';
import { zip } from '../../gatekeep3r/src/zip.js';
import { markdown } from './markdown.mjs';

const at = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => fs.readFileSync(at(p), 'utf8');
const VERSION = JSON.parse(read('package.json')).version;
const out = await build({ entryPoints: [at('src/app.js').pathname], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none', charset: 'utf8',
  nodePaths: [at('node_modules').pathname],
  plugins: [{ name: 'worker-as-text', setup: (b) => b.onLoad({ filter: /worker\.js$/ }, (a) => (a.path.endsWith('m3diaworkshop/src/worker.js') ? { contents: fs.readFileSync(a.path, 'utf8'), loader: 'text' } : undefined)) }] });
const js = `/* MTBots_Teamwork © VTLO · GPL-3.0 · source: https://github.com/VTLO/MTbots */\n${out.outputFiles[0].text}`.replace(/<\/script/gi, '<\\/script');

const holder = (type, id, body) => `<script type="${type}" id="${id}">${body.replace(/<\/script/gi, '<\\/script')}</script>`;
// The part of the root README that describes one bot, for a bot without a README of its own.
const section = (file, name) => { const t = read(file), a = t.indexOf(`\n## ${name} —`), b = t.indexOf('\n## ', a + 4); return t.slice(a + 1, b < 0 ? undefined : b); };
const parts = [holder('image/svg+xml', 'art-hq', read('../assets/banner-mtbots.svg')), holder('image/svg+xml', 'art-hq-fr', read('../assets/banner-mtbots-fr.svg'))];
for (const b of BOTS) {
  parts.push(holder('image/svg+xml', `art-${b.id}`, read(`../assets/${b.art}`)));
  for (const lang of ['en', 'fr']) {
    const name = lang === 'fr' ? 'README.fr.md' : 'README.md';
    const own = fs.existsSync(at(`../${b.dir}/${name}`));
    parts.push(holder('text/html', `guide-${b.id}-${lang}`, markdown(own ? read(`../${b.dir}/${name}`) : section(`../${name}`, b.name), b.dir)));
  }
  const html = fs.readFileSync(at(`../${b.dir}/dist/${b.name}.html`));
  parts.push(holder('application/gzip-base64', `bot-${b.id}`, zlib.gzipSync(html, { level: 9 }).toString('base64')));
}
const html = read('src/app.html').replace('<html lang="en">', `<html lang="en" data-version="${VERSION}">`)
  .replace('/*__CSS__*/', () => read('src/app.css')).replace('<!--__DATA__-->', () => parts.join('\n')).replace('/*__JS__*/', () => js);
fs.mkdirSync(at('dist'), { recursive: true });
fs.writeFileSync(at('dist/MTBots_Teamwork.html'), html);
fs.writeFileSync(at('dist/MTBots_Teamwork.zip'), zip([{ path: 'MTBots_Teamwork.html', data: html }, { path: 'LICENSE', data: read('LICENSE') }, { path: 'NOTICE.txt', data: read('NOTICE.txt') }]));
console.log(`dist/MTBots_Teamwork.html ${(Buffer.byteLength(html) / 1048576).toFixed(1)} MB, zip ${(fs.statSync(at('dist/MTBots_Teamwork.zip')).size / 1048576).toFixed(1)} MB`);
