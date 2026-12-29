/* Mark3ter — interface in the AdsAuto_runner design, navy. © VTLO · GPL-3.0. */
import { run, runScript, packFiles, packName, zip, analyserLigne, exporterTexte, RUNNERS, CATEGORIES, WORKFLOWS, ordered, workflow } from './engine.js';
import { createScene } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) k.startsWith('on') ? (e[k] = v) : v != null && e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null)); return e; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('mark3ter.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('mark3ter.' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = { audit: '#5ee0ff', creation: '#7cc4ff', 'mots-cles': '#3b7bff', budget: '#9db8ff', mesure: '#22b8f0', social: '#8b8cff', ventes: '#b9a6ff', contenu: '#4fd1e8', automation: '#6ea8ff' };
const PACE = { fluid: 120, fast: 40, now: 0 };
const LABELS = { entreprise: 'Entreprise', activite: 'Activité', ville: 'Ville', site: 'Site', budget_mensuel: 'Budget/mois', cpa_cible: 'CPA cible', marge_pct: 'Marge %', panier_moyen: 'Panier', taux_conv_pct: 'Conversion %' };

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
  guide: ['Guide', 'Guide'], tool: ['TOOL', 'OUTIL'], local: ['local run · no AI · no network', 'exécution locale · aucune IA · sans réseau'],
  wait: ['waiting for a script…', 'en attente d’un script…'], attente: ['ready', 'prêt'], marche: ['pipeline running', 'pipeline en cours'], termine: ['pipeline done', 'pipeline terminé'], done: ['done', 'terminés'],
  search: ['Search a script…', 'Rechercher un script…'], home: ['Project pipeline', 'Pipeline du projet'], workflows: ['Workflows', 'Workflows'], sent: ['0 byte sent', '0 octet envoyé'],
  hud: ['Describe the business, then run: the scripts execute live.', 'Décrivez l’entreprise puis lancez : les scripts s’exécutent en direct.'], stopped: ['Stopped', 'Arrêté'], stop: ['■ Stop', '■ Arrêter'],
  fluid: ['Smooth', 'Fluide'], fast: ['Fast', 'Rapide'], now: ['Instant', 'Instantané'], speed: ['Speed', 'Vitesse'], results: ['Pipeline result', 'Résultat du pipeline'], run: ['Scripts run', 'Scripts exécutés'], bytes: ['Data sent', 'Données envoyées'],
  again: ['↻ Run again', '↻ Relancer'], menu: ['☰ Menu', '☰ Menu'], steps: ['Steps', 'Étapes'], runwf: ['▶ Run the workflow', '▶ Lancer le workflow'], saved: ['Project saved', 'Projet enregistré'],
  gsub: ['Start guide · 64 scripts · code only', 'Guide de démarrage · 64 scripts · du code seul'],
  g1: ['Describe the business in one line: name, activity, city, site, monthly budget.', 'Décrivez l’entreprise en une ligne : nom, activité, ville, site, budget mensuel.'],
  g2: ['Run. All 64 scripts execute in your browser. Nothing is sent anywhere.', 'Lancez. Les 64 scripts s’exécutent dans votre navigateur. Rien n’est envoyé.'],
  g3: ['Green = built on your data. Grey = a demonstration: open it and add your texts or exports.', 'Vert = construit sur vos données. Gris = démonstration : ouvrez-la et ajoutez vos textes ou exports.'],
  g4: ['Download the pack, re-read it, then use it in your ad accounts.', 'Téléchargez le pack, relisez-le, puis utilisez-le dans vos comptes publicitaires.'],
};
let lang = store.get('lang', (navigator.language || '').startsWith('fr') ? 'fr' : 'en');
const t = (k) => T[k][lang === 'fr' ? 1 : 0];
let given = store.get('given', {}), current = null, line = store.get('line', ''), filter = 'all';
let scene = null, busy = false, halt = false, shown = 'home';

const projectNow = () => current?.project ?? analyserLigne(line);
const config = (wf) => ({ line: line.trim(), ...(wf ? { workflow: wf } : {}), scripts: given });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const slot = (r) => RUNNERS.filter((x) => x.cat === r.cat).findIndex((x) => x.id === r.id);
function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2400); }
function status(state, text) { $('#h-state').textContent = t(state); if (text !== undefined) $('#t-txt').textContent = text; }

