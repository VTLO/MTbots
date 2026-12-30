import { run, plan, ROLES, VERSION } from './engine.js';
import { EXAMPLE, MODULES, normalize } from './brief.js';
import { STARTERS, parseScreens, toScreenText } from './records.js';
import { CODE_LIMITS, CODE_SAMPLE, codeProblems } from './custom.js';
import { rgb, inkOn, initials } from './icon.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(`xp3rt.${k}`)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(`xp3rt.${k}`, JSON.stringify(v)); } catch { /* private mode */ } } };

const UI = {
  tagline: ['Plan, build, test and publish your own Android and iOS app.', 'Cadrez, construisez, testez et publiez votre propre app Android et iOS.'],
  tabs: [['Plan', 'Build', 'Test', 'Publish'], ['Cadrer', 'Construire', 'Tester', 'Publier']],
  preview: ['Listing preview', 'Aperçu de la fiche'], scope: ['Scope (MoSCoW)', 'Périmètre (MoSCoW)'], example: ['Load the example', 'Charger l’exemple'], save: ['Save brief', 'Enregistrer'], load: ['Open a brief', 'Ouvrir un brief'],
  go: ['Run the squad', 'Lancer l’équipe'], download: ['Download the pack (.zip)', 'Télécharger le dossier (.zip)'], files: ['Files in the pack', 'Fichiers du dossier'], testTitle: ['Before you publish', 'Avant de publier'], note: ['How-To note (inside the zip)', 'Note de finalisation (dans le zip)'], offline: ['runs offline, your data stays on this computer', 'fonctionne hors ligne, vos données restent sur cet ordinateur'],
  ownScreens: ['Your own screens (Android)', 'Vos propres écrans (Android)'], screensHint: ['One title per screen after #, one field per line: text, long, number, money, date, yesno, choice(a, b), phone, email, or = a formula. * means required. Start from an idea:', 'Un titre par écran après #, un champ par ligne : texte, long, nombre, prix, date, oui/non, choix(a, b), téléphone, email, ou = une formule. * = obligatoire. Partez d’une idée :'],
  ownCode: ['Your own Kotlin (Android, optional)', 'Votre propre Kotlin (Android, facultatif)'], codeWarning: ['Warning: read every line before you paste it. Code you do not understand can break the whole build, or put something harmful or forbidden by the stores in your app. The scan here catches obvious cases only: it cannot prove code is safe.', 'Attention : lisez chaque ligne avant de coller. Un code que vous ne comprenez pas peut casser toute la construction, ou mettre dans votre app quelque chose de nuisible ou d’interdit par les stores. Le contrôle ici ne repère que les cas évidents : il ne prouve pas que le code est sûr.'],
  accept: ['I have read this code, I know what it does and I take responsibility for it', 'J’ai lu ce code, je sais ce qu’il fait et j’en prends la responsabilité'],
  ready: ['Ready for your tests', 'Prêt pour vos tests'], hold: ['Built. Fix the red points before submitting', 'Construit. Corrigez les points rouges avant l’envoi'], stop: ['Stopped: fix these first', 'Arrêté : corrigez d’abord'], failed: ['Build failed', 'Échec de la construction'],
};
const FIELDS = [
  ['appName', 'App name (30 max)', 'Nom de l’app (30 max)'], ['bundleId', 'App ID, on your domain (fr.mybusiness.app)', 'Identifiant, sur votre domaine (fr.monentreprise.app)'], ['company', 'Business name', 'Nom de l’entreprise'], ['sector', 'Activity', 'Activité'],
  ['goal', 'What the app must do', 'Ce que l’app doit faire'], ['shortDesc', 'Short description (80 max)', 'Description courte (80 max)'], ['description', 'Full description', 'Description complète', 'area'], ['subtitle', 'App Store subtitle (30 max)', 'Sous-titre App Store (30 max)'], ['keywords', 'App Store keywords, comma separated', 'Mots-clés App Store, séparés par des virgules'],
  ['email', 'Contact e-mail', 'E-mail de contact', 'email'], ['phone', 'Phone', 'Téléphone', 'tel'], ['address', 'Address', 'Adresse'], ['website', 'Website (https)', 'Site web (https)', 'url'], ['privacyUrl', 'Privacy policy address (https)', 'Adresse de la politique de confidentialité (https)', 'url'], ['supportUrl', 'Support page (https)', 'Page d’assistance (https)', 'url'],
  ['services', 'Services, one per line: title | detail | price', 'Services, un par ligne : titre | détail | prix', 'area'], ['faq', 'Questions, one per line: question | answer', 'Questions, une par ligne : question | réponse', 'area'], ['tasks', 'Starter checklist, one per line', 'Liste de départ, une par ligne', 'area'],
  ['color', 'Brand colour', 'Couleur de la marque', 'color'], ['version', 'Version', 'Version'], ['build', 'Build number', 'Numéro de build', 'number'],
];

