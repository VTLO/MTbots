/* Voic3r — interface. © VTLO · MIT. */
(function () {
'use strict';
const $ = s => document.querySelector(s), el = (tag, attrs) => Object.assign(document.createElement(tag), attrs || {});
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

/* [en, fr] */
const T = {
  guide:['How it works','Mode d’emploi'], sub:['natural voices, on your device','voix naturelles, sur votre appareil'], s1:['Permission','Autorisation'],
  consent:['This is my own voice, or its owner has given me permission. I will not use it to impersonate or deceive anyone.','Il s’agit de ma voix, ou la personne concernée m’a donné son accord. Je ne m’en servirai pas pour me faire passer pour quelqu’un ni tromper.'],
  s2:['Reference recordings','Enregistrements de référence'], vlang:['Language of the voice','Langue de la voix'], rec:['Record this sentence','Enregistrer cette phrase'], stop:['Stop','Arrêter'], skip:['Another sentence','Autre phrase'],
  wavs:['Import audio + list','Importer audio + liste'], own:['Read my own text','Lire mon propre texte'], clone:['Clone this voice','Cloner cette voix'], open:['Open a .voic3r voice','Ouvrir une voix .voic3r'], clear:['Delete recordings','Effacer les enregistrements'],
  working:['Voic3r is working…','Voic3r travaille…'], s3:['Speak','Faire parler'], speed:['Speed','Débit'], pitch:['Pitch (semitones)','Hauteur (demi-tons)'], expr:['Expression','Expression'], mode:['Method','Méthode'],
  auto:['Automatic','Automatique'], record:['My sounds','Mes sons'], synth:['Synthesiser','Synthèse'],
  say:['Speak','Parler'], dlwav:['WAV','WAV'], save:['Save the voice (.voic3r)','Enregistrer la voix (.voic3r)'],
  privacy:['Your text and recordings never leave this device. The internet is only used once, to download the voice and dictation models. A .voic3r file contains your recordings: treat it as your voice.','Votre texte et vos enregistrements ne quittent jamais cet appareil. Internet ne sert qu’une fois, à télécharger les modèles de voix et de dictée. Un fichier .voic3r contient vos enregistrements : traitez-le comme votre voix.'],
  introTitle:['Write or dictate · Pick a voice · Listen','Écrivez ou dictez · Choisissez une voix · Écoutez'], go:['Start','Commencer'], foot:['MIT licence · no tracking','licence MIT · aucun pistage'],
  needConsent:['Tick the permission box first.','Cochez d’abord la case d’autorisation.'], needTake:['Record or import at least one sentence.','Enregistrez ou importez au moins une phrase.'], noMic:['Microphone unavailable: ','Micro indisponible : '],
  noList:['Add a .txt list with one line per file: name.wav|the exact words','Ajoutez une liste .txt, une ligne par fichier : nom.wav|les mots exacts'], paste:['Paste the text you want to read (a page from a book, an article…):','Collez le texte à lire (une page de livre, un article…) :'], sure:['Delete all recordings?','Effacer tous les enregistrements ?'],
  sample:['Hello, this sentence was never recorded.','Bonjour, cette phrase n’a jamais été enregistrée.'],
  short:['Under 4 minutes of audio: Voic3r uses its synthesiser, coloured with your pitch and timbre. It is clear but it does not sound like you. Record more to switch to your own sounds.','Moins de 4 minutes d’audio : Voic3r utilise sa synthèse, teintée par votre hauteur et votre timbre. C’est net, mais cela ne vous ressemble pas vraiment. Enregistrez davantage pour passer à vos propres sons.'],
  long:['Your own sounds are used. Around 15 minutes of clean audio gives a clearly better result than 4.','Ce sont vos propres sons qui sont utilisés. Environ 15 minutes d’audio propre donnent un résultat nettement meilleur que 4.'],
  tx:['Your text','Votre texte'], tlang:['Language','Langue'], ph:['Write here, or press Dictate and speak…','Écrivez ici, ou appuyez sur Dicter et parlez…'], wipe:['Clear','Effacer'], dictate:['Dictate','Dicter'], txt:['Open a text file','Ouvrir un texte'],
  dnote:['Dictation runs on this device (French, English, Spanish, German, Italian, Portuguese, Dutch). Read the text over before you use it.','La dictée fonctionne sur cet appareil (français, anglais, espagnol, allemand, italien, portugais, néerlandais). Relisez le texte avant de vous en servir.'],
  vo:['Voice','Voix'], female:['Woman','Femme'], male:['Man','Homme'], my:['My voice','Ma voix'], quality:['Quality','Qualité'], qfast:['Fast','Rapide'], qgood:['Natural','Naturel'], qbest:['Best','Maximum'],
  installText:['The natural voices are installed once: a 401 MB download, ideally on Wi-Fi. After that they work offline.','Les voix naturelles s’installent une seule fois : 401 Mo à télécharger, de préférence en Wi-Fi. Ensuite elles fonctionnent hors ligne.'], get:['Install the voices','Installer les voix'],
  licence:['Installing means accepting the voice model’s use rules: no impersonation without consent, say that the audio is machine-generated, nothing unlawful or harmful.','Installer, c’est accepter les règles d’usage du modèle : pas d’usurpation sans accord, signaler que l’audio est généré par une machine, rien d’illicite ni de nuisible.'],
  getDictation:['Dictation needs a one-time 78 MB download. Download it now?','La dictée demande un téléchargement unique de 78 Mo. Le lancer maintenant ?'], drop:['Remove the downloaded models','Supprimer les modèles téléchargés'], dropSure:['Remove the downloaded voices and dictation from this device?','Supprimer de cet appareil les voix et la dictée téléchargées ?'],
  downloading:['Downloading','Téléchargement'], loading:['Loading the models…','Chargement des modèles…'], speaking:['Creating the audio','Création de l’audio'], listening:['Writing down what you said…','Transcription en cours…'], recording:['Recording, press Stop when done','Enregistrement, appuyez sur Arrêter à la fin'],
  made:['Machine-generated audio: say so when you publish it.','Audio généré par une machine : dites-le quand vous le publiez.'], needText:['Write or dictate some text first.','Écrivez ou dictez d’abord un texte.'], nothing:['Nothing was heard. Check the microphone and try again.','Rien n’a été entendu. Vérifiez le micro et réessayez.'], needInstall:['Install the voices first.','Installez d’abord les voix.'],
  mine:['Optional: use a voice of your own','En option : utiliser votre propre voix'], mineNote:['The cloning here is code, not a neural model: it reuses pieces of your recordings. It sounds like you only with about 15 minutes of audio, and less natural than the voices above. French and English only.','Ce clonage est du code, pas un modèle neuronal : il réutilise des morceaux de vos enregistrements. Il faut environ 15 minutes d’audio pour vous ressembler, et le résultat reste moins naturel que les voix ci-dessus. Français et anglais seulement.']
};
const CARDS = [
  ['text', ['Write your text, or dictate it into the microphone.','Écrivez votre texte, ou dictez-le au micro.']],
  ['down', ['Install the natural voices once (401 MB). Then no network is needed.','Installez les voix naturelles une fois (401 Mo). Ensuite, plus besoin de réseau.']],
  ['coil', ['Pick one of ten voices, the speed and the quality.','Choisissez parmi dix voix, le débit et la qualité.']],
  ['play', ['Speak, listen, download the WAV. Say that the audio is machine-generated.','Parler, écouter, télécharger le WAV. Signalez que l’audio est généré par une machine.']],
  ['mic', ['Optional: clone your own voice, or one you have permission to use.','En option : clonez votre voix, ou une voix que vous avez le droit d’utiliser.']]
];
let lang = store.get('voic3r.lang') || ((navigator.language || '').startsWith('fr') ? 'fr' : 'en');
let takes = [], at = 0, custom = null, info = null, url = '', db = null, rec = null;
const L = () => lang === 'fr' ? 1 : 0, t = k => T[k][L()];
const icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + n); s.append(u); return s; };
const tip = (node, text) => { node.title = text; node.setAttribute('aria-label', text); };
/* Visible caption next to an icon. */
function caption(node, text) {
  tip(node, text);
  if (node.matches('input,.seg,#go')) return;
  let s = node.querySelector(':scope > .lb');
  if (!s) { s = document.createElement('span'); s.className = 'lb'; node.matches('h2') ? node.insertBefore(s, node.querySelector('i')) : node.append(s); }
  s.textContent = text;
}
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/* Small waveform of a recording, as bars. */
const peaks = new WeakMap();
function wave(cv, x) {
  cv.width = 420; cv.height = 28; const g = cv.getContext('2d'), n = 70, step = Math.floor(x.length / n) || 1;
  if (!peaks.has(x)) peaks.set(x, Array.from({ length:n }, (_, i) => { let m = 0; for (let k = i * step; k < Math.min(x.length, (i + 1) * step); k += 8) m = Math.max(m, Math.abs(x[k])); return m; }));
  const v = peaks.get(x), top = Math.max(...v, .01);
  g.fillStyle = '#3f8ba3'; v.forEach((a, i) => { const h = Math.max(2, a / top * 26); g.fillRect(i * 6, 14 - h / 2, 3, h); });
}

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
  if (m.stage) { document.querySelectorAll('#pipe li').forEach(li => li.classList.toggle('on', li.dataset.s === m.stage)); return; }
  waiting.delete(m.id); m.error ? w.rej(new Error(m.error)) : w.res(m.out);
};
const ask = msg => new Promise((res, rej) => { const id = ++seq; waiting.set(id, { res, rej }); worker.postMessage(Object.assign({ id }, msg)); });
async function busy(fn) {
  $('#err').textContent = ''; $('#cerr').textContent = ''; $('#work').hidden = false; document.querySelectorAll('#pipe li').forEach(li => li.classList.remove('on')); const b = [$('#clone'), $('#say'), $('#save')].filter(x => !x.disabled); b.forEach(x => x.disabled = true);
  try { await fn(); } catch (e) { $('#cerr').textContent = e.message; }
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
  if (!$('#consent').checked) { $('#cerr').textContent = t('needConsent'); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:false, noiseSuppression:false, autoGainControl:false, channelCount:1 } }); }
  catch (e) { $('#cerr').textContent = t('noMic') + e.message; return; }
  $('#cerr').textContent = '';
  const chunks = [], mr = new MediaRecorder(stream), ctx = new AudioContext(), an = ctx.createAnalyser(), data = new Float32Array(2048), cv = $('#scope'), g = cv.getContext('2d'), text = $('#prompt').textContent;
  an.fftSize = 2048; ctx.createMediaStreamSource(stream).connect(an);
  let raf; const draw = () => { an.getFloatTimeDomainData(data); g.clearRect(0, 0, 900, 72); g.fillStyle = '#bfeaf7'; let loud = 0; for (let i = 0; i < 100; i++) { let m = 0; for (let k = i * 20; k < i * 20 + 20; k++) m = Math.max(m, Math.abs(data[k])); loud = Math.max(loud, m); const h = Math.max(3, Math.min(70, m * 140)); g.fillRect(i * 9, 36 - h / 2, 4, h); } energy = Math.max(energy, loud * 3); raf = requestAnimationFrame(draw); }; draw();
  mr.ondataavailable = e => chunks.push(e.data);
  mr.onstop = async () => {
    cancelAnimationFrame(raf); g.clearRect(0, 0, 900, 72); ctx.close(); stream.getTracks().forEach(k => k.stop()); rec = null; label();
    try { const a = await decode(new Blob(chunks)); if (a.samples.length / a.sr < .8) return; await add(Object.assign(a, { text, lang:$('#vlang').value })); at++; showPrompt(); }
    catch (e) { $('#cerr').textContent = e.message; }
  };
  rec = mr; mr.start(); label();
}
function label() { $('#rec use').setAttribute('href', rec ? '#i-stop' : '#i-mic'); caption($('#rec'), t(rec ? 'stop' : 'rec')); $('#rec').classList.toggle('on', !!rec); }
async function decode(blob) {
  const ctx = new AudioContext();
  try { const buf = await ctx.decodeAudioData(await blob.arrayBuffer()); const x = new Float32Array(buf.length); for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).forEach((v, i) => { x[i] += v / buf.numberOfChannels; }); return { samples:x, sr:buf.sampleRate }; }
  finally { ctx.close(); }
}
async function importFiles(files) {
  if (!$('#consent').checked) { $('#cerr').textContent = t('needConsent'); return; }
  const list = new Map();
  for (const f of files.filter(f => /\.txt$/i.test(f.name))) (await f.text()).split(/\r?\n/).forEach(l => { const i = l.indexOf('|'); if (i > 0) list.set(l.slice(0, i).trim(), l.slice(i + 1).trim()); });
  const audio = files.filter(f => !/\.txt$/i.test(f.name));
  $('#cerr').textContent = '';
  for (const f of audio) {
    const text = list.get(f.name) || (audio.length === 1 ? prompt(f.name + ' — ' + t('noList')) : null);
    if (!text) { $('#cerr').textContent = t('noList'); continue; }
    try { await add(Object.assign(await decode(f), { text, lang:$('#vlang').value })); } catch (e) { $('#cerr').textContent = `${f.name}: ${e.message}`; }
  }
}
function renderTakes() {
  const mine = takes.filter(k => k.lang === $('#vlang').value), sec = mine.reduce((n, k) => n + k.samples.length / k.sr, 0);
  $('#secs').style.width = Math.min(100, sec / 9) + '%';
  $('#count').textContent = `${clock(sec)} / 15:00`;
  $('#takes').replaceChildren(...mine.slice().reverse().map(k => {
    const li = el('li', { title:k.text }), play = el('button', { type:'button', className:'ib' }), del = el('button', { type:'button', className:'ib' }), cv = el('canvas');
    play.append(icon('play')); del.append(icon('x')); tip(play, k.text); tip(del, t('clear')); wave(cv, k.samples);
    play.onclick = () => { const c = new AudioContext(), b = c.createBuffer(1, k.samples.length, k.sr); b.copyToChannel(k.samples, 0); const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.onended = () => c.close(); energy = 1; s.start(); };
    del.onclick = async () => { await tx('readwrite', s => s.delete(k.key)); takes = takes.filter(x => x !== k); renderTakes(); showPrompt(); };
    li.append(play, el('span', { textContent:k.text }), cv, del); return li;
  }));
}