/* ---------------------------------------------------------------- views */
function show(id, ...nodes) {
  if (scene) { scene.destroy(); scene = null; halt = true; }
  shown = id;
  $('#view').replaceChildren(el('button', { class: 'b menu', type: 'button', onclick: () => $('aside').classList.add('on') }, t('menu')), ...nodes.filter(Boolean));
  $('aside').classList.remove('on');
  for (const b of document.querySelectorAll('.it')) b.classList.toggle('on', b.dataset.id === id);
  $('main').scrollTop = 0; window.scrollTo(0, 0);
}

function home(wf = '') {
  const input = el('input', { class: 'ligne', id: 'line', autocomplete: 'off', spellcheck: 'false', placeholder: t('ph'), 'aria-label': t('g1') });
  input.value = line;
  const chips = el('div', { class: 'chips' });
  const paint = () => { const d = analyserLigne(input.value); chips.replaceChildren(...Object.entries(LABELS).filter(([k]) => d[k] != null && d[k] !== '').map(([k, l]) => el('span', { class: 'chip' }, el('small', {}, l), String(d[k])))); };
  input.oninput = () => { line = input.value; paint(); };
  const select = el('select', { 'aria-label': t('workflows') }, el('option', { value: '' }, `${t('all')} (${RUNNERS.length})`), WORKFLOWS.map((w) => el('option', { value: w.id }, `${w.nom} (${w.etapes.length})`)));
  select.value = wf;
  const speed = el('select', { 'aria-label': t('speed'), onchange: () => store.set('speed', speed.value) }, ['fluid', 'fast', 'now'].map((v) => el('option', { value: v }, t(v))));
  speed.value = store.get('speed', 'fluid');
  const go = el('button', { class: 'b p go', type: 'submit', id: 'launch' }, t('launch'));
  const stop = el('button', { class: 'b', type: 'button', onclick: () => (halt = true) }, t('stop'));
  stop.hidden = true;
  const bar = el('i'), count = el('span', { class: 'n' }, `0 / ${RUNNERS.length}`), what = el('span', { class: 't' }, t('hud'));
  const err = el('p', { class: 'err', role: 'alert' });
  const out = el('div', { id: 'out' });
  const canvas = el('canvas', { id: 'scene', 'aria-hidden': 'true' });
  const form = el('form', { class: 'uneligne', id: 'go', onsubmit: (e) => { e.preventDefault(); launch(); } }, el('span', { class: 'spark-mini' }, '✦'), input, go);
  const stage = el('section', { class: 'stage' }, canvas, form, chips, el('div', { class: 'hud' }, el('div', { class: 'hl' }, count, what), el('div', { class: 'hr2' }, select, speed, stop), el('div', { class: 'pb' }, bar)));
  show('home', stage, err, el('p', { class: 'src' }, t('frnote')), out);
  halt = false;
  const sc = createScene(canvas, { label: t }); scene = sc;
  sc.setCats(CATEGORIES.map((c) => ({ id: c.id, nom: c.nom, col: COLORS[c.id], scripts: RUNNERS.filter((r) => r.cat === c.id).map((r) => r.id) })));
  paint();
  if (current) { for (const x of current.results) sc.terminer(x.r.cat, slot(x.r), x.mode === 'own' ? 2 : 4); sc.setEtat('termine'); results(out); }

  async function launch() {
    if (busy) return;
    err.textContent = '';
    const cfg = config(select.value), project = analyserLigne(cfg.line);
    if (!project.entreprise) { err.textContent = t('noname'); return; }
    busy = true; halt = false; go.disabled = true; stop.hidden = false; out.replaceChildren(); bar.style.width = '0%';
    store.set('line', cfg.line); sc.reinit(); sc.setRunning(true); sc.setEtat('marche'); status('marche');
    const list = cfg.workflow ? workflow(cfg.workflow) : ordered(), got = [];
    const start = (r) => r && sc.demarrer(r.cat, slot(r));
    start(list[0]);
    try {
      await run(cfg, async (x, i, n) => {
        got.push(x);
        sc.terminer(x.r.cat, slot(x.r), x.mode === 'own' ? 2 : 4); sc.setProgress((i + 1) / n); bar.style.width = ((i + 1) / n) * 100 + '%';
        count.textContent = `${i + 1} / ${n}`; what.textContent = x.r.nom; status('marche', `${x.r.id} · ${t(x.mode)}`);
        if (!still) await wait(PACE[speed.value] ?? 120);
        if (halt) throw new Error('halt');
        start(list[i + 1]);
      });
    } catch (e) { if (e.message !== 'halt') err.textContent = e.message; }
    const own = got.filter((x) => x.mode === 'own').length;
    current = got.length ? { project, results: got, own, demo: got.length - own, config: cfg } : null;
    busy = false;
    if (scene !== sc) return;
    go.disabled = false; stop.hidden = true; sc.setRunning(false); sc.setEtat('termine'); status('termine', `${t('termine')} · ${got.length} scripts`);
    what.textContent = halt ? t('stopped') : `${t('termine')} : ${own} ${t('fown').toLowerCase()}`;
    if (current) { results(out); if (!halt) out.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); }
  }
}

