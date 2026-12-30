import { audit, safeRelease, seal, verify } from './engine.js';
import { RULES, STATIONS } from './rules.js';
import { reportHtml, GATE, WORDS } from './report.js';
import { unzip, safePath, LIMITS } from './zip.js';
import { initDuty, setLang, setFiles } from './duty.js';
import { initVault, setVaultLang, setVaultFiles } from './vaultui.js';

const T = {
  en: { tag: 'The guardian of your data and of what the other bots build. Code only, offline.', panel: 'Control panel', s1: 'Drop what you are about to put online', s2: 'Read the six posts and fix what is red', s3: 'Take the cleaned copy and seal it', drop: 'Drop a zip or files here', dropsub: 'Nothing leaves your computer.', pickzip: 'Choose zip or files', pickdir: 'Choose a folder', demo: 'Try the demo', release: 'Safe release (zip)', report: 'Report', seal: 'Seal files', verify: 'Check a seal', files: 'files read', refused: 'Release refused: fix the critical and high findings first.', done: 'Cleaned copy downloaded.', left: 'left out', intact: 'Seal intact: nothing changed.', broken: 'Seal broken', badseal: 'This is not a GateKeep3r seal.', reading: 'Reading…', none: 'Nothing flagged by the checks.', limit: 'Automatic checks on your own files. This is not a penetration test or a certification.' },
  fr: { tag: 'Le gardien de vos données et de ce que les autres bots produisent. Du code seul, hors ligne.', panel: 'Tableau de commande', s1: 'Déposez ce que vous allez mettre en ligne', s2: 'Lisez les six postes et corrigez le rouge', s3: 'Prenez la copie nettoyée et scellez-la', drop: 'Déposez ici un zip ou des fichiers', dropsub: 'Rien ne quitte votre ordinateur.', pickzip: 'Choisir zip ou fichiers', pickdir: 'Choisir un dossier', demo: 'Essayer la démo', release: 'Version sûre (zip)', report: 'Rapport', seal: 'Sceller', verify: 'Vérifier un sceau', files: 'fichiers lus', refused: 'Version refusée : corrigez d’abord les points critiques et élevés.', done: 'Copie nettoyée téléchargée.', left: 'écartés', intact: 'Sceau intact : rien n’a changé.', broken: 'Sceau rompu', badseal: 'Ce n’est pas un sceau GateKeep3r.', reading: 'Lecture…', none: 'Aucun point relevé par les contrôles.', limit: 'Contrôles automatiques de vos propres fichiers. Ce n’est ni un test d’intrusion ni une certification.' },
};
const $ = (id) => document.getElementById(id);
let lang = (navigator.language || '').startsWith('fr') ? 'fr' : 'en', files = null, report = null, skipped = 0;
const t = (k) => T[lang][k];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const COLOR = { clear: '#2fd28a', low: '#4ea1ff', medium: '#f2b517', high: '#ff7a2f', critical: '#ff4d4d', idle: '#1b2233' };

// Mimic diagram: one jack per post on a single line ending at the gate.
function mimic() {
  const i = lang === 'fr' ? 2 : 1;
  const jacks = STATIONS.map((s, n) => {
    const x = 70 + n * 132, c = report ? COLOR[report.stations[s[0]]] : COLOR.idle;
    return `<circle cx="${x}" cy="56" r="24" fill="${c}" stroke="#2b3240" stroke-width="5"/><circle cx="${x}" cy="56" r="8" fill="#121826"/><text x="${x}" y="108" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${s[i].replace('&', '&amp;')}</text>`;
  }).join('');
  const open = report && report.gate === 'open';
  $('mimic').innerHTML = `<svg viewBox="0 0 900 150" role="img" aria-label="${STATIONS.map((s) => s[i].replace('&', '&amp;') + (report ? ': ' + report.stations[s[0]] : '')).join(', ')}"><path d="M20 56H830" stroke="#f4f1e8" stroke-width="10"/><path class="${report ? 'flow' : ''}" d="M20 56H830" stroke="#70819a" stroke-width="3"/>${jacks}<g transform="translate(830 56)"><circle r="9" fill="#d8b56a"/><path d="M0 0 ${open ? 'L52 0' : 'L40 -34'}" stroke="#d8b56a" stroke-width="10" stroke-linecap="round"/><circle cx="56" r="9" fill="#d8b56a"/></g></svg>`;
}

function render() {
  document.documentElement.lang = lang;
  $('lang').textContent = lang === 'fr' ? 'EN' : 'FR';
  document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t); });
  mimic();
  $('actions').hidden = !report;
  $('list').replaceChildren();
  $('verdict').replaceChildren();
  if (!report) return;
  const i = lang === 'fr' ? 1 : 0;
  $('verdict').append(el('b', { textContent: `${GATE[report.gate][i]} · ${report.score}/100`, style: `color:${COLOR[{ open: 'clear', caution: 'medium', closed: 'critical' }[report.gate]]}` }), `${report.files} ${t('files')}${report.bots.length ? ' · ' + report.bots.join(' + ') : ''}${report.unread + skipped ? ` · ${report.unread + skipped} ${t('left')}` : ''}`);
  if (!report.findings.length) $('list').append(el('div', { className: 'card clear', textContent: t('none') }));
  for (const f of report.findings) {
    const x = RULES[f.rule];
    $('list').append(el('article', { className: `card ${f.severity}` },
      el('span', { className: 'tag', textContent: WORDS[lang][f.severity] }),
      el('h3', { textContent: x[2 + i * 2] }),
      el('code', { textContent: `${f.file || report.root || '.'}${f.line ? ':' + f.line : ''}${f.proof ? ' · ' + f.proof : ''}` }),
      el('p', { textContent: x[3 + i * 2] })));
  }
}