/* ------------------------------------------------------------ clone, speak */
function renderVoice() {
  if (!info) return;
  $('#speakbox').hidden = false; renderVoices();
  const stat = (n, v, k) => { const d = el('div'); d.append(icon(n), el('b', { textContent:v }), el('small', { textContent:k })); return d; };
  $('#stats').replaceChildren(stat('pitch', `${info.f0.toFixed(0)} Hz`, L() ? 'Hauteur médiane' : 'Median pitch'), stat('speed', `×${(1 / info.rate).toFixed(2)}`, L() ? 'Débit' : 'Speaking rate'),
    stat('bars', clock(info.seconds), L() ? 'Audio analysé' : 'Audio analysed'), stat('eq', String(info.missing.length), L() ? 'Sons manquants' : 'Sounds missing'));
  $('#advice').textContent = t(info.seconds < info.min ? 'short' : 'long');
}
async function doClone() {
  if (!$('#consent').checked) { $('#cerr').textContent = t('needConsent'); return; }
  const mine = takes.filter(k => k.lang === $('#vlang').value);
  if (!mine.length) { $('#cerr').textContent = t('needTake'); return; }
  await busy(async () => { info = await ask({ cmd:'clone', clips:mine.map(k => ({ samples:k.samples, sr:k.sr, text:k.text, lang:k.lang })) }); renderVoice(); pick('mine'); $('#speakbox').scrollIntoView({ behavior:'smooth' }); });
}
/* ---------------- natural voices and dictation (neural models, on this device) */
const LN = { en:'English', fr:'Français', es:'Español', de:'Deutsch', it:'Italiano', pt:'Português', nl:'Nederlands', pl:'Polski', ro:'Română', ru:'Русский', uk:'Українська', ar:'العربية', tr:'Türkçe', sv:'Svenska', da:'Dansk', fi:'Suomi', el:'Ελληνικά', cs:'Čeština', sk:'Slovenčina', sl:'Slovenščina', hr:'Hrvatski', bg:'Български', hu:'Magyar', lt:'Lietuvių', lv:'Latviešu', et:'Eesti', hi:'हिन्दी', id:'Bahasa Indonesia', vi:'Tiếng Việt', ko:'한국어', ja:'日本語' };
const DICTATE = ['fr', 'en', 'es', 'de', 'it', 'pt', 'nl'];
let packs = null, chosen = store.get('voic3r.voice') || 'F1', nworker = null, nseq = 0, dict = null, working = false;
const njobs = new Map();
function neural() {
  if (nworker) return nworker;
  nworker = new Worker(URL.createObjectURL(new Blob([window.Voic3rNeural], { type:'text/javascript' })));
  nworker.postMessage({ cmd:'runtime', wasm:window.Voic3rWasm });
  nworker.onmessage = ({ data:m }) => {
    const w = njobs.get(m.id); if (!w) return;
    if (!m.done && !m.error) { if (w.on) w.on(m); return; }
    njobs.delete(m.id); m.error ? w.rej(new Error(m.error)) : w.res(m.out);
  };
  nworker.onerror = e => { njobs.forEach(w => w.rej(new Error(e.message || 'the speech engine stopped'))); njobs.clear(); nworker.terminate(); nworker = null; };
  return nworker;
}
const call = (msg, on, transfer) => new Promise((res, rej) => { const id = ++nseq; njobs.set(id, { res, rej, on }); neural().postMessage(Object.assign({ id }, msg), transfer || []); });

