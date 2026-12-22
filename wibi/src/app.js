(function () {
'use strict';
const C = window.WiBiCore, W = window.WiBi, G = window.WiBiGuide;
const $ = s => document.querySelector(s), el = (tag, attrs, html) => { const e = document.createElement(tag); Object.assign(e, attrs || {}); if (html != null) e.innerHTML = html; return e; };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };

/* [en, fr] */
const T = {
  sub:['code only, no AI, free','du code, sans IA, gratuit'], guideBtn:['How it works','Mode d’emploi'], prev:['Back','Retour'], next:['Continue','Continuer'], build:['⚒ Build my website','⚒ Construire mon site'],
  import:['Load wibi.config.json','Charger wibi.config.json'], demo:['Fill with an example','Remplir avec un exemple'], reset:['Clear everything','Tout effacer'],
  privacy:['Everything stays in this browser: nothing is sent anywhere. Your answers (not photos) are saved on this device.','Tout reste dans ce navigateur : rien n’est envoyé. Vos réponses (pas les photos) sont gardées sur cet appareil.'],
  paced:['The build takes well under a second; this replay is slowed down so you can follow it.','La construction prend bien moins d’une seconde ; ce déroulé est ralenti pour que vous puissiez suivre.'],
  skip:['Show everything now','Tout afficher'], scoreNote:['WiBi’s own automatic checks — details in REPORT.html','Contrôles automatiques de WiBi — détails dans REPORT.html'], edit:['Change my answers','Modifier mes réponses'], preview:['Preview (home page)','Aperçu (page d’accueil)'],
  introTitle:['Fill in · Build · Publish','Remplir · Construire · Publier'], go:['Start','Commencer'], foot:['MIT licence · no tracking','licence MIT · aucun pistage'], download:['⬇ Download','⬇ Télécharger'],
  missing:['Please complete the fields in red.','Complétez les champs en rouge.'], failed:['Build failed: ','Échec de la construction : '],
  required:['Required','Obligatoire'], email:['Invalid e-mail','E-mail invalide'], phone:['Invalid phone number','Numéro invalide'], siren:['9 digits (SIREN) or 14 (SIRET)','9 chiffres (SIREN) ou 14 (SIRET)'], url:['Full address starting with https://','Adresse complète commençant par https://']
};
const STEPS = [['Identity','Identité'], ['Content','Contenu'], ['Contact','Contact'], ['Legal','Mentions'], ['Style & hosting','Style & mise en ligne']];
const STAGE = { check:['Check','Contrôle'], theme:['Theme','Thème'], assets:['Assets','Images'], pages:['Pages','Pages'], seo:['SEO','SEO'], security:['Security','Sécurité'], audit:['Audit','Audit'], pack:['Zip','Zip'] };
const opt = (v, en, fr) => [v, en, fr];
/* step, key, kind, [label en, fr], extra */
const F = [
  [0,'type','select',['Kind of website','Type de site'],{ options:[opt('showcase','Company / services','Vitrine / services'), opt('local','Restaurant / local shop','Restaurant / commerce'), opt('portfolio','Portfolio','Portfolio'), opt('artist','Artist / event','Artiste / événement')] }],
  [0,'siteLang','select',['Language of the website','Langue du site'],{ options:[opt('fr','French','Français'), opt('en','English','Anglais')] }],
  [0,'name','text',['Business or project name','Nom de l’activité ou du projet'],{ req:1 }],
  [0,'tagline','text',['One-line pitch','Accroche en une phrase'],{ req:1 }],
  [1,'about','area',['About you (blank line = new paragraph)','Présentation (ligne vide = paragraphe)'],{ req:1, wide:1 }],
  [1,'services','area',['Services / menu / dates — one per line: Title | description | price','Services / carte / dates — un par ligne : Titre | description | prix'],{ req:1, wide:1 }],
  [1,'hours','area',['Opening hours (one per line)','Horaires (un par ligne)'],{}],
  [1,'socials','area',['Social links (one https:// address per line)','Réseaux sociaux (une adresse https:// par ligne)'],{}],
  [1,'logo','file',['Logo (optional)','Logo (facultatif)'],{}],
  [1,'images','file',['Photos (optional, 12 max — resized, GPS data removed)','Photos (facultatif, 12 max — redimensionnées, GPS supprimé)'],{ multiple:1 }],
  [2,'email','email',['E-mail','E-mail'],{ req:1 }],
  [2,'phone','tel',['Phone','Téléphone'],{ req:1 }],
  [2,'address','text',['Street address','Adresse'],{ req:c => c.status !== 'personal' }],
  [2,'zip','text',['Postcode','Code postal'],{}],
  [2,'city','text',['City','Ville'],{ req:c => c.status !== 'personal' }],
  [3,'status','select',['Legal status','Statut juridique'],{ options:[opt('micro','Sole trader / micro-business','Micro-entreprise / EI'), opt('company','Company','Société'), opt('association','Association','Association'), opt('personal','Private, non-commercial','Particulier, non commercial')] }],
  [3,'owner','text',['Owner / representative (first and last name)','Responsable (prénom et nom)'],{ req:1 }],
  [3,'director','text',['Publication director (default: owner)','Directeur de la publication (défaut : responsable)'],{}],
  [3,'siren','text',['SIREN / SIRET','SIREN / SIRET'],{ req:1, show:c => c.status === 'micro' || c.status === 'company' }],
  [3,'legalForm','text',['Legal form (SAS, SARL…)','Forme juridique (SAS, SARL…)'],{ req:1, show:c => c.status === 'company' }],
  [3,'capital','text',['Share capital','Capital social'],{ req:1, show:c => c.status === 'company' }],
  [3,'rcs','text',['Register (RCS city / RNE)','Immatriculation (RCS ville / RNE)'],{ req:c => c.status === 'company', show:c => c.status !== 'personal' }],
  [3,'vat','text',['VAT number (if any)','N° de TVA (le cas échéant)'],{ show:c => c.status !== 'personal' }],
  [3,'credits','area',['Photo / text credits','Crédits photos / textes'],{}],
  [4,'theme','theme',['Theme','Thème'],{ wide:1 }],
  [4,'accent','color',['Accent colour','Couleur d’accent'],{}],
  [4,'host','select',['Free hosting','Hébergement gratuit'],{ options:Object.entries(C.HOSTS).map(([k, h]) => opt(k, h.label, h.label)) }],
  [4,'url','text',['Web address, if already known','Adresse web, si connue'],{}],
  [4,'form','select',['Contact form','Formulaire de contact'],{ options:[opt('mailto','Opens the visitor’s mail app','Ouvre la messagerie du visiteur'), opt('netlify','Netlify Forms (free)','Netlify Forms (gratuit)')], show:c => c.host === 'netlify' }],
  [4,'hostName','text',['Host company name','Raison sociale de l’hébergeur'],{ req:1, show:c => c.host === 'other' }],
  [4,'hostAddress','text',['Host address','Adresse de l’hébergeur'],{ req:1, show:c => c.host === 'other' }],
  [4,'hostPhone','text',['Host phone','Téléphone de l’hébergeur'],{ req:1, show:c => c.host === 'other' }]
];
const DEFAULTS = { type:'showcase', siteLang:'fr', status:'micro', theme:'neon', host:'cloudflare', form:'mailto', accent:C.THEMES.neon.accent };
const EXAMPLE = { type:'local', siteLang:'fr', name:'Boulangerie Exemple', tagline:'Du pain au levain, cuit chaque matin', about:'Ceci est un exemple fictif.\n\nRemplacez chaque champ par vos informations.', services:'Pain de campagne | Levain naturel, 500 g | 3,20 €\nCroissant | Pur beurre | 1,30 €\nTarte aux noix | Sur commande | 18 €', hours:'Mardi – samedi : 7 h – 19 h\nDimanche : 7 h – 13 h', email:'contact@example.com', phone:'04 00 00 00 00', address:'1 rue de l’Exemple', zip:'00000', city:'Exempleville', status:'micro', owner:'Camille Exemple', siren:'000000000', theme:'atelier', accent:C.THEMES.atelier.accent, host:'cloudflare' };

const saved = store.get('wibi.cfg');
let cfg = Object.assign({}, DEFAULTS, saved), lang = store.get('wibi.lang') || ((navigator.language || '').startsWith('fr') ? 'fr' : 'en'), step = 0, errors = [];
if (saved && !store.get('wibi.lang') && saved.siteLang === 'fr') lang = 'fr';
const L = () => lang === 'fr' ? 1 : 0;
const t = k => T[k][L()];
const save = () => store.set('wibi.cfg', Object.assign({}, cfg, { images:undefined, logo:undefined }));
const shown = (f, c) => !f[4].show || f[4].show(c);
const stepErrors = i => C.validate(cfg).filter(e => F.some(f => f[1] === e.field && f[0] === i));

function translate() {
  document.documentElement.lang = lang;
  $('#lang').setAttribute('aria-checked', lang === 'fr');
  document.querySelectorAll('[data-t]').forEach(n => { n.textContent = t(n.dataset.t); });
  $('#introCards').innerHTML = G.steps(C.normalize(cfg)).slice(0, 4).map((s, i) => `<div style="animation-delay:${i * .12}s">${G.ART[s.art]}<h3>${s[lang][0]}</h3><p>${s[lang][1]}</p></div>`).join('');
  renderWizard(); renderPipe(); showCard(cardAt); if (result) renderDone();
}

function renderWizard() {
  const tabs = $('#tabs'); tabs.innerHTML = '';
  STEPS.forEach((s, i) => { const b = el('button', { type:'button', textContent:`${i + 1}. ${s[L()]}` }); if (i === step) b.setAttribute('aria-current', 'step'); else if (!stepErrors(i).length) b.className = 'ok'; b.onclick = () => go(i); const li = el('li'); li.append(b); tabs.append(li); });
  const set = el('fieldset');
  F.filter(f => f[0] === step && shown(f, cfg)).forEach(f => set.append(field(f)));
  $('#form').replaceChildren(set);
  $('#prev').hidden = step === 0;
  $('#next').textContent = step === STEPS.length - 1 ? t('build') : t('next') + ' →';
}

function field([, key, kind, label, x]) {
  const req = typeof x.req === 'function' ? x.req(cfg) : x.req, bad = errors.find(e => e.field === key);
  const box = el(kind === 'theme' ? 'div' : 'label', { className:'f' + (x.wide ? ' wide' : '') + (bad ? ' bad' : '') });
  box.append(el('span', {}, C.esc(label[L()]) + (req ? ' <b>*</b>' : '')));
  let input;
  if (kind === 'theme') {
    input = el('div', { className:'themes' });
    Object.entries(C.THEMES).forEach(([k, th]) => { const b = el('button', { type:'button' }, `${k}<i style="background:${th.accent}"></i>`); b.style.background = th.bg; b.style.color = th.tx; b.setAttribute('aria-pressed', cfg.theme === k); b.onclick = () => { cfg.theme = k; cfg.accent = th.accent; save(); renderWizard(); }; input.append(b); });
  } else if (kind === 'select') {
    input = el('select', { name:key }); x.options.forEach(o => input.append(el('option', { value:o[0], textContent:o[1 + L()] }))); input.value = cfg[key] || x.options[0][0];
    input.onchange = () => { cfg[key] = input.value; save(); renderWizard(); };
  } else if (kind === 'file') {
    input = el('input', { type:'file', accept:'image/jpeg,image/png,image/webp,image/gif', multiple:!!x.multiple });
    input.onchange = async () => { const list = await Promise.all([...input.files].slice(0, 12).map(readImage)); const ok = list.filter(Boolean); if (key === 'logo') cfg.logo = ok[0]; else cfg.images = ok; renderWizard(); };
    const n = key === 'logo' ? (cfg.logo ? 1 : 0) : (cfg.images || []).length;
    if (n) box.append(el('small', { textContent:`✓ ${n}` }));
  } else {
    input = el(kind === 'area' ? 'textarea' : 'input', { name:key, value:cfg[key] || '' });
    if (kind !== 'area') input.type = kind;
    input.oninput = () => { cfg[key] = input.value; save(); box.classList.remove('bad'); };
  }
  box.append(input);
  if (bad) box.append(el('small', { textContent:t(bad.code) }));
  return box;
}

/* Re-encode through a canvas: caps the size at 1600 px and drops EXIF/GPS. */
async function readImage(file) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation:'from-image' }), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const cv = el('canvas', { width:Math.round(bmp.width * k), height:Math.round(bmp.height * k) });
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    return { name:file.name, data:cv.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp', .85) };
  } catch (e) { return null; }
}