function results(zone) {
  if (!current) return;
  const kpi = (l, v, e = '') => el('div', { class: 'k ' + e }, el('small', {}, l), el('b', {}, String(v)));
  const grid = CATEGORIES.map((c) => {
    const list = current.results.filter((x) => x.r.cat === c.id && (filter === 'all' || x.mode === filter));
    list.sort((a, b) => (a.mode === 'own' ? 0 : 1) - (b.mode === 'own' ? 0 : 1));
    return list.length ? el('div', { class: 'bc', style: `--c:${COLORS[c.id]}` }, el('h3', {}, el('i'), c.nom, el('small', {}, String(list.length))),
      list.map((x) => el('button', { class: 'br', type: 'button', onclick: () => openRunner(x.r.id) }, el('span', {}, x.r.nom.replace(/\s*\(.*?\)\s*/g, ' ').trim()), el('em', { class: x.mode }, t(x.mode))))) : null;
  });
  zone.replaceChildren(
    el('h2', {}, t('results')),
    el('div', { class: 'kp' }, kpi(t('run'), current.results.length), kpi(t('fown'), current.own, 'ok'), kpi(t('fdemo'), current.demo, current.demo ? 'warn' : ''), kpi(t('bytes'), lang === 'fr' ? '0 octet' : '0 byte', 'ok')),
    el('div', { class: 'tools' },
      el('button', { class: 'b p', type: 'button', id: 'zip', onclick: () => download(packName(current), zip(packFiles(current, current.config)), 'application/zip') }, t('zip')),
      el('button', { class: 'b', type: 'button', onclick: () => $('#go').requestSubmit() }, t('again')),
      ['all', 'own', 'demo'].map((f) => el('button', { class: 'b', type: 'button', 'aria-pressed': String(filter === f), onclick: () => { filter = f; results(zone); } }, (filter === f ? '● ' : '') + t('f' + f)))),
    el('div', { class: 'bilan' }, grid));
}

/* ----------------------------------------------------------- one script */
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
  box.append(el('button', { type: 'button', class: 'b p', onclick: async () => {
    given[x.r.id] = values; store.set('given', given);
    const res = await runScript(x.r, projectNow(), values);
    const i = current?.results.findIndex((y) => y.r.id === x.r.id) ?? -1;
    if (i >= 0) { current.results[i] = res; current.own = current.results.filter((y) => y.mode === 'own').length; current.demo = current.results.length - current.own; }
    openRunner(x.r.id, res);
  } }, t('rerun')));
  return box;
}

function openRunner(id, fresh) {
  const r = RUNNERS.find((x) => x.id === id);
  const x = fresh ?? current?.results.find((y) => y.r.id === id);
  const note = (label, list) => (list.length ? el('p', { class: 'warnbox' }, `${label} ${list.join(' · ')}`) : null);
  let output = null;
  if (x) {
    const text = x.out ? exporterTexte(x.out) : x.error;
    const copy = el('button', { class: 'b', type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(text); toast(t('copied')); } catch { /* clipboard refused */ } } }, t('copy'));
    output = el('div', { class: 'card' }, el('span', { class: 'tag' + (x.mode === 'own' ? ' g' : ' v') }, t(x.mode)),
      x.error && x.mode === 'demo' ? el('p', { class: 'err' }, `${t('refused')} ${x.error}`) : null,
      x.mode === 'demo' ? el('p', { class: 'warnbox' }, t('demoW')) : null,
      x.mode === 'demo' ? note(t('need'), x.needs) : null, note(t('assumed'), x.assumed), note(t('empty'), x.empty),
      el('pre', {}, text), x.mode === 'own' ? el('div', { class: 'tools' }, copy) : null);
  }
  show(id, el('button', { class: 'b', type: 'button', onclick: () => home() }, '← ' + t('home')), el('h1', {}, r.nom), el('p', {}, r.desc),
    output, el('h2', {}, t('fill')), el('div', { class: 'card' }, form({ r })));
}