let lang = store.get('lang') || (navigator.language?.startsWith('fr') ? 'fr' : 'en');
let tab = 0, result = null;
const i = () => (lang === 'fr' ? 1 : 0);
const t = (k) => UI[k][i()];

const toText = (b) => ({ ...b, services: (b.services || []).map((s) => [s.title, s.detail, s.price].join(' | ')).join('\n'), faq: (b.faq || []).map((f) => `${f.q} | ${f.a}`).join('\n'), tasks: (b.tasks || []).join('\n') });
const lines = (s) => String(s || '').split('\n').map((l) => l.trim()).filter(Boolean);

function readForm() {
  const f = $('#form'), v = (n) => f.elements[n]?.value ?? '';
  const raw = Object.fromEntries(FIELDS.map(([n]) => [n, v(n)]));
  raw.services = lines(raw.services).map((l) => { const [title, detail, price] = l.split('|').map((x) => x.trim()); return { title, detail, price }; });
  raw.faq = lines(raw.faq).map((l) => { const [q, ...a] = l.split('|'); return { q: q.trim(), a: a.join('|').trim() }; });
  raw.tasks = lines(raw.tasks);
  const checked = (n) => [...f.querySelectorAll(`input[name=${n}]:checked`)].map((x) => x.value);
  raw.screens = parseScreens($('#screens').value);
  raw.custom = [...document.querySelectorAll('.block')].map((n) => ({ title: n.querySelector('input').value, code: n.querySelector('textarea').value }));
  return { ...raw, platforms: checked('platforms'), modules: checked('modules'), account: v('account'), lang: v('appLang') };
}

function drawForm(brief) {
  const f = $('#form'), b = toText(brief);
  f.replaceChildren();
  for (const [name, en, fr, type] of FIELDS) {
    const input = type === 'area' ? el('textarea', { name }) : el('input', { name, type: type || 'text' });
    input.value = b[name] ?? '';
    f.append(el('label', {}, i() ? fr : en, input));
  }
  const group = (title, name, items, on) => f.append(el('fieldset', {}, el('legend', {}, title), ...items.map(([value, text]) => el('label', {}, el('input', { type: 'checkbox', name, value, checked: on.includes(value) }), text))));
  group(i() ? 'Plateformes' : 'Platforms', 'platforms', [['android', 'Android'], ['ios', 'iOS']], b.platforms || ['android', 'ios']);
  group(i() ? 'Fonctions' : 'Features', 'modules', Object.entries(MODULES).map(([k, v]) => [k, v[i()]]), b.modules || Object.keys(MODULES));
  const select = (name, title, options, value) => { const s = el('select', { name }, ...options.map(([v, x]) => el('option', { value: v }, x))); s.value = value; f.append(el('label', {}, title, s)); };
  select('account', i() ? 'Compte développeur' : 'Developer account', [['personal', i() ? 'Personnel' : 'Personal'], ['organization', i() ? 'Organisation' : 'Organization']], b.account || 'personal');
  select('appLang', i() ? 'Langue de l’app' : 'App language', [['en', 'English'], ['fr', 'Français']], b.lang || lang);
}