function progress(text, value) {
  $('#prog').hidden = text == null; if (text == null) return;
  $('#ptext').textContent = text + (value > 0 ? ` ${Math.round(value * 100)} %` : '');
  value == null ? $('#bar').removeAttribute('value') : $('#bar').value = value;
}
const stageText = m => progress(m.progress != null && m.stage !== 'speak' ? t('downloading') : t(m.stage === 'speak' ? 'speaking' : m.stage === 'listen' ? 'listening' : 'loading'), m.progress == null ? null : m.progress);
/* One long task at a time: download, reading or transcription. */
async function work(fn) {
  if (working) return; working = true; $('#err').textContent = '';
  const b = [$('#say'), $('#get'), $('#dictate'), $('#drop')]; b.forEach(x => x.disabled = true);
  try { return await fn(); } catch (e) { $('#err').textContent = e.message; $('#err').scrollIntoView({ block:'center', behavior:'smooth' }); }
  finally { working = false; progress(null); b.forEach(x => x.disabled = false); }
}
async function refresh() {
  try { packs = await call({ cmd:'status' }); } catch (e) { packs = null; $('#err').textContent = e.message; }
  $('#install').hidden = !!(packs && packs.voices.installed);
  $('#drop').hidden = !(packs && (packs.voices.installed || packs.dictation.installed));
}
async function install(pack) {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  progress(t('downloading'), 0);
  await call({ cmd:'install', pack }, stageText);
  await refresh();
}

