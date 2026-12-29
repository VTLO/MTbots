#!/usr/bin/env node
// Mark3ter — MTbot#3, the autonomous worker. A config (or a folder of configs) in, a marketing pack out.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { run, packFiles, packName, zip, WORKFLOWS } from './src/engine.js';

const HELP = `Mark3ter — MTbot#3

  node mark3ter.mjs examples/boulangerie --out out            a folder: config.json + <script-id>.csv exports
  node mark3ter.mjs project.json --out out [--workflow wf-audit]
  node mark3ter.mjs --line "Name, activity à City, site.fr, 800 €/mois" --out out
  add --watch to rebuild whenever the config or an export changes

Workflows: ${WORKFLOWS.map((w) => w.id).join(', ')}`;

function read(target) {
  const dir = fs.statSync(target).isDirectory();
  const config = JSON.parse(fs.readFileSync(dir ? path.join(target, 'config.json') : target, 'utf8'));
  // Any <script-id>.csv beside a folder config is fed to that script.
  if (dir) for (const f of fs.readdirSync(target)) if (f.endsWith('.csv')) {
    config.scripts ||= {};
    (config.scripts[f.slice(0, -4)] ||= {}).csv = fs.readFileSync(path.join(target, f), 'utf8');
  }
  return config;
}

async function build(config, out) {
  const res = await run(config);
  fs.mkdirSync(out, { recursive: true });
  const file = path.join(out, packName(res));
  fs.writeFileSync(file, zip(packFiles(res, config)));
  console.log(`${file}: ${res.results.length} scripts — ${res.own} on your data, ${res.demo} demonstrations`);
}

try {
  const { values: o, positionals: [target] } = parseArgs({ allowPositionals: true, options: { out: { type: 'string', default: 'out' }, line: { type: 'string' }, workflow: { type: 'string' }, watch: { type: 'boolean' } } });
  if (!target && !o.line) console.log(HELP);
  else {
    const go = () => build({ ...(target ? read(target) : {}), ...(o.line ? { line: o.line } : {}), ...(o.workflow ? { workflow: o.workflow } : {}) }, o.out);
    await go();
    if (o.watch && target) {
      let timer;
      console.log(`watching ${target} — Ctrl+C to stop`);
      fs.watch(target, () => { clearTimeout(timer); timer = setTimeout(() => go().catch((e) => console.error(`error: ${e.message}`)), 300); });
    }
  }
} catch (e) {
  console.error(`error: ${e.message}`);
  process.exitCode = 1;
}