function drawOwn(brief) {
  const b = normalize(brief);
  $('#screens').value = toScreenText(b.screens);
  $('#accept').checked = false;
  $('#starters').replaceChildren(...STARTERS.map((s) => el('button', { type: 'button', className: 'ghost', onclick: () => {
    const now = $('#screens').value.trim();
    $('#screens').value = `${now ? `${now}\n\n` : ''}${s[2 + i()]}`;
    persist();
  } }, s[i()])));
  $('#blocks').replaceChildren(...Array.from({ length: CODE_LIMITS.blocks }, (_, k) => {
    const c = b.custom[k] || { title: '', code: '' };
    const title = el('input', { value: c.title, maxLength: CODE_LIMITS.title, placeholder: i() ? `Titre du bloc ${k + 1}` : `Block ${k + 1} title` });
    const code = el('textarea', { rows: 6, spellcheck: false, value: c.code, placeholder: k ? '' : CODE_SAMPLE });
    const meter = el('small', { className: 'meter' });
    const measure = () => {
      const text = code.value.replace(/\r\n?/g, '\n').replace(/\s+$/, '');
      const lines = text ? text.split('\n').length : 0;
      const problems = text ? codeProblems(text) : [];
      meter.textContent = `${lines}/${CODE_LIMITS.lines} ${i() ? 'lignes' : 'lines'} · ${text.length}/${CODE_LIMITS.chars} ${i() ? 'caractères' : 'characters'} · ${CODE_LIMITS.width} ${i() ? 'max par ligne' : 'max per line'}${problems.length ? ` — ${problems.map((p) => p[i()]).join(' ; ')}` : text ? ' ✓' : ''}`;
      meter.classList.toggle('bad', problems.length > 0);
    };
    // New code must be accepted again.
    code.addEventListener('input', () => { $('#accept').checked = false; measure(); });
    measure();
    const block = el('details', { className: 'block', open: !!c.code }, el('summary', {}, `${i() ? 'Bloc' : 'Block'} ${k + 1}`), title, code, meter);
    title.addEventListener('change', persist);
    code.addEventListener('change', persist);
    return block;
  }));
}

function drawPreview() {
  const b = normalize(readForm()), color = rgb(b.color), ink = inkOn(color);
  const fact = (a, z) => el('span', {}, el('strong', {}, a), z);
  const row = (k, v) => [el('dt', {}, k), el('dd', {}, v || '—')];
  $('#card').replaceChildren(
    el('div', { className: 'head' }, el('div', { className: 'icon', style: `background:${b.color};color:rgb(${ink})` }, initials(b.appName)), el('div', {}, el('b', {}, b.appName || '—'), el('small', {}, b.company || '—'), el('small', {}, b.shortDesc))),
    el('div', { className: 'facts' }, fact('—', i() ? 'pas encore noté' : 'no rating yet'), fact(b.version, 'version'), fact(i() ? 'Aucune' : 'None', i() ? 'donnée collectée' : 'data collected'), fact(b.platforms.map((p) => (p === 'ios' ? 'iOS' : 'Android')).join(' · '), i() ? 'plateformes' : 'platforms')),
    el('dl', {}, ...row(i() ? 'Développeur' : 'Developer', b.company || b.appName), ...row('E-mail', b.email), ...row(i() ? 'Site' : 'Website', b.website), ...row(i() ? 'Adresse' : 'Address', b.address), ...row(i() ? 'Confidentialité' : 'Privacy', b.privacyUrl), ...row(i() ? 'Identifiant' : 'App ID', b.bundleId)),
  );
  $('#backlog').replaceChildren(...plan(readForm()).backlog.map((x) => el('li', {}, el('span', { className: `tag ${x.priority}` }, x.priority), x.text)));
}

