/* Voic3r — interface. © VTLO · MIT. */
(function () {
'use strict';
const $ = s => document.querySelector(s), el = (tag, attrs) => Object.assign(document.createElement(tag), attrs || {});
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

/* [en, fr] */
const T = {
  guide:['How it works','Mode d’emploi'], sub:['code only, no AI, offline','du code, sans IA, hors ligne'], s1:['Permission','Autorisation'],
  consent:['This is my own voice, or its owner has given me permission. I will not use it to impersonate or deceive anyone.','Il s’agit de ma voix, ou la personne concernée m’a donné son accord. Je ne m’en servirai pas pour me faire passer pour quelqu’un ni tromper.'],
  s2:['Reference voice','Voix de référence'], vlang:['Language of the voice','Langue de la voix'], rec:['● Record this sentence','● Enregistrer cette phrase'], stop:['■ Stop','■ Arrêter'], skip:['Another sentence','Autre phrase'],
  wavs:['Import audio + list','Importer audio + liste'], own:['Read my own text','Lire mon propre texte'], clone:['⚒ Clone this voice','⚒ Cloner cette voix'], open:['Open a .voic3r voice','Ouvrir une voix .voic3r'], clear:['Delete recordings','Effacer les enregistrements'],
  working:['Voic3r is working…','Voic3r travaille…'], s3:['Speak','Faire parler'], speed:['Speed','Débit'], pitch:['Pitch (semitones)','Hauteur (demi-tons)'], expr:['Expression','Expression'], mode:['Method','Méthode'],
  auto:['Automatic','Automatique'], record:['My recordings (natural timbre)','Mes enregistrements (timbre réel)'], synth:['Shaped synthesiser (clearer, robotic)','Synthèse teintée (plus nette, robotique)'],
  say:['▶ Speak','▶ Parler'], dlwav:['⬇ WAV','⬇ WAV'], save:['Save the voice (.voic3r)','Enregistrer la voix (.voic3r)'],
  privacy:['Nothing leaves this device. Recordings stay in this browser until you delete them. A .voic3r file contains your recordings: share it like you would share your voice.','Rien ne quitte cet appareil. Les enregistrements restent dans ce navigateur jusqu’à effacement. Un fichier .voic3r contient vos enregistrements : ne le partagez pas plus que votre voix.'],
  introTitle:['Record · Clone · Speak','Enregistrer · Cloner · Parler'], go:['Start','Commencer'], foot:['MIT licence · no tracking','licence MIT · aucun pistage'],
  needConsent:['Tick the permission box first.','Cochez d’abord la case d’autorisation.'], needTake:['Record or import at least one sentence.','Enregistrez ou importez au moins une phrase.'], noMic:['Microphone unavailable: ','Micro indisponible : '],
  noList:['Add a .txt list with one line per file: name.wav|the exact words','Ajoutez une liste .txt, une ligne par fichier : nom.wav|les mots exacts'], paste:['Paste the text you want to read (a page from a book, an article…):','Collez le texte à lire (une page de livre, un article…) :'], sure:['Delete all recordings?','Effacer tous les enregistrements ?'],
  sample:['Hello, this sentence was never recorded.','Bonjour, cette phrase n’a jamais été enregistrée.'],
  short:['Under 4 minutes of audio: Voic3r uses its synthesiser, coloured with your pitch and timbre. It is clear but it does not sound like you. Record more to switch to your own sounds.','Moins de 4 minutes d’audio : Voic3r utilise sa synthèse, teintée par votre hauteur et votre timbre. C’est net, mais cela ne vous ressemble pas vraiment. Enregistrez davantage pour passer à vos propres sons.'],
  long:['Your own sounds are used. Around 15 minutes of clean audio gives a clearly better result than 4.','Ce sont vos propres sons qui sont utilisés. Environ 15 minutes d’audio propre donnent un résultat nettement meilleur que 4.']
};
const CARDS = [
  [['1 · Record','1 · Enregistrer'], ['Read sentences aloud in a quiet room. 15 minutes is a good target.','Lisez des phrases dans une pièce calme. Visez 15 minutes.']],
  [['2 · Clone','2 · Cloner'], ['Voic3r locates every sound in your recordings, using the transcript.','Voic3r repère chaque son dans vos enregistrements grâce à la transcription.']],
  [['3 · Speak','3 · Parler'], ['Type any text: your sounds are cut and joined, pitch and rhythm are reshaped.','Tapez un texte : vos sons sont découpés et assemblés, hauteur et rythme sont refaits.']],
  [['No AI','Sans IA'], ['No neural model: a short sample will not give a lifelike copy.','Aucun réseau de neurones : un court extrait ne donne pas une copie fidèle.']]
];
let lang = store.get('voic3r.lang') || ((navigator.language || '').startsWith('fr') ? 'fr' : 'en');
let takes = [], at = 0, custom = null, info = null, url = '', db = null, rec = null;
const L = () => lang === 'fr' ? 1 : 0, t = k => T[k][L()];

/* ---------------------------------------------------------------- storage */
const open = () => new Promise(res => { try { const r = indexedDB.open('voic3r', 1); r.onupgradeneeded = () => r.result.createObjectStore('takes', { autoIncrement:true }); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } });
const tx = (mode, fn) => db ? new Promise(res => { const q = fn(db.transaction('takes', mode).objectStore('takes')); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }) : Promise.resolve(null);
async function add(take) { take.key = await tx('readwrite', s => s.add(take)); takes.push(take); renderTakes(); }

/* ----------------------------------------------------------------- engine */
const source = window.Voic3rWorker;
const worker = new Worker(URL.createObjectURL(new Blob([source], { type:'text/javascript' })));
if (window.Voic3rDict) worker.postMessage({ cmd:'dict', data:window.Voic3rDict });
let seq = 0; const waiting = new Map();
worker.onmessage = ({ data:m }) => {
  const w = waiting.get(m.id); if (!w) return;
  if (m.stage) { const log = $('#log'); log.textContent += `[${m.stage.padEnd(6)}] ${m.message}\n`; log.scrollTop = log.scrollHeight; return; }
  waiting.delete(m.id); m.error ? w.rej(new Error(m.error)) : w.res(m.out);
};
const ask = msg => new Promise((res, rej) => { const id = ++seq; waiting.set(id, { res, rej }); worker.postMessage(Object.assign({ id }, msg)); });
async function busy(fn) {
  $('#err').textContent = ''; $('#work').hidden = false; const b = [$('#clone'), $('#say'), $('#save')]; b.forEach(x => x.disabled = true);
  try { await fn(); } catch (e) { $('#err').textContent = e.message; }
  $('#work').hidden = true; b.forEach(x => x.disabled = false);
}

/* -------------------------------------------------------------- recording */
const lines = () => custom || window.Voic3rPrompts[$('#vlang').value].split('\n');
function showPrompt() {
  const done = new Set(takes.map(k => k.text)), all = lines();
  let n = 0; while (n < all.length && done.has(all[at % all.length])) { at++; n++; }
  $('#prompt').textContent = all[at % all.length];
}
async function toggle() {
  if (rec) return rec.stop();
  if (!$('#consent').checked) { $('#err').textContent = t('needConsent'); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:false, noiseSuppression:false, autoGainControl:false, channelCount:1 } }); }
  catch (e) { $('#err').textContent = t('noMic') + e.message; return; }
  $('#err').textContent = '';
  const chunks = [], mr = new MediaRecorder(stream), ctx = new AudioContext(), an = ctx.createAnalyser(), data = new Float32Array(2048), cv = $('#scope'), g = cv.getContext('2d'), text = $('#prompt').textContent;
  an.fftSize = 2048; ctx.createMediaStreamSource(stream).connect(an);
  let raf; const draw = () => { an.getFloatTimeDomainData(data); g.clearRect(0, 0, 900, 64); g.strokeStyle = '#3dff8f'; g.beginPath(); for (let i = 0; i < 900; i++) { const y = 32 - data[i * 2] * 60; i ? g.lineTo(i, y) : g.moveTo(i, y); } g.stroke(); raf = requestAnimationFrame(draw); }; draw();
  mr.ondataavailable = e => chunks.push(e.data);
  mr.onstop = async () => {
    cancelAnimationFrame(raf); ctx.close(); stream.getTracks().forEach(k => k.stop()); rec = null; label();
    try { const a = await decode(new Blob(chunks)); if (a.samples.length / a.sr < .8) return; await add(Object.assign(a, { text, lang:$('#vlang').value })); at++; showPrompt(); }
    catch (e) { $('#err').textContent = e.message; }
  };
  rec = mr; mr.start(); label();
}
function label() { $('#rec').textContent = t(rec ? 'stop' : 'rec'); $('#rec').classList.toggle('on', !!rec); }
async function decode(blob) {
  const ctx = new AudioContext();
  try { const buf = await ctx.decodeAudioData(await blob.arrayBuffer()); const x = new Float32Array(buf.length); for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).forEach((v, i) => { x[i] += v / buf.numberOfChannels; }); return { samples:x, sr:buf.sampleRate }; }
  finally { ctx.close(); }
}
async function importFiles(files) {
  if (!$('#consent').checked) { $('#err').textContent = t('needConsent'); return; }
  const list = new Map();
  for (const f of files.filter(f => /\.txt$/i.test(f.name))) (await f.text()).split(/\r?\n/).forEach(l => { const i = l.indexOf('|'); if (i > 0) list.set(l.slice(0, i).trim(), l.slice(i + 1).trim()); });
  const audio = files.filter(f => !/\.txt$/i.test(f.name));
  $('#err').textContent = '';
  for (const f of audio) {
    const text = list.get(f.name) || (audio.length === 1 ? prompt(f.name + ' — ' + t('noList')) : null);
    if (!text) { $('#err').textContent = t('noList'); continue; }
    try { await add(Object.assign(await decode(f), { text, lang:$('#vlang').value })); } catch (e) { $('#err').textContent = `${f.name}: ${e.message}`; }
  }
}
function renderTakes() {
  const mine = takes.filter(k => k.lang === $('#vlang').value), sec = mine.reduce((n, k) => n + k.samples.length / k.sr, 0);
  $('#secs').style.width = Math.min(100, sec / 9) + '%';
  $('#count').textContent = `${mine.length} ${L() ? 'phrase' : 'sentence'}${mine.length > 1 ? 's' : ''} · ${Math.floor(sec / 60)} min ${Math.round(sec % 60)} s / 15 min (${L() ? 'repère : 4 min' : 'mark: 4 min'})`;
  $('#takes').replaceChildren(...mine.slice().reverse().map(k => {
    const li = el('li'), play = el('button', { type:'button', className:'ghost', textContent:'▶' }), del = el('button', { type:'button', className:'ghost', textContent:'✕' });
    play.onclick = () => { const c = new AudioContext(), b = c.createBuffer(1, k.samples.length, k.sr); b.copyToChannel(k.samples, 0); const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.onended = () => c.close(); s.start(); };
    del.onclick = async () => { await tx('readwrite', s => s.delete(k.key)); takes = takes.filter(x => x !== k); renderTakes(); showPrompt(); };
    li.append(play, el('span', { textContent:k.text, title:k.text }), del); return li;
  }));
}