function save(name, data, type) {
  const a = el('a', { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const say = (s) => { $('msg').textContent = s; };

function run(list, name) { files = list; report = audit(files); say(''); render(); setFiles(files, name, skipped); setVaultFiles(files, name, skipped); }

async function load(items) { // items: [{file, path}]
  say(t('reading')); skipped = 0;
  const out = []; let total = 0;
  try {
    for (const { file, path } of items) {
      const p = safePath(path);
      if (!p || file.size > LIMITS.file || (total += file.size) > LIMITS.total || out.length >= LIMITS.files) { skipped++; continue; }
      const data = new Uint8Array(await file.arrayBuffer());
      if (/\.zip$/i.test(p) && items.length === 1) { const z = await unzip(data); skipped += z.skipped.length; out.push(...z.files); } else out.push({ path: p, data });
    }
    if (out.length) run(out, items.length === 1 ? items[0].path : `${out.length}-files`); else say('0 ' + t('files'));
  } catch (e) { say(e.message); }
}
const fromInput = (input) => [...input.files].map((file) => ({ file, path: file.webkitRelativePath ? file.webkitRelativePath.split('/').slice(1).join('/') : file.name }));
async function walkEntry(entry, path, out) {
  if (entry.isFile) out.push({ file: await new Promise((res, rej) => entry.file(res, rej)), path });
  else {
    const reader = entry.createReader();
    for (;;) { const batch = await new Promise((res, rej) => reader.readEntries(res, rej)); if (!batch.length || out.length > LIMITS.files) break; for (const e of batch) await walkEntry(e, `${path}/${e.name}`, out); }
  }
}

for (const [b, i] of [['pick-zip', 'in-zip'], ['pick-dir', 'in-dir'], ['b-verify', 'in-seal']]) $(b).onclick = (e) => { e.stopPropagation(); $(i).click(); };
for (const id of ['in-zip', 'in-dir']) $(id).onchange = (e) => { load(fromInput(e.target)); e.target.value = ''; };
const drop = $('drop');
drop.onclick = (e) => { if (!e.target.closest('button')) $('in-zip').click(); };
drop.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === drop) { e.preventDefault(); $('in-zip').click(); } };
drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = async (e) => {
  e.preventDefault(); drop.classList.remove('over');
  const entries = [...e.dataTransfer.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean), dropped = [...e.dataTransfer.files];
  if (!entries.some((x) => x.isDirectory)) return load(dropped.map((file) => ({ file, path: file.name })));
  const out = [];
  if (entries.length === 1) { const top = entries[0].createReader(); for (;;) { const b = await new Promise((r, j) => top.readEntries(r, j)); if (!b.length) break; for (const x of b) await walkEntry(x, x.name, out); } }
  else for (const x of entries) await walkEntry(x, x.name, out);
  return load(out);
};
$('lang').onclick = () => { lang = lang === 'fr' ? 'en' : 'fr'; say(''); render(); setLang(lang); setVaultLang(lang); };
$('demo').onclick = (e) => {
  e.stopPropagation(); skipped = 0;
  const f = (path, s) => ({ path, data: new TextEncoder().encode(s) });
  run([f('wibi.config.json', '{}'), f('site/index.html', ['<!doctype html><h1>Demo shop</h1><', 'script src="https://cdn.example/x.js"></', 'script>'].join('')), f('site/app.js', ['const apiKey = ', '"', ['demo', 'Zk3v9Qm2Lx8Rt5'].join('-'), '";'].join('')), f('site/clients.csv', Array.from({ length: 8 }, (_, i) => `client${i}@example.org`).join('\n')), f('site/.env', 'DB_PASSWORD=demo')], 'demo');
};
$('b-report').onclick = () => save('gatekeep3r-report.html', reportHtml(report, lang), 'text/html');
$('b-release').onclick = () => { const r = safeRelease(files, report); if (r.blocked) return say(t('refused')); save('safe-release.zip', r.zip(), 'application/zip'); say(`${t('done')} ${r.files.length} · ${r.left.length} ${t('left')}`); };
$('b-seal').onclick = async () => save('seal.json', JSON.stringify(await seal(files, report.date), null, 2), 'application/json');
$('in-seal').onchange = async (e) => {
  const file = e.target.files[0]; e.target.value = '';
  try {
    const m = JSON.parse(await file.text());
    if (!m.files || m.algorithm !== 'SHA-256') throw new Error();
    const v = await verify(files, m);
    say(v.intact ? t('intact') : `${t('broken')}: ${[...v.changed.map((p) => '~' + p), ...v.added.map((p) => '+' + p), ...v.removed.map((p) => '-' + p)].slice(0, 20).join(' ')}`);
  } catch { say(t('badseal')); }
};
render();
initDuty(lang);
initVault(lang);