function renderVoices() {
  const list = window.Voic3rTts.VOICES.concat(info ? ['mine'] : []);
  if (!list.includes(chosen)) chosen = 'F1';
  $('#voices').replaceChildren(...list.map(v => {
    const b = el('button', { type:'button', className:'voice' }), name = v === 'mine' ? t('my') : v;
    b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', v === chosen); b.dataset.v = v;
    b.append(el('b', { textContent:name }), el('small', { textContent:v === 'mine' ? 'FR · EN' : t(v[0] === 'F' ? 'female' : 'male') }));
    return b;
  }));
}
function pick(v) { chosen = v; if (v !== 'mine') store.set('voic3r.voice', v); renderVoices(); }

function show(blob) {
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(blob);
  $('#audio').src = url; $('#audio').hidden = false; $('#made').hidden = false; $('#audio').play().then(() => { energy = 1; }).catch(() => {}); $('#dl').href = url; $('#dl').hidden = false;
}
const quality = () => +$('#quality [aria-pressed=true]').dataset.v;
async function natural(text, language, voiceName, extra) {
  return call(Object.assign({ cmd:'speak', text, lang:language, voice:voiceName, speed:+$('#speed').value, steps:quality() }, extra), stageText);
}
async function cloned(text) {
  const r = await ask({ cmd:'speak', text, opts:{ speed:+$('#speed').value, pitch:+$('#pitch').value, expression:+$('#expr').value, mode:$('#mode [aria-pressed=true]').dataset.v } });
  const c = r.coverage, pc = v => Math.round(v * 100);
  $('#mixbox').hidden = false; $('#m1').style.width = pc(c.exact) + '%'; $('#m2').style.width = pc(c.borrowed) + '%'; $('#m3').style.width = pc(c.synthetic) + '%';
  tip($('#mixbox'), L() ? `Vos sons, même contexte ${pc(c.exact)} % · autre contexte ${pc(c.borrowed)} % · synthèse ${pc(c.synthetic)} %` : `Your sounds, same context ${pc(c.exact)}% · other context ${pc(c.borrowed)}% · synthesiser ${pc(c.synthetic)}%`);
  return r;
}
async function doSay() {
  const text = $('#text').value.trim(), language = $('#tlang').value;
  if (!text) { $('#err').textContent = t('needText'); $('#text').focus(); return; }
  if (chosen === 'mine') {
    if (!$('#consent').checked) { $('#err').textContent = t('needConsent'); return; }
    return work(async () => { progress(t('speaking'), null); show(new Blob([(await cloned(text)).wav], { type:'audio/wav' })); });
  }
  if (!(packs && packs.voices.installed)) { $('#err').textContent = t('needInstall'); $('#install').scrollIntoView({ block:'center', behavior:'smooth' }); return; }
  return work(async () => { progress(t('loading'), null); show(new Blob([(await natural(text, language, chosen)).wav], { type:'audio/wav' })); });
}

