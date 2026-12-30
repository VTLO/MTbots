// AgentsOnDuty: the switch, the daily slot, the 30-day overview and the patrol report on screen.
import { runPatrol, patrolBody, patrolHtml, PATROL_CSS, DEGREES } from './patrol.js';
import { dayKey, windowStart, plan, dayStatus, isDue, ics, validTime } from './calendar.js';
import { LIMITS } from './zip.js';

const KEY = 'gk3-patrol';
const T = {
  en: { duty: 'AgentsOnDuty', on: 'On', off: 'Off', time: 'Daily patrol at', folder: 'Choose the folder to patrol', cal: '30-day patrol overview', hint: 'Tap a coming day to skip or restore it. The daily patrol runs while this page is open; a missed slot of today runs when you open it.', ics: 'Add to my calendar (.ics)', save: 'Save this patrol report', need: 'Nothing to patrol yet: load files above or choose a folder.', perm: 'Folder access not granted: switch Off then On to allow it again.', running: 'Patrolling…', planned: 'planned', skipped: 'skipped', missed: 'missed', today: 'today', changed: 'Calendar changed: export the .ics again to update your agenda.' },
  fr: { duty: 'AgentsOnDuty', on: 'Activé', off: 'Arrêté', time: 'Patrouille chaque jour à', folder: 'Choisir le dossier à surveiller', cal: 'Vue des patrouilles sur 30 jours', hint: 'Touchez un jour à venir pour l’ignorer ou le rétablir. La patrouille du jour tourne tant que cette page est ouverte ; un créneau du jour manqué part à l’ouverture.', ics: 'Ajouter à mon agenda (.ics)', save: 'Enregistrer ce rapport de patrouille', need: 'Rien à surveiller : chargez des fichiers ci-dessus ou choisissez un dossier.', perm: 'Accès au dossier non accordé : coupez puis réactivez pour l’autoriser.', running: 'Patrouille en cours…', planned: 'prévu', skipped: 'ignoré', missed: 'manqué', today: 'aujourd’hui', changed: 'Calendrier modifié : exportez à nouveau le .ics pour mettre l’agenda à jour.' },
};
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

let state = { on: false, time: '09:00', since: null, skipped: [], history: [], last: null };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.history) && Array.isArray(s.skipped)) state = { ...state, ...s }; } catch { /* no storage */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* memory only */ } };

let lang = 'en', loaded = null, folder = null, busy = false, pending = false, note = '';

