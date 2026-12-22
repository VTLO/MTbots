#!/usr/bin/env node
// WiBi autonomous worker: node wibi.mjs <config.json|folder> [...] [--out dir] [--watch]
import fs from 'node:fs';
import path from 'node:path';
import { load } from './tools/load.mjs';

const { WiBi, WiBiCore: C } = load();
const args = process.argv.slice(2);
let out = 'out', watch = false;
const inputs = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--out') out = args[++i];
  else if (args[i] === '--watch') watch = true;
  else inputs.push(args[i]);
}
if (!inputs.length || !out) {
  console.log(`WiBi ${C.VERSION} — MTbot#1\nusage: node wibi.mjs <config.json | folder> [...] [--out dir] [--watch]`);
  process.exit(2);
}

const jobs = () => inputs.flatMap(p => fs.statSync(p).isDirectory()
  ? fs.readdirSync(p).filter(f => f.endsWith('.json')).sort().map(f => path.join(p, f)) : [p]);

// Image paths in a config are resolved from the config's own folder and may not leave it.
function image(dir, ref) {
  const file = path.resolve(dir, String(ref.path || ref));
  const rel = path.relative(fs.realpathSync(dir), fs.realpathSync(file));
  if (rel.startsWith('..') || path.isAbsolute(rel)) throw new Error(`image outside the config folder: ${ref.path || ref}`);
  return { name: path.basename(file), data: new Uint8Array(fs.readFileSync(file)) };
}

async function run(file) {
  const t0 = Date.now();
  try {
    const cfg = JSON.parse(fs.readFileSync(file, 'utf8')), dir = path.dirname(path.resolve(file));
    cfg.images = (cfg.images || []).filter(i => typeof i === 'string' || i.path).map(i => image(dir, i));
    cfg.logo = cfg.logo && (typeof cfg.logo === 'string' || cfg.logo.path) ? image(dir, cfg.logo) : undefined;
    const r = await WiBi.build(cfg);
    fs.mkdirSync(out, { recursive: true });
    const target = path.join(out, r.filename);
    fs.writeFileSync(target, r.zip);
    console.log(`✓ ${file} → ${target}  score ${r.score}/100  ${Date.now() - t0} ms`);
    r.checks.filter(c => !c.ok).forEach(c => console.log(`  ✗ ${c.en}: ${c.detail}`));
    r.warnings.forEach(w => console.log(`  ! ${w.en}`));
    return true;
  } catch (e) {
    console.error(`✗ ${file}: ${e.errors ? e.errors.map(x => `${x.field} (${x.code})`).join(', ') : e.message}`);
    return false;
  }
}

const seen = new Map();
async function pass() {
  let ok = true;
  for (const f of jobs()) {
    const m = fs.statSync(f).mtimeMs;
    if (seen.get(f) === m) continue;
    seen.set(f, m);
    ok = await run(f) && ok;
  }
  return ok;
}

const ok = await pass();
if (watch) {
  console.log('… watching (Ctrl+C to stop)');
  const loop = async () => { try { await pass(); } catch (e) { console.error(e.message); } setTimeout(loop, 2000); };
  setTimeout(loop, 2000);
} else process.exitCode = ok ? 0 : 1;