function drawPath(state = {}, pads = []) {
  const svg = $('#path'), NS = 'http://www.w3.org/2000/svg';
  const s = (tag, attrs, ...kids) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); n.append(...kids); return n; };
  const pt = (k) => [30 + k * 76, 62 + (k % 2 ? -22 : 14)];
  const title = svg.querySelector('title');
  const route = `M${ROLES.map((_, k) => pt(k).join(' ')).join(' L')} L650 62 L690 30 M650 62 L690 96`;
  svg.replaceChildren(title, s('path', { d: route, class: 'route' }),
    ...ROLES.map(([id], k) => { const [x, y] = pt(k); return s('g', { class: `node ${state[id] || ''}` }, s('circle', { cx: x, cy: y, r: 9 }), s('text', { x, y: y + (k % 2 ? -16 : 28) }, id.toUpperCase())); }),
    ...[['android', 'ANDROID', 8], ['ios', 'iOS', 74]].map(([id, name, y]) => s('g', { class: `pad ${pads.includes(id) ? 'on' : ''}` }, s('rect', { x: 690, y, width: 100, height: 44 }), s('text', { x: 740, y: y + 26 }, name))));
}

function testList() {
  const items = [
    ['Android: test-and-build passes (tests, lint, .aab)', 'Android : test-and-build réussit (tests, analyse, .aab)'], ['iOS: ./test.sh passes on a Mac, or the GitHub workflow is green', 'iOS : ./test.sh réussit sur Mac, ou le workflow GitHub est vert'],
    ['Every screen tried on a real phone', 'Chaque écran essayé sur un vrai téléphone'], ['Large text, rotation and dark surroundings checked', 'Grand texte, rotation et faible lumière vérifiés'], ['A request e-mail really arrives', 'Une demande par e-mail arrive vraiment'], ['Prices, hours and contact details are right', 'Prix, horaires et contacts exacts'],
    ['Privacy policy online and its link opens from the app', 'Politique en ligne et lien ouvert depuis l’app'], ['Upload key saved in a safe place', 'Clé d’envoi sauvegardée en lieu sûr'], ['Testers invited (Play closed test, TestFlight)', 'Testeurs invités (test fermé Play, TestFlight)'],
  ];
  const done = store.get('tests') || [];
  $('#tests').replaceChildren(...items.map((x, k) => {
    const box = el('input', { type: 'checkbox', checked: done.includes(k), style: 'width:auto', onchange: () => { const d = new Set(store.get('tests') || []); d[box.checked ? 'add' : 'delete'](k); store.set('tests', [...d]); } });
    return el('li', {}, el('label', { style: 'display:flex;gap:10px;margin:0' }, box, x[i()]));
  }));
}