/* ------------------------------------------------------------ clone, speak */
function renderVoice() {
  if (!info) return;
  $('#speakbox').hidden = false;
  const stat = (v, k) => { const d = el('div'); d.append(el('b', { textContent:v }), el('small', { textContent:k })); return d; };
  $('#stats').replaceChildren(stat(`${info.f0.toFixed(0)} Hz`, L() ? 'hauteur médiane' : 'median pitch'), stat(`×${(1 / info.rate).toFixed(2)}`, L() ? 'débit' : 'speaking rate'),
    stat(`${Math.floor(info.seconds / 60)}:${String(Math.round(info.seconds % 60)).padStart(2, '0')}`, L() ? 'audio analysé' : 'audio analysed'), stat(info.missing.length, L() ? 'sons manquants' : 'sounds missing'));
  $('#advice').textContent = t(info.seconds < info.min ? 'short' : 'long');
  if (!$('#text').value || $('#text').value === T.sample[1 - L()]) $('#text').value = t('sample');
}
async function doClone() {
  if (!$('#consent').checked) { $('#err').textContent = t('needConsent'); return; }
  const mine = takes.filter(k => k.lang === $('#vlang').value);
  if (!mine.length) { $('#err').textContent = t('needTake'); return; }
  $('#log').textContent = '';
  await busy(async () => { info = await ask({ cmd:'clone', clips:mine.map(k => ({ samples:k.samples, sr:k.sr, text:k.text, lang:k.lang })) }); renderVoice(); $('#speakbox').scrollIntoView({ behavior:'smooth' }); });
}
async function doSay() {
  if (!$('#consent').checked) { $('#err').textContent = t('needConsent'); return; }
  await busy(async () => {
    const r = await ask({ cmd:'speak', text:$('#text').value, opts:{ speed:+$('#speed').value, pitch:+$('#pitch').value, expression:+$('#expr').value, mode:$('#mode').value } });
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(new Blob([r.wav], { type:'audio/wav' }));
    $('#audio').src = url; $('#audio').hidden = false; $('#audio').play().catch(() => {}); $('#dl').href = url; $('#dl').hidden = false;
    const c = r.coverage, pc = v => Math.round(v * 100);
    $('#mixbox').hidden = false; $('#m1').style.width = pc(c.exact) + '%'; $('#m2').style.width = pc(c.borrowed) + '%'; $('#m3').style.width = pc(c.synthetic) + '%';
    $('#mixtext').textContent = L() ? `Vos sons, même contexte ${pc(c.exact)} % · vos sons, autre contexte ${pc(c.borrowed)} % · synthèse ${pc(c.synthetic)} %` : `Your sounds, same context ${pc(c.exact)}% · your sounds, other context ${pc(c.borrowed)}% · synthesiser ${pc(c.synthetic)}%`;
  });
}

