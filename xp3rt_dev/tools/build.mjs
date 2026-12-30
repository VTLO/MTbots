// Bundle src/ into one self-contained file: dist/Xp3rt_Dev.html (and a zip of it with its note).
import fs from 'node:fs';
import { build } from 'esbuild';
import { zip } from '../src/zip.js';

const at = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => fs.readFileSync(at(p), 'utf8');
const out = await build({ entryPoints: [at('src/app.js').pathname], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none', charset: 'utf8' });
const js = `/* Xp3rt_Dev © VTLO · MIT · source: https://github.com/VTLO/MTbots/tree/main/xp3rt_dev · includes the Gradle Wrapper (Apache-2.0) */\n${out.outputFiles[0].text}`.replace(/<\/script/gi, '<\\/script');
const html = read('src/app.html').replace('/*__CSS__*/', () => read('src/app.css')).replace('/*__JS__*/', () => js);
const note = `Xp3rt_Dev\n\n1. Double-click Xp3rt_Dev.html.\n2. Plan: describe your business, your own screens (bookings, stock, quotes) and, if you wish, your own Kotlin. Build: run the squad and download your pack.\n3. Unzip your pack and follow HOW-TO-FINALIZE.md (A-LIRE-FINALISER.md in French).\n\n---\nFR : ouvrez Xp3rt_Dev.html, remplissez, lancez l'équipe, puis suivez la note dans votre dossier.\n`;
fs.mkdirSync(at('dist'), { recursive: true });
fs.writeFileSync(at('dist/Xp3rt_Dev.html'), html);
fs.writeFileSync(at('dist/Xp3rt_Dev.zip'), zip([{ path: 'Xp3rt_Dev/Xp3rt_Dev.html', data: html }, { path: 'Xp3rt_Dev/HOW-TO.txt', data: note }, { path: 'Xp3rt_Dev/LICENSE', data: read('../LICENSE') }]));
console.log(`dist/Xp3rt_Dev.html ${Math.round(html.length / 1024)} KB, dist/Xp3rt_Dev.zip`);
