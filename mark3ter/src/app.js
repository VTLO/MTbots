/* Mark3ter — interface. © VTLO · GPL-3.0. */
import { run, runScript, packFiles, packName, zip, analyserLigne, exporterTexte, RUNNERS, CATEGORIES, WORKFLOWS, ordered, workflow } from './engine.js';

const $ = (s) => document.querySelector(s);
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) k.startsWith('on') ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null)); return e; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('mark3ter.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('mark3ter.' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } } };

const T = {
  sub: ['one line in, a marketing pack out — code only, offline', 'une ligne en entrée, un pack marketing en sortie — du code, hors ligne'],
  launch: ['▶ Run the pipeline', '▶ Lancer le pipeline'], zip: ['⬇ Download the pack (.zip)', '⬇ Télécharger le pack (.zip)'],
  save: ['Save project', 'Enregistrer le projet'], open: ['Open project', 'Ouvrir un projet'], ok: ['Got it', 'Compris'],
  frnote: ['Scripts and results are in French (Google Ads rules for the French market).', 'Règles Google Ads pour le marché français.'],
  ph: ['Name, activity à City, site.fr, 800 €/mois, CPA cible 10 €', 'Nom, activité à Ville, site.fr, 800 €/mois, CPA cible 10 €'],
  all: ['All scripts', 'Tous les scripts'], fill: ['Use my data', 'Utiliser mes données'], rerun: ['Run on my data', 'Lancer sur mes données'], copy: ['Copy', 'Copier'], copied: ['Copied', 'Copié'],
  own: ['your data', 'vos données'], demo: ['demo', 'démo'], fown: ['Your results', 'Vos résultats'], fdemo: ['Demonstrations', 'Démonstrations'], fall: ['Everything', 'Tout'],
  demoW: ['DEMONSTRATION on fictitious data — do not publish or send it.', 'DÉMONSTRATION sur données fictives — ne pas publier ni envoyer.'],
  need: ['For your own result, provide:', 'Pour votre résultat, fournir :'], assumed: ['Assumptions to check:', 'Hypothèses à vérifier :'], empty: ['Left blank:', 'Laissés vides :'],
  refused: ['Your data could not be read:', 'Vos données n’ont pas pu être lues :'], csvfile: ['or load a .csv file', 'ou charger un fichier .csv'],
  unanswered: ['Answer every question to get your own score.', 'Répondez à toutes les questions pour obtenir votre note.'],
  noname: ['Start with the business name, for example: Name, activity à City, 800 €/mois', 'Commencez par le nom de l’entreprise, par exemple : Nom, activité à Ville, 800 €/mois'],
  badfile: ['This file is not a Mark3ter project.', 'Ce fichier n’est pas un projet Mark3ter.'],
  gtitle: ['How Mark3ter works', 'Comment marche Mark3ter'],
  g1: ['Describe the business in one line: name, activity, city, site, monthly budget.', 'Décrivez l’entreprise en une ligne : nom, activité, ville, site, budget mensuel.'],
  g2: ['Run. All 64 scripts execute in your browser. Nothing is sent anywhere.', 'Lancez. Les 64 scripts s’exécutent dans votre navigateur. Rien n’est envoyé.'],
  g3: ['Green = built on your data. Grey = a demonstration: open it and add your texts or exports.', 'Vert = construit sur vos données. Gris = démonstration : ouvrez-la et ajoutez vos textes ou exports.'],
  g4: ['Download the pack, re-read it, then use it in your ad accounts.', 'Téléchargez le pack, relisez-le, puis utilisez-le dans vos comptes publicitaires.'],
};
let lang = store.get('lang', (navigator.language || '').startsWith('fr') ? 'fr' : 'en');
const t = (k) => T[k][lang === 'fr' ? 1 : 0];
let given = store.get('given', {}), current = null, filter = 'all', busy = false;
const done = new Map();

/* ---------------------------------------------------------------- orbit */
const canvas = $('#orbit'), ctx = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nodes = CATEGORIES.flatMap((c, ci) => RUNNERS.filter((r) => r.cat === c.id).map((r, i, l) => ({ id: r.id, ring: ci, a: (i / l.length) * 6.283 })));
function draw(ms = 0) {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = devicePixelRatio || 1;
  if (canvas.width !== Math.round(w * d)) { canvas.width = w * d; canvas.height = h * d; }
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
  const cx = w > 700 ? w * 0.68 : w * 0.6, cy = w > 700 ? h * 0.5 : h * 0.34, max = w > 700 ? Math.min(w * 0.42, 310) : w * 0.36;
  for (let ring = 0; ring < CATEGORIES.length; ring++) { const rx = 34 + (ring / 8) * (max - 34); ctx.strokeStyle = 'rgba(255,184,28,.10)'; ctx.beginPath(); ctx.ellipse(cx, cy, rx, rx * 0.42, -0.18, 0, 6.283); ctx.stroke(); }
  for (const n of nodes) {
    const rx = 34 + (n.ring / 8) * (max - 34), a = n.a + (still ? 0 : (ms / 1000) * (0.22 - n.ring * 0.018));
    const x = Math.cos(a) * rx, y = Math.sin(a) * rx * 0.42, z = (Math.sin(a) + 1) / 2, s = done.get(n.id);
    ctx.fillStyle = s === 'own' ? '#3dff8f' : s === 'demo' ? '#8b909a' : '#ffb81c';
    ctx.globalAlpha = 0.35 + 0.65 * z; ctx.beginPath(); ctx.arc(cx + x * 0.984 + y * 0.179, cy - x * 0.179 + y * 0.984, (s ? 3.4 : 2) + z * 1.4, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (!still) requestAnimationFrame(draw);
}
const repaint = () => still && draw();

/* ------------------------------------------------------------------ run */
const config = () => ({ line: $('#line').value.trim(), ...($('#wf').value ? { workflow: $('#wf').value } : {}), scripts: given });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch() {
  if (busy) return;
  $('#err').textContent = '';
  const cfg = config();
  if (!analyserLigne(cfg.line).entreprise) { $('#err').textContent = t('noname'); return; }
  busy = true; $('#launch').disabled = true; $('#out').hidden = true; $('#work').hidden = false; done.clear(); repaint();
  store.set('line', cfg.line);
  try {
    current = await run(cfg, async (x, i, n) => {
      done.set(x.r.id, x.mode); repaint();
      $('.bar i').style.width = ((i + 1) / n) * 100 + '%';
      $('#log').textContent = `${i + 1}/${n} · ${x.r.id} · ${t(x.mode)}`;
      if (!still) await wait(60);
    });
    current.config = cfg;
    render(); $('#out').hidden = false;
  } catch (e) { $('#err').textContent = e.message; }
  busy = false; $('#launch').disabled = false; $('#work').hidden = true;
}

/* -------------------------------------------------------------- results */
function form(x) {
  const values = structuredClone(given[x.r.id] || {});
  const box = el('div');
  for (const c of x.r.champs) {
    if (c.type === 'checks') {
      values[c.id] ||= {};
      box.append(el('p', { class: 'field' }, c.label, el('br'), t('unanswered')), ...c.items.map((it) => {
        const s = el('select', { 'aria-label': it.txt, onchange: () => (values[c.id][it.id] = s.value) }, [['', '—'], ['o', 'Oui'], ['n', 'Non'], ['x', 'S.O.']].map(([v, l]) => el('option', { value: v }, l)));
        s.value = values[c.id][it.id] || '';
        return el('div', { class: 'check' }, el('span', {}, it.txt), s);
      }));
      continue;
    }
    let input;
    const set = () => (values[c.id] = input.value);
    if (c.type === 'select') input = el('select', { onchange: set }, el('option', { value: '' }, '—'), c.options.map((o) => el('option', { value: Array.isArray(o) ? o[0] : o }, String(Array.isArray(o) ? o[1] : o))));
    else if (c.type === 'textarea' || c.type === 'csv') input = el('textarea', { rows: c.type === 'csv' ? 6 : 3, oninput: set, spellcheck: 'false' });
    else input = el('input', { type: 'text', inputmode: c.type === 'number' ? 'decimal' : 'text', oninput: set });
    input.value = values[c.id] ?? '';
    const file = c.type === 'csv' ? el('input', { type: 'file', accept: '.csv,.txt,text/csv', onchange: async () => { const f = file.files[0]; if (f) { input.value = await f.text(); set(); } } }) : null;
    box.append(el('label', { class: 'field' }, c.label, input, file && el('small', {}, t('csvfile'), ' ', file)));
  }
  box.append(el('button', { type: 'button', class: 'main', onclick: async () => {
    given[x.r.id] = values; store.set('given', given);
    const res = await runScript(x.r, current.project, values);
    current.results[current.results.indexOf(x)] = res; done.set(x.r.id, res.mode); repaint();
    current.own = current.results.filter((y) => y.mode === 'own').length; current.demo = current.results.length - current.own;
    render(res.r.id);
  } }, t('rerun')));
  return box;
}

function card(x, openId) {
  const note = (label, list) => (list.length ? el('p', { class: 'warn' }, `${label} ${list.join(' · ')}`) : null);
  const d = el('details', {}, el('summary', {}, el('span', { class: 'tag ' + x.mode }, t(x.mode)), x.r.nom));
  const fill = () => {
    if (d.dataset.filled) return; d.dataset.filled = 1;
    const text = x.out ? exporterTexte(x.out) : x.error;
    const holder = el('div');
    const copy = el('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(text); copy.textContent = t('copied'); } catch { /* clipboard refused */ } } }, t('copy'));
    d.append(el('p', { class: 'note' }, x.r.desc),
      ...[x.error && x.mode === 'demo' ? el('p', { class: 'err' }, `${t('refused')} ${x.error}`) : null,
        x.mode === 'demo' ? el('p', { class: 'warn' }, t('demoW')) : null,
        x.mode === 'demo' ? note(t('need'), x.needs) : null, note(t('assumed'), x.assumed), note(t('empty'), x.empty)].filter(Boolean),
      el('pre', {}, text),
      el('div', { class: 'row' }, x.mode === 'own' ? copy : '', el('button', { type: 'button', onclick: () => { holder.replaceChildren(holder.firstChild ? '' : form(x)); } }, t('fill'))), holder);
  };
  d.ontoggle = () => d.open && fill();
  if (x.r.id === openId) { d.open = true; fill(); }
  return d;
}

function render(openId) {
  const stat = (n, label) => el('div', {}, el('b', {}, String(n)), label);
  $('#stats').replaceChildren(stat(current.results.length, 'scripts'), stat(current.own, t('fown')), stat(current.demo, t('fdemo')));
  $('#filter').replaceChildren(...['all', 'own', 'demo'].map((f) => el('button', { type: 'button', 'aria-pressed': filter === f, onclick: () => { filter = f; render(); } }, t('f' + f))));
  $('#list').replaceChildren(...CATEGORIES.flatMap((c) => {
    const list = current.results.filter((x) => x.r.cat === c.id && (filter === 'all' || x.mode === filter));
    list.sort((a, b) => (a.mode === 'own' ? 0 : 1) - (b.mode === 'own' ? 0 : 1));
    return list.length ? [el('h2', {}, `${c.ico} ${c.nom}`), ...list.map((x) => card(x, openId))] : [];
  }));
}

/* ---------------------------------------------------------------- files */
function download(name, data, type) {
  const a = el('a', { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function chips() {
  const d = analyserLigne($('#line').value);
  const names = { entreprise: 'Entreprise', activite: 'Activité', ville: 'Ville', site: 'Site', budget_mensuel: 'Budget/mois', cpa_cible: 'CPA cible', marge_pct: 'Marge %', panier_moyen: 'Panier', taux_conv_pct: 'Conversion %' };
  $('#chips').replaceChildren(...Object.entries(names).filter(([k]) => d[k] != null && d[k] !== '').map(([k, l]) => el('span', { class: 'chip' }, el('small', {}, l), String(d[k]))));
}
function translate() {
  document.documentElement.lang = lang; $('#lang').textContent = lang.toUpperCase();
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  $('#line').placeholder = t('ph'); $('#line').setAttribute('aria-label', t('g1'));
  const v = $('#wf').value;
  $('#wf').replaceChildren(el('option', { value: '' }, `${t('all')} (${RUNNERS.length})`), ...WORKFLOWS.map((w) => el('option', { value: w.id }, `${w.nom} (${w.etapes.length})`)));
  $('#wf').value = v;
  $('#steps').replaceChildren(...['g1', 'g2', 'g3', 'g4'].map((k) => el('li', {}, t(k))));
  if (current) render();
}

$('#go').onsubmit = (e) => { e.preventDefault(); launch(); };
$('#line').oninput = chips;
$('#lang').onclick = () => { lang = lang === 'fr' ? 'en' : 'fr'; store.set('lang', lang); translate(); };
$('#help').onclick = () => $('#guide').showModal();
$('#guide button').onclick = () => { store.set('seen', 1); $('#guide').close(); };
$('#zip').onclick = () => download(packName(current), zip(packFiles(current, current.config)), 'application/zip');
$('#save').onclick = () => download('mark3ter.config.json', JSON.stringify({ ...current.config, scripts: given }, null, 2), 'application/json');
$('#open').onchange = async (e) => {
  try {
    const c = JSON.parse(await e.target.files[0].text());
    if (typeof c.line !== 'string') throw new Error();
    $('#line').value = c.line; given = c.scripts && typeof c.scripts === 'object' ? c.scripts : {}; store.set('given', given);
    $('#wf').value = c.workflow || ''; chips(); await launch();
  } catch { $('#err').textContent = t('badfile'); }
  e.target.value = '';
};

$('#line').value = store.get('line', '');
translate(); chips(); draw();
if (!store.get('seen')) $('#guide').showModal();
