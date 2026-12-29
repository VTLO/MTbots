#!/usr/bin/env node
// M3diaWorkshop — MTbot#5, the autonomous worker. A media file in, a ready pack out.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { RECIPES, byId, defaults, packsFor, PACKS, probe, runRecipe, runPack, packFiles, zip, stem } from './src/engine.js';
import { nodeRunner } from './src/node-runner.js';

const HELP = `M3diaWorkshop — MTbot#5 (needs ffmpeg)

  node m3diaworkshop.mjs list [word]                     the ${RECIPES.length} runners
  node m3diaworkshop.mjs auto video.mp4 --out out        every pack that fits the file
  node m3diaworkshop.mjs pack social video.mp4           one pack: ${PACKS.map((p) => p.id).join(', ')}
  node m3diaworkshop.mjs run crf --in input=video.mp4 --set crf=28 --out out
  node m3diaworkshop.mjs watch folder --pack social      treat each new file of a folder
`;
const { values: o, positionals: [cmd, a, b] } = parseArgs({ allowPositionals: true, options: { out: { type: 'string', default: 'out' }, in: { type: 'string', multiple: true }, set: { type: 'string', multiple: true }, pack: { type: 'string' } } });
const runner = nodeRunner();
const file = (p) => { if (!fs.existsSync(p)) throw new Error(`no such file: ${p}`); return { name: path.basename(p), path: path.resolve(p) }; };
const pair = (s) => [s.slice(0, s.indexOf('=')), s.slice(s.indexOf('=') + 1)];

async function doPack(pack, f, info) {
  console.log(`\n${pack.en} · ${f.name}`);
  const res = await runPack(runner, pack, f, { info, onStep: (i, s) => { if (s.state !== 'run') console.log(`  ${{ ok: '✓', fail: '✗', skip: '—' }[s.state]} ${s.title}${s.why ? ` (${s.why})` : ''}`); } });
  const out = path.join(o.out, `${res.base}-${pack.id}.zip`);
  fs.mkdirSync(o.out, { recursive: true });
  fs.writeFileSync(out, zip(packFiles(res)));
  console.log(`  → ${out}`);
  if (res.steps.some((s) => s.state === 'fail')) process.exitCode = 1;
}

try {
  if (cmd === 'list') {
    for (const r of RECIPES.filter((r) => !a || `${r.id} ${r.title} ${r.section}`.toLowerCase().includes(a.toLowerCase())))
      console.log(`${r.id.padEnd(18)} ${r.title}\n${' '.repeat(19)}${r.inputs.map((i) => `--in ${i.key}=…`).join(' ')} ${r.params.map((p) => `${p.key}=${p.default}`).join(' ')}`);
  } else if (cmd === 'auto' && a) {
    const f = file(a), info = await probe(runner, f), packs = packsFor(info);
    if (!packs.length) throw new Error('ffmpeg finds no picture and no sound in this file');
    for (const p of packs) await doPack(p, f, info);
  } else if (cmd === 'pack' && a && b) {
    const p = PACKS.find((x) => x.id === a);
    if (!p) throw new Error(`unknown pack: ${a}`);
    await doPack(p, file(b));
  } else if (cmd === 'run' && byId[a]) {
    const r = byId[a], values = { ...defaults(r), ...Object.fromEntries((o.set || []).map(pair)) }, files = {};
    for (const [k, v] of (o.in || []).map(pair)) (files[k] ||= []).push(file(v));
    const res = await runRecipe(runner, r, { files, values });
    if (!res.ok) throw new Error(`${res.error}\n${res.log.split('\n').slice(-8).join('\n')}`);
    fs.mkdirSync(o.out, { recursive: true });
    for (const x of res.outputs) { fs.writeFileSync(path.join(o.out, x.name), x.data); console.log(path.join(o.out, x.name)); }
    if (r.outputKind === 'REPORT') console.log(res.log);
  } else if (cmd === 'watch' && a) {
    const p = PACKS.find((x) => x.id === (o.pack || 'social'));
    if (!p) throw new Error(`unknown pack: ${o.pack}`);
    fs.mkdirSync(a, { recursive: true });
    const done = new Set(fs.readdirSync(a)), sizes = new Map();
    console.log(`watching ${a} (${p.en}) — Ctrl+C to stop`);
    for (;;) {
      await new Promise((r) => setTimeout(r, 3000));
      for (const n of fs.readdirSync(a)) {
        const full = path.join(a, n);
        if (done.has(n) || !fs.statSync(full).isFile()) continue;
        const size = fs.statSync(full).size;
        if (sizes.get(n) !== size) { sizes.set(n, size); continue; }   // still being copied
        done.add(n);
        try { await doPack(p, file(full)); } catch (e) { console.error(`  error: ${e.message}`); }
      }
    }
  } else console.log(HELP);
} catch (e) {
  console.error(`error: ${e.message}`);
  process.exitCode = 1;
}
