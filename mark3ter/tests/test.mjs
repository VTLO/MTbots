import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { run, packFiles, zip, analyserLigne, RUNNERS, WORKFLOWS } from '../src/engine.js';

const LINE = 'Boulangerie Exemple, boulangerie à Lyon, example.com, 600 €/mois, CPA cible 8 €';

test('one line → fields', () => {
  const d = analyserLigne(LINE);
  assert.deepEqual([d.entreprise, d.ville, d.budget_mensuel, d.cpa_cible], ['Boulangerie Exemple', 'Lyon', 600, 8]);
});

test('all 64 scripts run; own results never carry the demo business', async () => {
  const res = await run({ line: LINE });
  assert.equal(res.results.length, 64);
  assert.equal(RUNNERS.length, 64);
  assert.ok(res.own > 0 && res.demo > 0);
  for (const f of packFiles(res, { line: LINE }).filter((f) => f.path.startsWith('1-'))) assert.doesNotMatch(f.data, /Plomb|plomb|Alpes|Grenoble|312 avis|4,8\/5/, f.path);
});

test('demonstrations are labelled and ship no importable file', async () => {
  const res = await run({ line: LINE });
  const demo = packFiles(res, {}).filter((f) => f.path.startsWith('2-'));
  assert.ok(demo.length > 0);
  for (const f of demo) { assert.match(f.path, /resultat\.txt$/); assert.match(f.data, /^DÉMONSTRATION/); }
});

test('an export turns a demonstration into your result', async () => {
  const csv = fs.readFileSync(new URL('../examples/boulangerie/ngram-termes.csv', import.meta.url), 'utf8');
  const res = await run({ line: LINE, scripts: { 'ngram-termes': { csv } } });
  assert.equal(res.results.find((x) => x.r.id === 'ngram-termes').mode, 'own');
});

test('a half-answered checklist stays a demonstration', async () => {
  const res = await run({ line: LINE, scripts: { 'audit-checklist': { rep: { a0: 'o' } } } });
  assert.equal(res.results.find((x) => x.r.id === 'audit-checklist').mode, 'demo');
});

test('workflows, missing name, zip', async () => {
  for (const w of WORKFLOWS) assert.equal((await run({ line: LINE, workflow: w.id })).results.length, w.etapes.length);
  await assert.rejects(run({ line: '600 €/mois' }), /business name/);
  await assert.rejects(run({ line: LINE, workflow: 'nope' }), /unknown workflow/);
  const z = zip([{ path: 'a.txt', data: 'é' }]);
  assert.deepEqual([...z.slice(0, 4)], [0x50, 0x4b, 3, 4]);
});
