import test from 'node:test';
import assert from 'node:assert/strict';
import { run, resolve, parseLine, packFiles, competitorsCsv, newSince, report, scan } from '../src/engine.js';
import { allowed, grade } from '../src/site.js';
import { followDates } from '../src/playbooks.js';

/* Fictitious registry answers: no real business, no network. */
const unit = (n, more = {}) => ({
  siren: String(n), etat_administratif: 'A', nom_complet: `Exemple ${n}`, nom_raison_sociale: `EXEMPLE ${n}`, nature_juridique: '5710', statut_diffusion: 'O',
  date_creation: '2015-03-01', nombre_etablissements_ouverts: 1, dirigeants: [{ nom: 'PERSONNE', prenoms: 'SECRETE' }], finances: null, complements: {},
  matching_etablissements: [{ etat_administratif: 'A', activite_principale: '43.22A', latitude: '45.19', longitude: '5.72', libelle_commune: 'GRENOBLE', commune: '38185', date_creation: '2015-03-01', statut_diffusion_etablissement: 'O' }], siege: null, ...more,
});
const UNITS = [unit(1), unit(2, { nature_juridique: '1000', nom_complet: 'PRIVE PERSONNE' }), unit(3, { etat_administratif: 'C' }), unit(4, { statut_diffusion: 'P' }), unit(5, { nom_raison_sociale: '=CMD()' })];
const fake = (units) => async (url) => ({ ok: true, status: 200, json: async () => (url.includes('geo.api') ? [{ nom: 'Grenoble', code: '38185', codeDepartement: '38', population: 150000, centre: { coordinates: [5.72, 45.19] } }] : { total_results: units.length, total_pages: 1, results: units }) });
const opts = (units = UNITS) => ({ fetcher: fake(units), wait: async () => {} });
const CFG = { line: 'Acme, plombier à Grenoble' };

test('line and trade', () => {
  assert.deepEqual(parseLine(CFG.line), { name: 'Acme', activity: 'plombier', city: 'Grenoble' });
  assert.equal(resolve(CFG).naf, '43.22A');
  assert.equal(resolve({ ...CFG, naf: '1071c' }).naf, '10.71C');
  assert.throws(() => resolve({ line: 'Acme, astronaute à Grenoble' }), /NAF/);
});

test('closed excluded; people never listed or kept', async () => {
  const res = await run(CFG, opts());
  assert.equal(res.s.count, 4);
  assert.equal(res.market.businesses.filter((b) => b.listed).length, 2);
  const everything = JSON.stringify(packFiles(res, CFG));
  assert.doesNotMatch(everything, /PRIVE|SECRETE|Exemple 4/);
  assert.match(competitorsCsv(res), /'=CMD\(\)/);
});

test('modules wait for your figures, then compute', async () => {
  const empty = await run(CFG, opts());
  assert.equal(empty.playbooks.find((p) => p.id === 'pricing').basis, 'waiting');
  const res = await run({ ...CFG, you: { cost: 100, margin: 50, price: 200, goal: 1000, winrate: 50 } }, opts());
  assert.match(res.playbooks.find((p) => p.id === 'pricing').items.join(' '), /200 €.*\b25 % de plus/);
  assert.match(res.playbooks.find((p) => p.id === 'pipeline').items[0], /^5 ventes/);
});

test('new businesses between two scans; unknown host and bad code fail clearly', async () => {
  const a = await run(CFG, opts([unit(1)])), b = await run(CFG, opts([unit(1), unit(9)]));
  assert.deepEqual(newSince(a.market, b.market).map((x) => x.siren), ['9']);
  await assert.rejects(scan({ city: 'Grenoble', naf: 'x' }, opts()), /NAF/);
  await assert.rejects(run(CFG, { fetcher: async () => ({ ok: false, status: 400 }), wait: async () => {} }), /answered 400/);
});

test('report escapes names', async () => {
  const res = await run({ line: '<img src=x>, plombier à Grenoble' }, opts());
  assert.doesNotMatch(report(res), /<img src=x>/);
});

test('website check rules', () => {
  assert.equal(allowed('User-agent: *\nDisallow: /', '/'), false);
  assert.equal(allowed('User-agent: other\nDisallow: /', '/'), true);
  assert.equal(grade('<title>Plombier à Grenoble 7j/7</title><h1>x</h1>', { https: true, ms: 100 }).score, 40);
});

test('deal qualification and follow-up calendar', async () => {
  const q = Object.fromEntries(['q_pain', 'q_metric', 'q_buyer', 'q_criteria', 'q_process', 'q_paper', 'q_champion', 'q_rival'].map((k) => [k, 2]));
  const cfg = { ...CFG, you: { ...q, q_buyer: 0, quote_date: '2027-01-07' } };
  const res = await run(cfg, opts());
  assert.match(res.playbooks.find((p) => p.id === 'qualify').items.join(' '), /14 \/ 16.*décide/);
  assert.deepEqual(followDates('2027-01-07').map((s) => s.date), ['2027-01-11', '2027-01-12', '2027-01-18', '2027-01-27', '2027-02-08']);
  assert.equal(followDates('2027-02-30'), null);
  const ics = packFiles(res, cfg).find((f) => f.path === 'relances.ics').data;
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 5);
  assert.ok(!packFiles(await run(CFG, opts()), CFG).some((f) => f.path === 'relances.ics'));
});
