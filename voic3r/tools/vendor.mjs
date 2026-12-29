// Pack the CMU Pronouncing Dictionary into src/vendor/cmudict.txt.gz.
// Usage: npm pack cmu-pronouncing-dictionary && tar xzf *.tgz && node tools/vendor.mjs package/index.js
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const { dictionary } = await import(pathToFileURL(path.resolve(process.argv[2])));
const text = Object.entries(dictionary)
  .filter(([w]) => /^[a-z][a-z']*$/.test(w))
  .map(([w, p]) => `${w} ${p}`).join('\n');
fs.writeFileSync(new URL('../src/vendor/cmudict.txt.gz', import.meta.url), zlib.gzipSync(text, { level: 9 }));
console.log(`${text.split('\n').length} words`);
