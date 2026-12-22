import fs from 'node:fs';
import vm from 'node:vm';

// The same plain scripts serve the browser and Node; evaluate them in this realm.
export function load() {
  for (const f of ['engine.js', 'site.js', 'guide.js']) {
    const url = new URL(`../src/${f}`, import.meta.url);
    vm.runInThisContext(fs.readFileSync(url, 'utf8'), { filename: f });
  }
  return globalThis;
}