function chars() { const n = $('#text').value.length; $('#chars').textContent = n ? `${n} / 20 000` : ''; }
function initText() {
  $('#tlang').replaceChildren(...window.Voic3rTts.LANGS.map(c => el('option', { value:c, textContent:LN[c] || c })));
  $('#tlang').value = store.get('voic3r.tlang') || lang;
  segment($('#quality'), store.get('voic3r.quality') || '8');
  $('#text').value = store.get('voic3r.text') || ''; chars();
}
function write(said) { const box = $('#text'), had = box.value.replace(/\s+$/, ''); box.value = had ? had + ' ' + said : said; store.set('voic3r.text', box.value); chars(); }
function dictLabel() { $('#dictate use').setAttribute('href', dict ? '#i-stop' : '#i-mic'); caption($('#dictate'), t(dict ? 'stop' : 'dictate')); $('#dictate').classList.toggle('on', !!dict); }
async function dictate() {
  if (dict) return dict.stop();
  if (working || rec) return;
  const language = $('#tlang').value;
  if (!DICTATE.includes(language)) { $('#err').textContent = L() ? 'La dictée ne couvre pas cette langue : écrivez le texte.' : 'Dictation does not cover this language: type the text.'; return; }
  if (!(packs && packs.dictation.installed)) { if (!confirm(t('getDictation'))) return; await work(() => install('dictation')); if (!(packs && packs.dictation.installed)) return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:true, noiseSuppression:true, channelCount:1 } }); }
  catch (e) { $('#err').textContent = t('noMic') + e.message; return; }
  $('#err').textContent = ''; energy = 1;
  const parts = [], mr = new MediaRecorder(stream), stop = setTimeout(() => mr.state === 'recording' && mr.stop(), 5 * 60000);
  mr.ondataavailable = e => parts.push(e.data);
  mr.onstop = async () => {
    clearTimeout(stop); stream.getTracks().forEach(k => k.stop()); dict = null; dictLabel();
    await work(async () => {
      progress(t('listening'), null);
      const a = await decode(new Blob(parts));
      const { text } = await call({ cmd:'transcribe', samples:a.samples, sr:a.sr, lang:language }, stageText, [a.samples.buffer]);
      if (text) write(text); else $('#err').textContent = t('nothing');
    });
  };
  dict = mr; mr.start(); dictLabel(); progress(t('recording'), null);
}

