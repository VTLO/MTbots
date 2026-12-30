import fs from 'node:fs';
import vm from 'node:vm';

// The same plain scripts serve the browser and Node; evaluate them in this realm.
export function load() {
  const read = f => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  globalThis.WiBiFx = read('fx.js');
  for (const f of ['engine.js', 'vendor/gatekeep3r.js', 'vendor/startbootstrap.js', 'templates.js', 'site.js', 'guide.js']) {
    vm.runInThisContext(read(f), { filename: f });
  }
  return globalThis;
}
