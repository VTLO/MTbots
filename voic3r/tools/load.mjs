import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';

// The same plain scripts serve the browser and Node; evaluate them in this realm.
export function load() {
  const url = f => new URL(`../src/${f}`, import.meta.url);
  for (const f of ['g2p.js', 'dsp.js', 'synth.js', 'clone.js']) vm.runInThisContext(fs.readFileSync(url(f), 'utf8'), { filename: f });
  globalThis.Voic3r.setDictionary(zlib.gunzipSync(fs.readFileSync(url('vendor/cmudict.txt.gz'))).toString());
  return globalThis.Voic3r;
}