// The chosen folder is remembered so a later patrol reads what is on disk then.
function store(mode, value) {
  return new Promise((resolve) => {
    try {
      const open = indexedDB.open('gk3', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('h');
      open.onerror = () => resolve(null);
      open.onsuccess = () => {
        const os = open.result.transaction('h', mode).objectStore('h');
        const q = value ? os.put(value, 'folder') : os.get('folder');
        q.onsuccess = () => resolve(q.result); q.onerror = () => resolve(null);
      };
    } catch { resolve(null); }
  });
}

async function readFolder(handle) {
  const files = []; let total = 0, skipped = 0;
  const walk = async (dir, rel) => {
    for await (const h of dir.values()) {
      const path = rel ? `${rel}/${h.name}` : h.name;
      if (h.kind === 'directory') {
        if (h.name === '.git') files.push({ path: `${path}/HEAD`, data: new Uint8Array() });
        else if (h.name !== 'node_modules') await walk(h, path);
      } else {
        const f = await h.getFile();
        if (f.size > LIMITS.file || total + f.size > LIMITS.total || files.length >= LIMITS.files) { skipped++; continue; }
        total += f.size; files.push({ path, data: new Uint8Array(await f.arrayBuffer()) });
      }
    }
  };
  await walk(handle, '');
  return { files, skipped, name: handle.name, source: 'disk' };
}

async function patrol(trigger, ask = false) {
  if (busy) return;
  busy = true; note = T[lang].running; draw();
  try {
    let src = loaded;
    if (folder) {
      let p = await folder.queryPermission({ mode: 'read' });
      if (p !== 'granted' && ask) p = await folder.requestPermission({ mode: 'read' });
      if (p !== 'granted') throw new Error(T[lang].perm);
      src = await readFolder(folder);
    }
    if (!src?.files.length) { pending = state.on; note = T[lang].need; return; }
    const rec = await runPatrol(src.files, { previous: state.last, trigger, source: src.source, name: src.name, skipped: src.skipped });
    state.last = rec;
    state.history = [...state.history, { day: rec.day, at: rec.at, level: rec.level, trigger }].slice(-120);
    pending = false; note = ''; keep(); show();
  } catch (e) { note = e.message; } finally { busy = false; draw(); }
}

function show() {
  $('patrol-report').innerHTML = state.last ? patrolBody(state.last, lang) : '';
  $('patrol-save').hidden = !state.last;
}

function draw() {
  const t = T[lang], today = dayKey(new Date()), start = windowStart(state.since, today);
  $('duty-label').textContent = t.duty;
  const sw = $('duty');
  sw.setAttribute('aria-checked', String(state.on)); $('duty-state').textContent = state.on ? t.on : t.off;
  $('time-label').textContent = t.time; $('duty-time').value = state.time;
  $('duty-folder').textContent = folder ? `📁 ${folder.name}` : t.folder;
  $('duty-folder').hidden = !window.showDirectoryPicker;
  $('cal-title').textContent = t.cal; $('cal-hint').textContent = t.hint; $('cal-ics').textContent = t.ics; $('patrol-save').textContent = t.save;
  $('duty-msg').textContent = note;
  $('cal').replaceChildren(...plan(start).map((k) => {
    const s = dayStatus(k, { today, since: state.since, history: state.history, skipped: state.skipped });
    const d = DEGREES.find((x) => x[0] === s);
    const label = d ? d[lang === 'fr' ? 2 : 1] : t[s];
    const date = new Date(`${k}T12:00`).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: '2-digit', month: '2-digit' });
    const b = el('button', { type: 'button', className: `day d-${s}${k === today ? ' now' : ''}`, title: `${k} · ${label}`, disabled: k < today || !!d }, el('b', { textContent: date }), el('small', { textContent: d ? label.split(' ·')[0] : label }));
    b.setAttribute('aria-label', `${k}${k === today ? ' ' + t.today : ''}: ${label}`);
    b.onclick = () => { state.skipped = s === 'skipped' ? state.skipped.filter((x) => x !== k) : [...state.skipped, k]; note = t.changed; keep(); draw(); };
    return b;
  }));
}

function tick() {
  if (!state.on || busy || !isDue(new Date(), state.time, state.history, state.skipped)) return;
  if (loaded || folder) patrol('schedule');
  else if (note !== T[lang].need) { note = T[lang].need; draw(); } // never silent about a patrol that could not run
}

export function setLang(l) { lang = l; note = ''; show(); draw(); }
export function setFiles(files, name, skipped = 0) {
  loaded = { files, name, skipped, source: 'snapshot' };
  if (pending && state.on) patrol('switch'); else tick();
}

export async function initDuty(l) {
  lang = l;
  document.head.append(el('style', { textContent: PATROL_CSS }));
  $('duty').onclick = () => {
    state.on = !state.on; pending = false; note = '';
    if (state.on) { state.since = windowStart(state.since, dayKey(new Date())); keep(); draw(); patrol('switch', true); } else { keep(); draw(); }
  };
  $('duty-time').onchange = (e) => { if (validTime(e.target.value)) { state.time = e.target.value; note = T[lang].changed; keep(); draw(); } };
  $('duty-folder').onclick = async () => {
    try { folder = await window.showDirectoryPicker({ mode: 'read' }); } catch { return; }
    await store('readwrite', folder); draw();
    if (state.on) patrol('switch');
  };
  $('cal-ics').onclick = () => {
    const today = dayKey(new Date()), keys = plan(today).filter((k) => !state.skipped.includes(k));
    download('gatekeep3r-patrols.ics', ics(keys, state.time, lang), 'text/calendar');
  };
  $('patrol-save').onclick = () => download(`gatekeep3r-patrol-${state.last.day}.html`, patrolHtml(state.last, lang), 'text/html');
  show(); draw();
  if (window.showDirectoryPicker) { folder = (await store('readonly')) || null; draw(); }
  setInterval(tick, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); draw(); } });
  tick();
}

function download(name, data, type) {
  const a = el('a', { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