function openWorkflow(w) {
  show('wf:' + w.id, el('h1', {}, w.nom), el('p', {}, w.desc), el('div', { class: 'card' }, el('h2', {}, t('steps')), el('ul', { class: 'l' }, workflow(w.id).map((r) => el('li', {}, r.nom)))),
    el('div', { class: 'tools' }, el('button', { class: 'b p', type: 'button', onclick: () => { home(w.id); $('#go').requestSubmit(); } }, t('runwf'))));
}

/* ----------------------------------------------------------------- menu */
function menu() {
  const q = $('#q').value.trim().toLowerCase();
  const item = (id, label, onclick) => el('button', { class: 'it' + (shown === id ? ' on' : ''), type: 'button', 'data-id': id, onclick }, label);
  $('nav').replaceChildren(...[
    item('home', '✦ ' + t('home'), () => home()), el('div', { class: 'cat' }, t('workflows')),
    ...WORKFLOWS.filter((w) => !q || w.nom.toLowerCase().includes(q)).map((w) => item('wf:' + w.id, '⛓ ' + w.nom, () => openWorkflow(w))),
    ...CATEGORIES.flatMap((c) => {
      const list = RUNNERS.filter((r) => r.cat === c.id && (!q || (r.nom + ' ' + r.desc).toLowerCase().includes(q)));
      return list.length ? [el('div', { class: 'cat' }, `${c.ico} ${c.nom} · ${list.length}`), ...list.map((r) => item(r.id, r.nom, () => openRunner(r.id)))] : [];
    })]);
}

/* ---------------------------------------------------------------- files */
function download(name, data, type) {
  const a = el('a', { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function guide() {
  const m = $('#m-guide');
  const hero = el('div', { class: 'hero' });
  hero.innerHTML = `<svg viewBox="0 0 440 170" preserveAspectRatio="xMinYMid meet"><path fill="#3b7bff" transform="translate(40 40) scale(2)" d="M12 0C12.6 6.6 17.4 11.4 24 12C17.4 12.6 12.6 17.4 12 24C11.4 17.4 6.6 12.6 0 12C6.6 11.4 11.4 6.6 12 0Z"/><text x="104" y="76" font-family="Google Sans,Inter,system-ui,sans-serif" font-size="42" style="fill:var(--tx)">Mark<tspan style="fill:var(--bl)">3ter</tspan></text><text x="106" y="108" font-family="ui-monospace,monospace" font-size="15" style="fill:var(--mu)">${t('gsub')}</text><rect x="106" y="126" width="240" height="6" rx="3" style="fill:var(--track)"/><rect x="106" y="126" width="60" height="6" rx="3" style="fill:var(--bl)"><animate attributeName="width" values="30;240;30" dur="4s" repeatCount="indefinite"/></rect></svg>`;
  const close = () => { store.set('seen', 1); m.classList.remove('on'); };
  $('.box', m).replaceChildren(hero, el('div', { class: 'body' }, el('h2', {}, t('gtitle')), el('div', { class: 'steps' }, ['g1', 'g2', 'g3', 'g4'].map((k) => el('div', { class: 'st' }, el('span', {}, t(k))))), el('p', { class: 'src' }, t('frnote')), el('div', { class: 'tools' }, el('button', { class: 'b p', type: 'button', id: 'ok', onclick: close }, t('ok')))));
  m.classList.add('on');
}

function translate() {
  document.documentElement.lang = lang; $('#lang').textContent = lang.toUpperCase();
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  $('#q').placeholder = t('search'); $('#h-info').textContent = `${RUNNERS.length} scripts · ${t('sent')}`;
  status('attente', t('wait')); menu();
}

$('#q').oninput = menu;
$('#lang').onclick = () => { lang = lang === 'fr' ? 'en' : 'fr'; store.set('lang', lang); busy = false; translate(); home(); };
$('#help').onclick = guide;
$('#m-guide').onclick = (e) => { if (e.target.id === 'm-guide') { store.set('seen', 1); e.target.classList.remove('on'); } };
$('#save').onclick = () => { download('mark3ter.config.json', JSON.stringify({ ...(current?.config ?? config()), scripts: given }, null, 2), 'application/json'); toast(t('saved')); };
$('#open').onchange = async (e) => {
  try {
    const c = JSON.parse(await e.target.files[0].text());
    if (typeof c.line !== 'string') throw new Error();
    line = c.line; given = c.scripts && typeof c.scripts === 'object' ? c.scripts : {}; store.set('given', given);
    home(c.workflow || ''); $('#go').requestSubmit();
  } catch { toast(t('badfile')); }
  e.target.value = '';
};

translate(); home();
if (!store.get('seen')) guide();
