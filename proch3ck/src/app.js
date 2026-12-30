/* ProCh3ck — interface. © VTLO · MIT. */
import { run, analyse, resolve, packFiles, slug, zip, TRADES, PLAYBOOKS, FIELDS, tradeOf, labelOf, parseLine, eur, SOURCE_NOTE } from './engine.js';

const $ = (s) => document.querySelector(s);
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) k.startsWith('on') ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null)); return e; };
const svg = (tag, attrs, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('proch3ck.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('proch3ck.' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } } };

const T = {
  sub: ['the professional grade business check — live data, code only', 'le check commercial de niveau pro — données en direct, du code'],
  trade: ['Activity code (NAF)', 'Code d’activité (NAF)'], radius: ['Radius', 'Rayon'], launch: ['Check my market', 'Analyser mon marché'],
  ph: ['Name, activity à City — e.g. Acme, plombier à Grenoble', 'Nom, activité à Ville — ex. Acme, plombier à Grenoble'],
  guess: ['Sector found:', 'Secteur reconnu :'], noguess: ['Unknown trade: type its NAF code.', 'Métier inconnu : saisissez son code NAF.'],
  mine: ['My figures (unlocks more modules)', 'Mes chiffres (débloque d’autres modules)'], mineNote: ['Stays in your browser. Only the activity code and a map point are sent to the public registry.', 'Reste dans votre navigateur. Seuls le code d’activité et un point sur la carte partent vers le registre public.'],
  chart: ['Businesses open today, by year of opening', 'Établissements ouverts aujourd’hui, par année d’ouverture'],
  all: ['All', 'Tous'], sole: ['Sole traders', 'Entreprises individuelles'], chain: ['3 sites or more', '3 sites ou plus'],
  k1: ['Competitors', 'Concurrents'], k2: ['Opened < 3 years', 'Ouverts < 3 ans'], k3: ['Median age', 'Âge médian'], k4: ['Median published revenue', 'CA médian publié'], years: ['years', 'ans'],
  suite: ['Commercial suite', 'Suite commerciale'], near: ['Closest ones', 'Les plus proches'], bname: ['Name', 'Nom'], town: ['Town', 'Commune'], since: ['Since', 'Depuis'],
  zip: ['Download the pack (.zip)', 'Télécharger le pack (.zip)'], save: ['Save project', 'Enregistrer le projet'], open: ['Open project', 'Ouvrir un projet'], ok: ['Got it', 'Compris'],
  registry: ['live data', 'données en direct'], you: ['your figures', 'vos chiffres'], method: ['method', 'méthode'], waiting: ['needs your input', 'à compléter'],
  need: ['Fill in under “My figures”:', 'À remplir dans « Mes chiffres » :'], badfile: ['This file is not a ProCh3ck project.', 'Ce fichier n’est pas un projet ProCh3ck.'],
  partial: ['sample: the register holds more records', 'échantillon : le registre contient plus de fiches'], rev: ['revenue published by', 'CA publié par'], none: ['No business found. Widen the radius or check the NAF code.', 'Aucun établissement. Élargissez le rayon ou vérifiez le code NAF.'],
  gtitle: ['How ProCh3ck works', 'Comment marche ProCh3ck'],
  g1: ['Write one line: business name, activity, city.', 'Écrivez une ligne : nom, activité, ville.'],
  g2: ['Check the activity code and the radius, then run. The public French business register is read live.', 'Vérifiez le code d’activité et le rayon, puis lancez. Le registre public des entreprises est lu en direct.'],
  g3: ['Add your figures to unlock offer, pricing, pipeline and proposal modules.', 'Ajoutez vos chiffres pour débloquer offre, prix, activité et proposition.'],
  g4: ['Download the pack. Re-read it before using it.', 'Téléchargez le pack. Relisez-le avant de vous en servir.'],
};
const NAMES_EN = { position: 'Competitive reading', swot: 'Opportunities & threats', offer: 'Offer value equation', pricing: 'Price floor & discounts', pipeline: 'Sales activity plan', discovery: 'Discovery call guide', objections: 'Objection replies', proposal: 'Proposal outline', plan: '30 · 60 · 90 day plan', qualify: 'Deal qualification', followup: 'Follow-up schedule' };
/* One original icon per module. */
const ICONS = {
  position: ['#1a73e8', 'M20 6a14 14 0 1 0 0 28 14 14 0 0 0 0-28M31 31l11 11'], swot: ['#188038', 'M8 8h13v13H8zM27 8h13v13H27zM8 27h13v13H8zM27 27h13v13H27z'],
  offer: ['#d93025', 'M24 6l5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1z'], pricing: ['#f9ab00', 'M6 24L24 6h16v16L22 40zM32 14h.1'],
  pipeline: ['#e37400', 'M8 40V28M20 40V20M32 40V24M42 40V8'], discovery: ['#9334e6', 'M6 8h36v24H22l-10 9v-9H6z'],
  objections: ['#1a73e8', 'M24 6l15 6v11c0 9-6 15-15 19-9-4-15-10-15-19V12zM17 24l5 5 10-11'], proposal: ['#188038', 'M12 5h17l9 9v29H12zM18 22h14M18 30h14'],
  qualify: ['#1a73e8', 'M8 10h32M8 24h20M8 38h10M32 34l5 5 9-11'], followup: ['#9334e6', 'M8 10h32v30H8zM8 18h32M16 6v8M32 6v8M17 29l5 5 10-9'],
  plan: ['#d93025', 'M8 42V6M8 8h26l-5 8 5 8H8'],
};

let lang = store.get('lang', (navigator.language || '').startsWith('fr') ? 'fr' : 'en');
const t = (k) => T[k][lang === 'fr' ? 1 : 0];
const modName = (p) => (lang === 'fr' ? p.name : NAMES_EN[p.id]);
let you = store.get('you', {}), res = null, open = null, busy = false, nafTouched = false;

const config = () => ({ line: $('#line').value.trim(), ...($('#naf').value.trim() ? { naf: $('#naf').value.trim() } : {}), radius: Number($('#radius').value), you });

function guess() {
  const hit = tradeOf(parseLine($('#line').value).activity);
  if (!nafTouched) $('#naf').value = hit?.naf ?? '';
  const naf = $('#naf').value.trim().toUpperCase();
  $('#guess').textContent = naf ? `${t('guess')} ${labelOf(naf)} (${naf})` : parseLine($('#line').value).activity ? t('noguess') : '';
}

async function launch() {
  if (busy) return;
  $('#err').textContent = '';
  const cfg = config();
  try { resolve(cfg); } catch (e) { $('#err').textContent = e.message; return; }
  busy = true; $('#launch').disabled = true; $('#work').hidden = false; $('.bar i').style.width = '6%'; $('#out').hidden = true;
  store.set('line', cfg.line); store.set('radius', cfg.radius);
  try {
    res = await run(cfg, { onPage: (p, n, found) => { $('.bar i').style.width = (p / n) * 100 + '%'; $('#log').textContent = `${p}/${n} · ${found}`; } });
    res.config = cfg; open = 'position';
    if (!res.s.count) $('#err').textContent = t('none'); else { $('#out').hidden = false; render(); $('#out').scrollIntoView({ behavior: 'smooth' }); }
  } catch (e) { $('#err').textContent = e.message; }
  busy = false; $('#launch').disabled = false; $('#work').hidden = true;
}

function chart() {
  const { s } = res, box = $('#chart'), series = [['all', '#1a73e8', s.openings], ['sole', '#d93025', s.openingsSole], ['chain', '#f9ab00', s.openingsChain]];
  const max = Math.max(1, ...s.openings), x = (i) => 30 + (i * 750) / (s.years.length - 1), y = (v) => 210 - (v / max) * 190;
  box.replaceChildren();
  box.setAttribute('aria-label', `${t('chart')}: ${s.years.map((yr, i) => `${yr}: ${s.openings[i]}`).join(', ')}`);
  for (const v of [...new Set([0, Math.round(max / 2), max])]) box.append(svg('line', { x1: 30, x2: 780, y1: y(v), y2: y(v), stroke: '#e8eaed' }), svg('text', { x: 22, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#80868b' }, v));
  s.years.forEach((yr, i) => box.append(svg('text', { x: x(i), y: 232, 'text-anchor': 'middle', 'font-size': 12, fill: '#80868b' }, yr)));
  for (const [, col, data] of series) box.append(svg('path', { class: 'l', pathLength: 1, d: data.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join(''), fill: 'none', stroke: col, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  const guide = svg('line', { y1: 20, y2: 210, stroke: '#9aa0a6', visibility: 'hidden' }); box.append(guide);
  box.onpointermove = box.onpointerdown = (e) => {
    const r = box.getBoundingClientRect(), i = Math.max(0, Math.min(s.years.length - 1, Math.round((((e.clientX - r.left) / r.width) * 800 - 30) / (750 / (s.years.length - 1)))));
    guide.setAttribute('x1', x(i)); guide.setAttribute('x2', x(i)); guide.setAttribute('visibility', 'visible');
    $('#tip').textContent = `${s.years[i]} — ${series.map(([k, , d]) => `${t(k)}: ${d[i]}`).join(' · ')}`;
  };
  $('#legend').replaceChildren(...series.map(([k, col]) => el('span', {}, el('i', { style: `background:${col}` }), t(k))));
}

function detail() {
  const p = res.playbooks.find((x) => x.id === open), box = $('#detail');
  box.hidden = !p; if (!p) return;
  box.replaceChildren(el('h3', {}, modName(p)), el('p', { class: 'note' }, `${t(p.basis)}`),
    p.basis === 'waiting' ? el('div', {}, el('p', {}, t('need')), el('ul', {}, p.missing.map((m) => el('li', {}, m)))) : el('ul', {}, p.items.map((i) => el('li', { lang: 'fr' }, i))),
    ...p.notes.map((n) => el('p', { class: 'note' }, n)));
}

function render() {
  const { s, market } = res;
  const kpi = [['#1a73e8', t('k1'), s.count], ['#d93025', t('k2'), `${s.recentShare} %`], ['#188038', t('k3'), s.age == null ? '—' : `${s.age} ${t('years')}`], ['#e37400', t('k4'), s.revenue == null ? '—' : s.revenue >= 1e6 ? `${(s.revenue / 1e6).toFixed(1)} M€` : eur(Math.round(s.revenue / 1000)).replace(' €', ' k€')]];
  $('#kpis').replaceChildren(...kpi.map(([c, l, v]) => el('div', { style: `background:${c}` }, l, el('b', {}, String(v)))));
  chart(); $('#tip').textContent = '';
  $('#meta').textContent = `${res.trade} · ${market.centre.name} · ${market.radius} km · ${market.date} · ${t('rev')} ${s.revenueCount}/${s.count}${market.partial ? ` · ${t('partial')}` : ''}`;
  $('#suite').replaceChildren(...res.playbooks.map((p) => {
    const b = el('button', { type: 'button', class: p.basis === 'waiting' ? 'waiting' : '', 'aria-pressed': open === p.id, onclick: () => { open = p.id; render(); $('#detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } });
    const icon = svg('svg', { viewBox: '0 0 48 48', 'aria-hidden': 'true' }); icon.append(svg('path', { d: ICONS[p.id][1], fill: 'none', stroke: ICONS[p.id][0], 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    b.append(icon, modName(p), el('small', {}, t(p.basis)));
    return b;
  }));
  detail();
  $('#rows').replaceChildren(...market.businesses.filter((b) => b.listed).slice(0, 15).map((b) => el('tr', {}, el('td', {}, b.name), el('td', {}, b.town), el('td', {}, String(b.km)), el('td', {}, String(b.created ?? '')))));
  $('#src').textContent = SOURCE_NOTE;
}

function fields() {
  $('#fields').replaceChildren(...FIELDS.map(([id, label, type]) => {
    const input = el(type === 'textarea' ? 'textarea' : 'input', type === 'number' ? { inputmode: 'decimal' } : {});
    input.value = you[id] ?? '';
    input.oninput = () => { you[id] = input.value; store.set('you', you); if (res) { res = { ...analyse({ ...res.config, you }, res.market), config: { ...res.config, you } }; render(); } };
    return el('label', {}, label, input);
  }));
}

function download(name, data, type) {
  const a = el('a', { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function translate() {
  document.documentElement.lang = lang; $('#lang').textContent = lang.toUpperCase();
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  $('#line').placeholder = t('ph'); $('#line').setAttribute('aria-label', t('g1'));
  $('#steps').replaceChildren(...['g1', 'g2', 'g3', 'g4'].map((k) => el('li', {}, t(k))));
  guess(); if (res?.s.count) render();
}

$('#go').onsubmit = (e) => { e.preventDefault(); launch(); };
$('#line').oninput = () => { nafTouched = false; guess(); };
$('#naf').oninput = () => { nafTouched = Boolean($('#naf').value); guess(); };
$('#lang').onclick = () => { lang = lang === 'fr' ? 'en' : 'fr'; store.set('lang', lang); translate(); };
$('#help').onclick = () => $('#guide').showModal();
$('#guide button').onclick = () => { store.set('seen', 1); $('#guide').close(); };
$('#zip').onclick = () => download(`proch3ck-${slug(res.project.name)}.zip`, zip(packFiles(res, res.config)), 'application/zip');
$('#save').onclick = () => download('proch3ck.config.json', JSON.stringify(res.config, null, 2), 'application/json');
$('#open').onchange = async (e) => {
  try {
    const c = JSON.parse(await e.target.files[0].text());
    if (typeof c.line !== 'string') throw new Error();
    $('#line').value = c.line; you = c.you && typeof c.you === 'object' ? c.you : {}; store.set('you', you);
    nafTouched = Boolean(c.naf); $('#naf').value = c.naf || ''; if (c.radius) $('#radius').value = String(c.radius);
    fields(); guess(); await launch();
  } catch { $('#err').textContent = t('badfile'); }
  e.target.value = '';
};

$('#nafs').replaceChildren(...TRADES.map(([naf, label]) => el('option', { value: naf }, label)));
$('#radius').replaceChildren(...[2, 5, 10, 20, 50].map((r) => el('option', { value: r }, `${r} km`)));
$('#radius').value = String(store.get('radius', 10));
$('#line').value = store.get('line', '');
fields(); translate();
if (!store.get('seen')) $('#guide').showModal();
