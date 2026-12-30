#!/usr/bin/env node
// Xp3rt_Dev © VTLO · MIT
import fs from 'node:fs';
import path from 'node:path';
import { run, plan, ROLES, VERSION } from './src/engine.js';
import { preflight } from './src/rules.js';
import { EXAMPLE } from './src/brief.js';

const HELP = `Xp3rt_Dev ${VERSION} · MTbot #7
  new   [brief.json]                 write a brief to fill in
  plan  <brief.json>                 scope (MoSCoW) and store checks, nothing written
  build <brief.json> [--out dir]     Android + iOS projects, store pack, How-To, zip
        [--accept-custom-code]       needed when the brief holds your own Kotlin: read it first
Exit code of build: 0 ready · 2 built with points to fix before submitting · 1 stopped`;

const [cmd, file, ...rest] = process.argv.slice(2);
const flag = (n, d) => (rest.includes(n) ? rest[rest.indexOf(n) + 1] : d);
const print = (checks) => checks.filter((c) => c.level !== 'ok').forEach((c) => console.log(`  [${c.level}] ${c.text}`));
try {
  if (cmd === 'new') {
    const to = file || 'brief.json';
    fs.writeFileSync(to, `${JSON.stringify(EXAMPLE, null, 2)}\n`, { flag: 'wx' });
    console.log(`${to} written: replace the example with your business, then run build.`);
  } else if (cmd === 'plan' && file) {
    const { brief, backlog } = plan(JSON.parse(fs.readFileSync(file, 'utf8')));
    backlog.forEach((i) => console.log(`  ${i.priority.padEnd(6)} ${i.text}`));
    print(preflight(brief));
  } else if (cmd === 'build' && file) {
    const r = await run(JSON.parse(fs.readFileSync(file, 'utf8')), { acceptCustom: rest.includes('--accept-custom-code'), onStep: (id, note) => console.log(`${ROLES.find((x) => x[0] === id)[1].padEnd(30)} ${note}`) });
    print(r.checks);
    if (!r.ok) process.exit(1);
    const out = flag('--out', 'out');
    for (const f of r.files) {
      const to = path.join(out, r.name, f.path);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.writeFileSync(to, f.data);
      if (f.exec) fs.chmodSync(to, 0o755);
    }
    fs.writeFileSync(path.join(out, `${r.name}.zip`), r.pack());
    console.log(`${r.status.toUpperCase()}: ${path.join(out, r.name)} and ${r.name}.zip`);
    process.exit(r.status === 'ready' ? 0 : 2);
  } else console.log(HELP);
} catch (e) {
  console.error(`Xp3rt_Dev: ${e.message}`);
  process.exit(1);
}