function go(i) { step = i; errors = stepErrors(i).filter(e => errors.some(x => x.field === e.field)); $('#err').textContent = ''; renderWizard(); }
$('#prev').onclick = () => go(step - 1);
$('#next').onclick = () => {
  errors = stepErrors(step);
  if (step < STEPS.length - 1 && !errors.length) return go(step + 1);
  if (step === STEPS.length - 1) {
    const all = C.validate(cfg);
    if (!all.length) return run();
    step = Math.min(...all.map(e => F.find(f => f[1] === e.field)[0])); errors = stepErrors(step);
  }
  renderWizard(); $('#err').textContent = t('missing');
  const bad = document.querySelector('.f.bad input,.f.bad textarea'); if (bad) bad.focus();
};
$('#form').onsubmit = e => { e.preventDefault(); $('#next').click(); };

/* ---------------------------------------------------------------- live build */
let cardAt = 0, timer = 0, fast = false, stageAt = -1, result = null, url = '';
function showCard(i) {
  const list = G.steps(C.normalize(cfg)); cardAt = (i + list.length) % list.length;
  const s = list[cardAt], card = $('#card');
  card.innerHTML = `${G.ART[s.art]}<h3>${cardAt + 1}. ${s[lang][0]}</h3><p>${s[lang][1]}</p>`;
  card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
  $('#dots').replaceChildren(...list.map((_, k) => { const b = el('button', { type:'button', ariaLabel:`${k + 1}` }); if (k === cardAt) b.setAttribute('aria-current', 'true'); b.onclick = () => { clearInterval(timer); showCard(k); }; return b; }));
}
function renderPipe() {
  $('#pipe').replaceChildren(...W.STAGES.map((s, i) => el('li', { textContent:STAGE[s][L()], className:result || i < stageAt ? 'done' : i === stageAt ? 'on' : '' })));
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run() {
  result = null; fast = matchMedia('(prefers-reduced-motion:reduce)').matches; stageAt = 0;
  $('#wizard').hidden = true; $('#build').hidden = false; $('#done').hidden = true; $('#log').textContent = ''; $('#fill').style.width = '0';
  renderPipe(); showCard(0); clearInterval(timer); timer = setInterval(() => showCard(cardAt + 1), 5000);
  scrollTo({ top:0, behavior:'smooth' });
  let count = 0;
  try {
    const out = await W.build(cfg, async ev => {
      if (ev.i !== stageAt) { stageAt = ev.i; renderPipe(); }
      const log = $('#log'); log.textContent += `[${ev.stage.padEnd(8)}] ${ev.log}\n`; log.scrollTop = log.scrollHeight;
      $('#fill').style.width = Math.min(99, (ev.i + Math.min(.9, ++count / 60)) / ev.n * 100) + '%';
      if (!fast) await sleep(ev.stage === 'audit' ? 380 : 260);
    });
    result = out; stageAt = W.STAGES.length; $('#fill').style.width = '100%'; renderDone();
  } catch (e) {
    clearInterval(timer); $('#log').textContent += `\n${t('failed')}${e.message}\n`; $('#done').hidden = false; $('#score').textContent = '0';
  }
}

/* The sandboxed preview cannot follow relative paths: inline the stylesheet and images. */
function previewHtml() {
  const find = p => result.site.find(f => f.path === p);
  let html = find('index.html').data.replace(/<script[\s\S]*?<\/script>/g, '').replace('</head>', '<style>a{pointer-events:none}</style></head>').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${find('assets/css/style.css').data}</style>`);
  return html.replace(/src="([^"]+)"/g, (m, p) => { const f = find(p); if (!f) return m; const b = C.bytes(f.data); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); const ext = p.split('.').pop(); return `src="data:image/${ext === 'svg' ? 'svg+xml' : ext === 'jpg' ? 'jpeg' : ext};base64,${btoa(s)}"`; });
}
function renderDone() {
  renderPipe(); $('#done').hidden = false; $('#skip').hidden = true;
  $('#score').textContent = result.score;
  $('#warns').replaceChildren(...result.checks.filter(c => !c.ok).map(c => el('div', { className:'w', textContent:`✗ ${c[lang]} — ${c.detail}` })), ...result.warnings.map(w => el('div', { className:'w', textContent:w[lang] })));
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(new Blob([result.zip], { type:'application/zip' }));
  Object.assign($('#dl'), { href:url, download:result.filename, textContent:`${t('download')} ${result.filename}` });
  $('#preview').srcdoc = previewHtml();
}
$('#skip').onclick = () => { fast = true; };
$('#back').onclick = () => { clearInterval(timer); result = null; $('#build').hidden = true; $('#wizard').hidden = false; $('#skip').hidden = false; go(0); };

$('#lang').onclick = () => { lang = lang === 'fr' ? 'en' : 'fr'; store.set('wibi.lang', lang); translate(); };
$('#replay').onclick = () => $('#intro').showModal();
$('#go').onclick = () => { $('#intro').close(); store.set('wibi.seen', 1); };
$('#demo').onclick = () => { cfg = Object.assign({}, DEFAULTS, EXAMPLE); errors = []; save(); go(0); };
$('#reset').onclick = () => { if (!confirm(lang === 'fr' ? 'Effacer toutes les réponses ?' : 'Clear all answers?')) return; cfg = Object.assign({}, DEFAULTS); errors = []; store.del('wibi.cfg'); go(0); };
$('#import').onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try { const data = JSON.parse(await file.text()); delete data.images; delete data.logo; cfg = Object.assign({}, DEFAULTS, data); errors = []; save(); go(0); }
  catch (err) { $('#err').textContent = err.message; }
  e.target.value = '';
};

translate();
if (!store.get('wibi.seen') && $('#intro').showModal) $('#intro').showModal();
})();