function drawResult() {
  const r = result;
  $('#result').hidden = !r;
  const how = r?.files.find((f) => /HOW-TO|A-LIRE/.test(f.path));
  $('#howto').textContent = how ? how.data : i() ? 'Lancez d’abord « Construire ».' : 'Run the build first.';
  $('#stores').replaceChildren(...[['Google Play', 'https://play.google.com/console', 'android'], ['App Store Connect', 'https://appstoreconnect.apple.com', 'ios']].filter(([, , p]) => !r || r.brief.platforms.includes(p))
    .map(([name, url]) => el('div', {}, el('h2', {}, name), el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', style: 'color:var(--blue)' }, url))));
  if (!r) return;
  $('#status').textContent = t(r.status);
  $('#status').className = `status ${r.status === 'ready' ? 'ok' : r.status === 'hold' ? 'warn' : 'stop'}`;
  $('#download').hidden = !r.ok;
  const order = ['stop', 'hold', 'warn', 'todo', 'ok'];
  $('#checks').replaceChildren(...[...r.checks].sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level)).map((c) => el('li', {}, el('span', { className: `tag ${c.level}` }, c.level), el('span', {}, `${c.store === 'both' ? '' : `${c.store === 'ios' ? 'iOS' : 'Android'} · `}${c.text} `, c.source ? el('a', { href: c.source, target: '_blank', rel: 'noopener noreferrer' }, 'source') : ''))));
  $('#files').textContent = r.files.map((f) => f.path).join('\n');
}

function draw(brief) {
  document.documentElement.lang = lang;
  $('#lang').textContent = lang === 'fr' ? 'EN' : 'FR';
  for (const n of document.querySelectorAll('[data-t]')) n.textContent = t(n.dataset.t);
  $('#tabs').replaceChildren(...UI.tabs[i()].map((name, k) => el('button', { type: 'button', role: 'tab', ariaSelected: String(k === tab), onclick: () => show(k) }, name)));
  drawForm(brief);
  drawOwn(brief);
  drawPreview();
  testList();
  drawResult();
}

function show(k) {
  tab = k;
  ['plan', 'build', 'test', 'publish'].forEach((id, n) => { $(`#${id}`).hidden = n !== k; });
  [...$('#tabs').children].forEach((b, n) => { b.ariaSelected = String(n === k); });
}

async function go() {
  $('#go').disabled = true;
  $('#log').replaceChildren();
  result = null; drawResult();
  const state = {}, brief = readForm();
  drawPath(state);
  try {
    const steps = [];
    const r = await run(brief, { acceptCustom: $('#accept').checked, onStep: (id, note) => steps.push([id, note]) });
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const [id, note] of steps) {
      state[id] = 'run'; drawPath(state);
      if (!calm) await new Promise((ok) => setTimeout(ok, 260));
      state[id] = 'done'; drawPath(state);
      $('#log').append(el('li', {}, el('b', {}, ROLES.find((x) => x[0] === id)[i() + 1]), ` — ${note}`));
    }
    result = r; drawPath(state, r.ok ? r.brief.platforms : []); drawResult();
  } catch (e) {
    $('#log').append(el('li', { className: 'stop' }, `${t('failed')}: ${e.message}`));
  }
  $('#go').disabled = false;
}

const persist = () => { store.set('brief', normalize(readForm())); drawPreview(); if (result) { result = null; drawResult(); drawPath(); } };
$('#form').addEventListener('change', persist);
$('#screens').addEventListener('change', persist);
$('#screens').addEventListener('input', drawPreview);
$('#accept').addEventListener('change', () => { result = null; drawResult(); drawPath(); });
$('#form').addEventListener('input', drawPreview);
$('#form').addEventListener('submit', (e) => e.preventDefault());
$('#go').addEventListener('click', go);
$('#lang').addEventListener('click', () => { const b = normalize(readForm()); lang = lang === 'fr' ? 'en' : 'fr'; store.set('lang', lang); result = null; draw(b); });
$('#example').addEventListener('click', () => { draw(EXAMPLE); persist(); });
const download = (data, name, type) => { const a = el('a', { href: URL.createObjectURL(new Blob([data], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
$('#save').addEventListener('click', () => download(`${JSON.stringify(normalize(readForm()), null, 2)}\n`, 'xp3rt.brief.json', 'application/json'));
$('#load').addEventListener('change', async (e) => { const file = e.target.files[0]; if (!file) return; try { draw(normalize(JSON.parse(await file.text()))); persist(); } catch { alert(i() ? 'Fichier illisible.' : 'This file cannot be read.'); } e.target.value = ''; });
$('#download').addEventListener('click', () => download(result.pack(), `${result.name}.zip`, 'application/zip'));

draw(store.get('brief') || { lang, platforms: ['android', 'ios'], color: '#1f4b99', version: '1.0.0', build: 1 });
drawPath();
document.title = `Xp3rt_Dev ${VERSION} · MTbot #7`;