function translate() {
  document.documentElement.lang = lang; $('#lang').setAttribute('aria-checked', lang === 'fr');
  document.querySelectorAll('[data-t]').forEach(n => { n.textContent = t(n.dataset.t); });
  const mode = $('#mode').value || 'auto';
  $('#mode').replaceChildren(...['auto', 'record', 'synth'].map(v => el('option', { value:v, textContent:t(v) }))); $('#mode').value = mode;
  $('#cards').replaceChildren(...CARDS.map((c, i) => { const d = el('div'); d.style.animationDelay = i * .12 + 's'; d.append(el('h3', { textContent:c[0][L()] }), el('p', { textContent:c[1][L()] })); return d; }));
  label(); renderTakes(); renderVoice();
}

$('#lang').onclick = () => { lang = lang === 'fr' ? 'en' : 'fr'; store.set('voic3r.lang', lang); translate(); };
$('#help').onclick = () => $('#intro').showModal();
$('#go').onclick = () => { $('#intro').close(); store.set('voic3r.seen', '1'); };
$('#vlang').onchange = () => { custom = null; at = 0; store.set('voic3r.vlang', $('#vlang').value); renderTakes(); showPrompt(); };
$('#rec').onclick = toggle;
$('#skip').onclick = () => { at++; showPrompt(); };
$('#own').onclick = () => { const s = prompt(t('paste')); const parts = s && s.match(/[^.!?…]+[.!?…]*/g); if (parts) { custom = parts.map(x => x.trim()).filter(x => x.length > 3); at = 0; showPrompt(); } };
$('#wavs').onchange = async e => { await importFiles([...e.target.files]); e.target.value = ''; };
$('#clear').onclick = async () => { if (!confirm(t('sure'))) return; await tx('readwrite', s => s.clear()); takes = []; renderTakes(); showPrompt(); };
$('#clone').onclick = doClone;
$('#say').onclick = doSay;
$('#open').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!$('#consent').checked) { $('#err').textContent = t('needConsent'); return; }
  $('#log').textContent = '';
  await busy(async () => { info = await ask({ cmd:'load', json:await f.text() }); renderVoice(); });
};
$('#save').onclick = () => busy(async () => { const { json } = await ask({ cmd:'save' }); const u = URL.createObjectURL(new Blob([json], { type:'application/json' })); el('a', { href:u, download:'my-voice.voic3r' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); });

(async () => {
  $('#vlang').value = store.get('voic3r.vlang') || lang; store.set('voic3r.vlang', $('#vlang').value);
  db = await open();
  if (db) { const keys = await tx('readonly', s => s.getAllKeys()) || [], all = await tx('readonly', s => s.getAll()) || []; takes = all.map((k, i) => Object.assign(k, { key:keys[i] })); }
  translate(); showPrompt();
  if (!store.get('voic3r.seen') && $('#intro').showModal) $('#intro').showModal();
})();
})();