/* Used by MTBots_Teamwork: natural voice when installed, otherwise the built-in synthetic one. */
window.Voic3rApi = {
  async speak(text, language) {
    await refresh();
    try {
      if (packs && packs.voices.installed) { const r = await natural(text, language, chosen === 'mine' ? 'F1' : chosen); return { wav:r.wav, natural:true, seconds:r.seconds }; }
      const r = await ask({ cmd:'speak', preview:true, text, lang:language === 'fr' ? 'fr' : 'en' });
      return { wav:r.wav, natural:false, seconds:r.seconds };
    } finally { progress(null); }
  }
};

$('#say').onclick = doSay;
$('#dictate').onclick = dictate;
$('#get').onclick = () => work(() => install('voices'));
$('#drop').onclick = () => { if (confirm(t('dropSure'))) work(async () => { await call({ cmd:'remove', pack:'voices' }); await call({ cmd:'remove', pack:'dictation' }); await refresh(); }); };
$('#voices').onclick = e => { const b = e.target.closest('button'); if (b) pick(b.dataset.v); };
$('#quality').onclick = e => { const b = e.target.closest('button'); if (b) { segment($('#quality'), b.dataset.v); store.set('voic3r.quality', b.dataset.v); } };
$('#tlang').onchange = () => store.set('voic3r.tlang', $('#tlang').value);
$('#text').oninput = () => { store.set('voic3r.text', $('#text').value); chars(); };
$('#wipe').onclick = () => { $('#text').value = ''; store.set('voic3r.text', ''); chars(); };
$('#txt').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { $('#text').value = (await f.text()).slice(0, 20000); $('#text').oninput(); } };

