// Regenerate src/vendor/gatekeep3r.js from GateKeep3r's engine (run after changing it): node tools/vendor-gate.mjs
import fs from 'node:fs';
import { build } from '../../gatekeep3r/node_modules/esbuild/lib/main.js';

const out = await build({ entryPoints: [new URL('../../gatekeep3r/src/engine.js', import.meta.url).pathname], bundle: true, format: 'iife', globalName: 'WiBiGate', target: 'es2020', write: false, charset: 'utf8', legalComments: 'none' });
fs.writeFileSync(new URL('../src/vendor/gatekeep3r.js', import.meta.url), `/* Generated from gatekeep3r/src by tools/vendor-gate.mjs. Do not edit. © VTLO */\n${out.outputFiles[0].text}`);
console.log('src/vendor/gatekeep3r.js');
