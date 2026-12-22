// Inline src/ into one self-contained file: dist/WiBi.html
import fs from 'node:fs';
const src = f => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
let html = src('app.html').replace('<link rel="stylesheet" href="app.css">', () => `<style>\n${src('app.css')}</style>`);
// The motion library is shipped to generated sites, so it is embedded as a string.
html = html.replace('<script src="engine.js"></script>', () => `<script>window.WiBiFx=${JSON.stringify(src('fx.js')).replace(/<\//g, '<\\/')};</script>\n<script src="engine.js"></script>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${src(f).replace(/<\/script/g, '<\\/script')}</script>`);
fs.mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../dist/WiBi.html', import.meta.url), html);
console.log(`dist/WiBi.html ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);

// Same file, zipped: a .zip downloads straight from GitHub, an .html link only displays its source.
const { load } = await import('./load.mjs');
const { WiBiCore } = load();
fs.writeFileSync(new URL('../dist/WiBi.zip', import.meta.url), await WiBiCore.zip([{ path: 'WiBi.html', data: html }]));
console.log('dist/WiBi.zip');