function translate() {
  document.documentElement.lang = lang; $('#lang').setAttribute('aria-checked', lang === 'fr');
  document.querySelectorAll('[data-t]').forEach(n => { n.textContent = t(n.dataset.t); });
  document.querySelectorAll('[data-a]').forEach(n => { if (T[n.dataset.a]) caption(n, t(n.dataset.a)); });
  $('#lang b').textContent = lang.toUpperCase();
  $('#cards').replaceChildren(...CARDS.map(c => { const d = el('div'); d.append(icon(c[0]), el('p', { textContent:c[1][L()] })); return d; }));
  $('#text').placeholder = t('ph'); label(); renderTakes(); renderVoice(); renderVoices(); chars();
}

$('#lang').onclick = () => { lang = lang === 'fr' ? 'en' : 'fr'; store.set('voic3r.lang', lang); translate(); };
$('#help').onclick = () => $('#intro').showModal();
$('#go').onclick = () => { $('#intro').close(); store.set('voic3r.seen2', '1'); };
const segment = (box, value) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === value));
$('#vseg').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('#vlang').value = b.dataset.v; segment($('#vseg'), b.dataset.v); $('#vlang').onchange(); };
$('#mode').onclick = e => { const b = e.target.closest('button'); if (b) segment($('#mode'), b.dataset.v); };
$('#vlang').onchange = () => { custom = null; at = 0; store.set('voic3r.vlang', $('#vlang').value); renderTakes(); showPrompt(); };
$('#rec').onclick = toggle;
$('#skip').onclick = () => { at++; showPrompt(); };
$('#own').onclick = () => { const s = prompt(t('paste')); const parts = s && s.match(/[^.!?…]+[.!?…]*/g); if (parts) { custom = parts.map(x => x.trim()).filter(x => x.length > 3); at = 0; showPrompt(); } };
$('#wavs').onchange = async e => { await importFiles([...e.target.files]); e.target.value = ''; };
$('#clear').onclick = async () => { if (!confirm(t('sure'))) return; await tx('readwrite', s => s.clear()); takes = []; renderTakes(); showPrompt(); };
$('#clone').onclick = doClone;
$('#open').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!$('#consent').checked) { $('#cerr').textContent = t('needConsent'); return; }
  await busy(async () => { info = await ask({ cmd:'load', json:await f.text() }); renderVoice(); pick('mine'); });
};
$('#save').onclick = () => busy(async () => { const { json } = await ask({ cmd:'save' }); const u = URL.createObjectURL(new Blob([json], { type:'application/json' })); el('a', { href:u, download:'my-voice.voic3r' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); });

/* ---------------------------------------------------------- the wave field */
let energy = 0;
function sea() {
  const cv = $('#sea'), g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let W = 0, H = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  const draw = ms => {
    const time = still ? 4 : ms / 2600, lines = 26, amp = H * (.26 + Math.min(1, energy) * .16);
    g.clearRect(0, 0, W, H); energy *= .965; if (!$('#audio').paused) energy = Math.max(energy, .7);
    for (let i = 0; i < lines; i++) {
      const k = i / (lines - 1);
      g.beginPath();
      for (let x = 0; x <= W; x += 6) {
        const u = x / W, crest = Math.exp(-(((u - .42 - .05 * Math.sin(time * .5)) / .17) ** 2));
        const y = H * (.38 + k * .5) - crest * amp * (1 - k * .8) * (1 + .18 * Math.sin(u * 14 - time * 2 + k * 3)) + Math.sin(u * 7 + time + k * 5) * H * .045;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = `rgba(${Math.round(190 - k * 120)},${Math.round(232 - k * 80)},${Math.round(247 - k * 60)},${.85 - k * .6})`;
      g.lineWidth = i % 5 ? .8 : 1.6; g.shadowColor = '#7fd6ee'; g.shadowBlur = i % 5 ? 0 : 10; g.stroke();
    }
    if (!still) requestAnimationFrame(draw);
  };
  size(); addEventListener('resize', () => { size(); if (still) draw(0); }); requestAnimationFrame(draw);
}

(async () => {
  $('#vlang').value = store.get('voic3r.vlang') || lang; store.set('voic3r.vlang', $('#vlang').value);
  db = await open();
  if (db) { const keys = await tx('readonly', s => s.getAllKeys()) || [], all = await tx('readonly', s => s.getAll()) || []; takes = all.map((k, i) => Object.assign(k, { key:keys[i] })); }
  segment($('#vseg'), $('#vlang').value); initText(); translate(); showPrompt(); sea(); refresh();
  if (!store.get('voic3r.seen2') && $('#intro').showModal) $('#intro').showModal();
})();
})();
