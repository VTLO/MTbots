#!/usr/bin/env node
// ProCh3ck — MTbot#4, the autonomous worker. A business in, a market check and a commercial pack out.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { run, packFiles, newSince, slug, zip } from './src/engine.js';
import { checkSite } from './src/site.js';

const HELP = `ProCh3ck — MTbot#4

  node proch3ck.mjs "Name, activity à City" [--radius 10] [--naf 10.71C] --out out
  node proch3ck.mjs examples/config.json --out out
  --site URL        check a public website (repeat for yours and competitors')
  --every HOURS     keep running and report the businesses that appear between two scans

Node 22.2+. Behind a proxy, set NODE_USE_ENV_PROXY=1.`;

async function build(config, out) {
  fs.mkdirSync(out, { recursive: true });
  const res = await run(config, { onPage: (p, n, found) => process.stdout.write(`\rregistry page ${p}/${n} · ${found} found `) });
  const state = path.join(out, `${slug(res.project.name)}.market.json`);
  const previous = fs.existsSync(state) ? JSON.parse(fs.readFileSync(state, 'utf8')) : null;
  // Comparable only when the question did not change.
  const same = previous && previous.naf === res.market.naf && previous.radius === res.market.radius && previous.centre.code === res.market.centre.code;
  const sites = [];
  for (const url of config.sites || []) sites.push(await checkSite(url));
  const extra = { sites, ...(same ? { fresh: newSince(previous, res.market) } : {}) };
  const file = path.join(out, `proch3ck-${slug(res.project.name)}.zip`);
  fs.writeFileSync(file, zip(packFiles(res, config, extra)));
  fs.writeFileSync(state, JSON.stringify(res.market));
  console.log(`\n${file}: ${res.s.count} ${res.trade} within ${res.market.radius} km of ${res.market.centre.name}${same ? ` · ${extra.fresh.length} new since ${previous.date}` : ''}`);
}

try {
  const { values: o, positionals: [target] } = parseArgs({ allowPositionals: true, options: { out: { type: 'string', default: 'out' }, radius: { type: 'string' }, naf: { type: 'string' }, site: { type: 'string', multiple: true }, every: { type: 'string' } } });
  if (!target) console.log(HELP);
  else {
    const base = target.endsWith('.json') ? JSON.parse(fs.readFileSync(target, 'utf8')) : { line: target };
    const config = { ...base, ...(o.radius ? { radius: Number(o.radius) } : {}), ...(o.naf ? { naf: o.naf } : {}), ...(o.site ? { sites: o.site } : {}) };
    await build(config, o.out);
    const hours = Number(o.every);
    if (hours > 0) {
      console.log(`next scan in ${Math.max(1, hours)} h — Ctrl+C to stop`);
      setInterval(() => build(config, o.out).catch((e) => console.error(`error: ${e.message}`)), Math.max(1, hours) * 3600e3);
    }
  }
} catch (e) {
  console.error(`\nerror: ${e.message}`);
  process.exitCode = 1;
}
