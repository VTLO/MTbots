import { RECIPES, byId, defaults, buildCommand, packsFor, PACKS, probe, runRecipe, runPack, packFiles, report, zip, logTime, stem } from './engine.js';
import { webRunner } from './web-runner.js';
import { filmSet } from './scene.js';
import { TITLES } from './fr.js';

const runner = webRunner(), $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
let lang = load('m3w.lang', /^fr/.test(navigator.language) ? 'fr' : 'en');
const T = (en, fr) => (lang === 'fr' ? fr : en);
const title = (r) => (lang === 'fr' && TITLES[r.id]) || r.title;
const CATS = [['all', 'All', 'Tout', null], ['convert', 'Convert', 'Convertir', ['Transcode', 'Compression & quality', 'Delivery']], ['audio', 'Audio', 'Audio', ['Audio', 'Audio clean-up & mix']], ['edit', 'Edit', 'Montage', ['Cut & join', 'Speed & time', 'Scale, crop, overlay', 'GIF']], ['fx', 'Effects', 'Effets', ['Picture & colour', 'Text & overlays']], ['inspect', 'Inspect', 'Analyse', ['Frames & streaming', 'Analysis', 'Custom']]];

const S = { file: null, info: null, pack: null, rows: [], packZip: null, cat: 'all', q: '', id: 'crf', picks: {}, values: {}, command: {}, running: false, what: '', progress: -1, duration: 0, log: '', samples: [], result: null, error: '', stop: false };
const form = (r) => ({ picks: (S.picks[r.id] ||= {}), values: (S.values[r.id] ||= defaults(r)) });
const wrap = (f) => ({ name: f.name, blob: f });
const urls = [];
const url = (data, name) => { const type = { mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mkv: 'video/x-matroska', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', zip: 'application/zip' }[name.split('.').pop().toLowerCase()] || 'application/octet-stream'; const u = URL.createObjectURL(new Blob([data], { type })); urls.push(u); return u; };

function onLog(l) {
  S.log = `${S.log}${l}\n`.slice(-20000);
  const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(l); if (d && !S.duration) S.duration = +d[1] * 3600 + +d[2] * 60 + +d[3];
  const at = logTime(l);
  if (at !== null) { if (S.duration) S.progress = Math.min(1, at / S.duration); S.samples.push([+(/fps=\s*([\d.]+)/.exec(l) || [0, 0])[1], +(/bitrate=\s*([\d.]+)/.exec(l) || [0, 0])[1]]); if (S.samples.length > 120) S.samples.shift(); }
  const pre = $('#log'); if (pre) { pre.textContent = S.log.slice(-4000); pre.scrollTop = pre.scrollHeight; }
  drawScope();
}
function drawScope() {
  const c = $('#scope'); if (!c) return;
  const g = c.getContext('2d'), W = (c.width = c.clientWidth), H = (c.height = 120);
  g.strokeStyle = '#262626'; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  [['#00d4d4', 0, 'fps'], ['#ff2d6f', 1, 'kb/s']].forEach(([col, i, label], k) => {
    const max = Math.max(1, ...S.samples.map((s) => s[i]));
    g.strokeStyle = col; g.fillStyle = `${col}22`; g.lineWidth = 2; g.beginPath(); g.moveTo(0, H);
    S.samples.forEach((s, n) => g.lineTo((n / Math.max(1, S.samples.length - 1)) * W, H - (s[i] / max) * (H - 18)));
    g.lineTo(W, H); g.fill(); g.stroke();
    g.fillStyle = col; g.font = '11px monospace'; g.fillText(`${label} ${S.samples.length ? Math.round(S.samples.at(-1)[i]) : '–'}`, 8 + k * 90, 13);
  });
}

function begin(what) { Object.assign(S, { running: true, what, progress: -1, duration: 0, log: '', samples: [], error: '', stop: false }); }
async function engine() { if (!S.loaded) { S.what = T('Loading the engine…', 'Chargement du moteur…'); await runner.load(); S.loaded = true; } }

async function setFile(f) {
  if (!f || S.running) return;
  S.file = f; S.info = null; S.rows = []; S.packZip = null;
  begin(T('Reading the file…', 'Lecture du fichier…')); render();
  try { await engine(); S.info = await probe(runner, wrap(f)); if (!packsFor(S.info).length) S.error = T('No picture and no sound found in this file.', 'Aucune image ni son dans ce fichier.'); }
  catch (e) { S.error = e.message; }
  S.running = false; render();
}
async function shoot(ids) {
  if (S.running || !S.file) return;
  begin(''); S.rows = []; S.packZip = null; render();
  const all = [];
  try {
    for (const id of ids) {
      if (S.stop) break;
      const pack = PACKS.find((p) => p.id === id), lane = { pack, steps: [] };
      S.rows.push(lane);
      const res = await runPack(runner, pack, wrap(S.file), { info: S.info, stopped: () => S.stop, onLog, onStep: (i, row) => { if (S.stop && row.state === 'fail') row.why = T('cut', 'coupé'); lane.steps[i] = row; S.what = `${T(pack.en, pack.fr)} · ${i + 1}/${pack.steps.length}`; S.duration = 0; S.progress = -1; render(); } });
      all.push(res);
    }
    if (all.length && !S.stop) {
      const many = all.length > 1;
      const files = all.flatMap((r) => packFiles(r).map((f) => ({ ...f, name: many ? `${r.pack.id}/${f.name}` : f.name })));
      S.packZip = { name: `${stem(S.file.name)}-m3diaworkshop.zip`, data: zip(files) };
    }
  } catch (e) { S.error = e.message; }
  S.running = false; render();
}
async function action() {
  const r = byId[S.id], f = form(r);
  if (S.running) return;
  const missing = r.inputs.filter((i) => !f.picks[i.key]?.length);
  if (missing.length) { S.error = `${T('Pick a file for', 'Choisissez un fichier pour')}: ${missing.map((m) => m.label).join(', ')}`; return render(); }
  begin(title(r)); S.result = null; render();
  try {
    await engine(); S.what = title(r);
    const res = await runRecipe(runner, r, { files: Object.fromEntries(Object.entries(f.picks).map(([k, l]) => [k, l.map(wrap)])), values: f.values, command: S.command[r.id], onLog });
    if (S.stop) S.error = T('Cut.', 'Coupé.');
    else if (!res.ok) S.error = `${res.error}. ${T('See the log.', 'Voir le journal.')}`;
    else S.result = { id: r.id, kind: r.outputKind, outputs: res.outputs };
  } catch (e) { S.error = e.message; }
  S.running = false; render();
}
function cut() { S.stop = true; runner.cancel(); S.loaded = false; }

/* views */
const CLI_ONLY = {
  rtmp: ['RTMP streaming needs the command line version: a web page cannot open that connection.', 'La diffusion RTMP demande la version en ligne de commande : une page web ne peut pas ouvrir cette connexion.'],
  to_webm: ['VP9 crashes the browser engine: run this one with the command line version. For WebM here, use the VP8 preset runner.', 'VP9 fait planter le moteur navigateur : lancez celui-ci en ligne de commande. Pour du WebM ici, utilisez le runner preset VP8.'],
};
function downloads() {
  if (!S.result || S.result.id !== S.id) return '';
  if (S.result.kind === 'REPORT') return `<b>${T('Report ready: read the log below.', 'Rapport prêt : lisez le journal ci-dessous.')}</b>`;
  const list = S.result.outputs.length > 1 ? [{ name: `${S.id}_frames.zip`, data: zip(S.result.outputs) }] : S.result.outputs;
  return list.map((o) => {
    const u = url(o.data, o.name), e = o.name.split('.').pop().toLowerCase();
    const view = ['mp4', 'webm'].includes(e) ? `<video src="${u}" controls playsinline></video>` : ['mp3', 'm4a', 'aac', 'wav'].includes(e) ? `<audio src="${u}" controls></audio>` : ['png', 'jpg', 'gif'].includes(e) ? `<img src="${u}" alt="">` : '';
    return `${view}<div><a class="dl" href="${u}" download="${esc(o.name)}">⬇ ${esc(o.name)} · ${(o.data.length / 1048576).toFixed(2)} MB</a></div>`;
  }).join('');
}
function timeline() {
  return `<div class="timeline">${S.rows.map(({ pack, steps }) => {
    const n = pack.steps.length;
    return `<div class="track"><div class="head"><b>${esc(T(pack.en, pack.fr))}</b></div><div class="lane">${steps.map((s, i) => `<div class="clip ${s.state}" style="left:${(i / n) * 100}%;width:calc(${100 / n}% - 2px)" title="${esc(title(byId[s.id]))}${s.why ? ` — ${esc(s.why)}` : ''}">${{ ok: '✓', fail: '✗', skip: '—', run: '▶' }[s.state]} ${esc(title(byId[s.id]))}</div>`).join('')}</div></div>`
      + steps.filter((s) => s.files.length || s.why).map((s) => `<div class="track"><div class="head">${esc(title(byId[s.id]))}</div><div class="lane" style="padding:6px 8px">${s.why ? esc(s.why) : s.files.map((f) => `<a style="color:var(--cy);margin-right:10px" href="${url(f.data, f.name)}" download="${esc(f.name)}">⬇ ${esc(f.name)}</a>`).join('')}</div></div>`).join('');
  }).join('')}</div>`;
}
function list() {
  const q = S.q.trim().toLowerCase(), sec = CATS.find((c) => c[0] === S.cat)[3];
  const hit = RECIPES.filter((r) => (!sec || sec.includes(r.section)) && (!q || `${r.id} ${r.title} ${TITLES[r.id]} ${r.description} ${r.steps.join(' ')}`.toLowerCase().includes(q)));
  let group = '';
  return hit.map((r) => `${r.section !== group ? `<div class="grp">${esc((group = r.section))}</div>` : ''}<button class="item ${r.id === S.id ? 'sel' : ''}" data-id="${r.id}">${esc(title(r))}</button>`).join('') || `<p class="hint">${T('No runner matches.', 'Aucun runner trouvé.')}</p>`;
}
const numeric = (v) => /^-?\d+(\.\d+)?$/.test(v);
const knob = (v, def) => { const d = Math.abs(+def) || 1, lo = +def < 0 ? -d * 2 : 0, u = Math.max(0, Math.min(1, (+v - lo) / (d * 2 - (+def < 0 ? 0 : 0) - (+def < 0 ? -d * 2 : 0)))), a = (-135 + u * 270) * Math.PI / 180; return `<circle cx="22" cy="22" r="16" fill="none" stroke="#1a1a1a" stroke-width="4"/><path d="M10.7 33.3A16 16 0 ${u > .667 ? 1 : 0} 1 ${22 + 16 * Math.sin(a)} ${22 - 16 * Math.cos(a)}" fill="none" stroke="#00d4d4" stroke-width="4"/><path d="M22 22L${22 + 12 * Math.sin(a)} ${22 - 12 * Math.cos(a)}" stroke="#eee" stroke-width="2"/>`; };
function device() {
  const r = byId[S.id], f = form(r), cmd = S.command[r.id] ?? buildCommand(r, f.values);
  const accept = (i) => (i.key === 'subs' ? '.srt,.ass,.vtt' : i.key === 'lut' ? '.cube' : i.mime === '*/*' ? '' : i.mime);
  return `<div class="title"><span class="dot"></span><span>${esc(title(r))}</span><span class="sp"></span><button data-act="reset">${T('Reset', 'Remettre')}</button></div><div class="body">
  <div class="hint">${esc(r.description)}${r.id === 'frames' ? ` ${T('In the browser the frames are saved as PNG.', 'Dans le navigateur, les images sont enregistrées en PNG.')}` : ''}</div>
  <div class="files">${r.inputs.map((i) => { const p = f.picks[i.key]; return `<label class="pick ${p ? 'got' : ''}">${p ? esc(p.map((x) => x.name).join(', ')) : `＋ ${esc(i.label)}`}<input type="file" data-pick="${i.key}" accept="${accept(i)}" ${i.multiple ? 'multiple' : ''}></label>`; }).join('') || `<span class="hint">${T('No file needed.', 'Aucun fichier nécessaire.')}</span>`}</div>
  <div class="knobs">${r.params.map((p) => `<div class="field">${esc(p.label)}${numeric(p.default) ? `<svg class="knob" data-knob="${p.key}" width="44" height="44" viewBox="0 0 44 44">${knob(f.values[p.key], p.default)}</svg>` : ''}<input data-param="${p.key}" value="${esc(f.values[p.key])}"></div>`).join('')}</div>
  <label class="hint" for="cmd">${T('ffmpeg command (editable)', 'Commande ffmpeg (modifiable)')}</label><textarea id="cmd" spellcheck="false">${esc(cmd)}</textarea>
  <div>${CLI_ONLY[r.id] ? `<b>${T(...CLI_ONLY[r.id])}</b>` : `<button class="action" data-act="action" ${S.running ? 'disabled' : ''}>🎬 ${T('ACTION', 'MOTEUR')}</button>`} ${S.running ? `<button data-act="cut">■ ${T('CUT', 'COUPEZ')}</button>` : ''}</div>
  <canvas id="scope"></canvas><pre id="log">${esc(S.log.slice(-4000) || T('waiting for a take…', 'en attente d’une prise…'))}</pre>
  <div class="result">${downloads()}</div></div>`;
}
function render() {
  for (const u of urls.splice(0)) URL.revokeObjectURL(u);
  document.documentElement.lang = lang;
  const y = scrollY, bs = $('.browser')?.scrollTop || 0;
  const packs = S.info ? packsFor(S.info) : [];
  $('#ui').innerHTML = `
  ${S.error ? `<p role="alert" style="color:var(--pk);font-weight:700">${esc(S.error)}</p>` : ''}
  <h2>${T('1 · Auto workshop', '1 · Atelier automatique')}</h2>
  ${packs.length ? `<div class="scenes">${packs.map((p) => `<div class="scene"><h3>${esc(T(p.en, p.fr))}</h3><ol>${p.steps.map((s) => `<li>${esc(title(byId[s.run]))}</li>`).join('')}</ol><button class="action" data-pack="${p.id}" ${S.running ? 'disabled' : ''}>🎬 ${T('ACTION', 'MOTEUR')}</button></div>`).join('')}</div>
    <p>${packs.length > 1 ? `<button class="action" data-act="all" ${S.running ? 'disabled' : ''}>${T('Shoot every pack', 'Tourner tous les packs')}</button> ` : ''}${S.running ? `<button data-act="cut">■ ${T('CUT', 'COUPEZ')}</button>` : ''}</p>`
    : `<p class="hint">${T('Drop a video, a sound or a picture on the set (or click it). The workshop reads it and proposes the packs that fit.', 'Déposez une vidéo, un son ou une image sur le plateau (ou cliquez). L’atelier le lit et propose les packs adaptés.')}</p>`}
  ${S.rows.length ? timeline() : ''}
  ${S.packZip ? `<a class="dl" href="${url(S.packZip.data, S.packZip.name)}" download="${esc(S.packZip.name)}">⬇ ${esc(S.packZip.name)} · ${(S.packZip.data.length / 1048576).toFixed(2)} MB</a>` : ''}
  <h2>${T('2 · The rack: 84 runners', '2 · Le rack : 84 runners')}</h2>
  <div class="studio"><div class="browser"><input id="q" placeholder="${T('Search a runner, codec, format', 'Chercher un runner, codec, format')}" value="${esc(S.q)}"><div class="cats">${CATS.map((c) => `<button data-cat="${c[0]}" class="${S.cat === c[0] ? 'on' : ''}">${T(c[1], c[2])}</button>`).join('')}</div><div id="list">${list()}</div></div><div class="device">${device()}</div></div>`;
  $('#guide').textContent = T('Guide', 'Guide'); $('#lang').textContent = lang === 'fr' ? 'EN' : 'FR';
  $('.browser').scrollTop = bs; scrollTo(0, y); drawScope();
}
function guide() {
  const steps = [[T('Drop your file', 'Déposez votre fichier'), '#8f8fff'], [T('Press ACTION on a pack', 'MOTEUR sur un pack'), '#ff9f2e'], [T('Keep the zip', 'Gardez le zip'), '#2fe36a']];
  $('#dlg').innerHTML = `<svg viewBox="0 0 480 110">${steps.map(([s, c], i) => `<g transform="translate(${i * 165} 0)"><rect width="145" height="90" rx="8" fill="#3a3a3a"/><rect width="145" height="14" fill="${c}"><animate attributeName="opacity" values="1;.35;1" dur="3s" begin="${i}s" repeatCount="indefinite"/></rect><text x="72" y="48" fill="#fff" font-size="28" text-anchor="middle">${i + 1}</text><text x="72" y="74" fill="#ccc" font-size="11" text-anchor="middle">${esc(s)}</text></g>`).join('')}</svg>
  <p>${T('Everything runs in this page. Your files are not sent anywhere. The rack below holds the 84 runners one by one, with knobs and the exact ffmpeg command. Large files (above about 1 GB) need the command line version.', 'Tout se passe dans cette page. Vos fichiers ne sont envoyés nulle part. Le rack contient les 84 runners un par un, avec boutons et commande ffmpeg exacte. Les gros fichiers (au-delà d’environ 1 Go) demandent la version en ligne de commande.')}</p><form method="dialog"><button class="action">OK</button></form>`;
  $('#dlg').showModal();
}

$('#app').innerHTML = `<div class="transport"><b>🎬 M3diaWorkshop</b><span class="hint">MTbot#5 · PreTrained#5</span><span class="sp"></span><span class="lcd" id="tc">00:00:00:00</span><button id="guide"></button><button id="lang"></button></div>
<canvas id="set" role="button" tabindex="0" aria-label="Open a media file"></canvas><input type="file" id="main" hidden accept="video/*,audio/*,image/*"><main id="ui"></main><footer>∇TLO · M3diaWorkshop © VTLO · GPL-3.0 · FFmpeg (ffmpeg.wasm) · code only, no AI</footer><dialog id="dlg"></dialog>`;
filmSet($('#set'), () => ({ running: S.running, progress: S.progress, name: S.file ? S.file.name : T('DROP YOUR FOOTAGE', 'DÉPOSEZ VOS RUSHES'), facts: S.info ? [S.info.kind, S.info.duration ? `${S.info.duration.toFixed(1)} s` : '', S.info.width ? `${S.info.width}×${S.info.height}` : '', S.info.vcodec, S.info.acodec].filter(Boolean).join(' · ') : T('video · sound · picture', 'vidéo · son · image'), line: S.running ? `${S.what}${S.progress >= 0 ? ` · ${Math.round(S.progress * 100)}%` : ''}` : T('SCENE 5 · TAKE 1', 'SCÈNE 5 · PRISE 1') }));
let t0 = 0, shown = 0;
setInterval(() => { if (!S.running) { t0 = 0; return; } t0 ||= performance.now(); shown = performance.now() - t0; const s = Math.floor(shown / 1000); $('#tc').textContent = [s / 3600, (s / 60) % 60, s % 60, (shown / 40) % 25].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'); }, 80);

$('#set').onclick = () => $('#main').click();
$('#set').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#main').click(); } };
$('#main').onchange = (e) => setFile(e.target.files[0]);
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); setFile(e.dataTransfer.files[0]); });
$('#guide').onclick = guide;
$('#lang').onclick = () => { lang = lang === 'fr' ? 'en' : 'fr'; save('m3w.lang', lang); render(); };
$('#ui').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.pack) shoot([d.pack]); else if (d.act === 'all') shoot(packsFor(S.info).map((p) => p.id));
  else if (d.act === 'action') action(); else if (d.act === 'cut') cut();
  else if (d.act === 'reset') { delete S.values[S.id]; delete S.command[S.id]; render(); }
  else if (d.cat) { S.cat = d.cat; render(); }
  else if (d.id) { S.id = d.id; S.error = ''; S.log = ''; S.samples = []; render(); }
});
$('#ui').addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'q') { S.q = t.value; $('#list').innerHTML = list(); }
  else if (t.id === 'cmd') S.command[S.id] = t.value;
  else if (t.dataset.param) setParam(t.dataset.param, t.value);
});
$('#ui').addEventListener('change', (e) => { const k = e.target.dataset.pick; if (k) { form(byId[S.id]).picks[k] = [...e.target.files]; S.error = ''; render(); } });
function setParam(key, value) {
  const r = byId[S.id], f = form(r);
  f.values[key] = value; delete S.command[r.id];
  $('#cmd').value = buildCommand(r, f.values);
  const k = document.querySelector(`[data-knob="${key}"]`); if (k) k.innerHTML = knob(value, r.params.find((p) => p.key === key).default);
}
$('#ui').addEventListener('pointerdown', (e) => {
  const k = e.target.closest('[data-knob]'); if (!k) return;
  const key = k.dataset.knob, def = byId[S.id].params.find((p) => p.key === key).default, from = +form(byId[S.id]).values[key] || 0, y = e.clientY;
  const decimals = (def.split('.')[1] || '').length, step = Math.max(Math.abs(+def) / 80, 10 ** -decimals);
  const move = (m) => { const v = (from + Math.round((y - m.clientY) / 2) * step).toFixed(decimals); setParam(key, v); document.querySelector(`[data-param="${key}"]`).value = v; };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
});
render();
