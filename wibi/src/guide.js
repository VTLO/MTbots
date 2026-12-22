/* Animated how-to cards + documents shipped inside every pack (START-HERE.html, REPORT.html, README.txt). */
(function (root) {
'use strict';
const C = root.WiBiCore, esc = C.esc;

/* Animated pictograms: self-contained SVG + CSS. */
const svg = body => `<svg viewBox="0 0 200 120" role="img" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ART = {
  unzip: svg('<path d="M50 56h100v50H50z"/><path class="g-lid" d="M46 42h108v14H46z"/><path class="g-up" d="M80 80h40M80 92h28" stroke="#2fd6ff"/><path d="M100 56v10m0 6v8" stroke="#ff3dd0"/>'),
  open: svg('<rect x="34" y="18" width="132" height="86" rx="6"/><path d="M34 38h132"/><circle cx="46" cy="28" r="2"/><circle cx="56" cy="28" r="2"/><path class="g-draw" d="M52 56h70M52 70h96M52 84h54" stroke="#3dff8f"/><path class="g-tap" d="M132 74l26 14-12 3 7 12-7 4-7-12-8 8z" fill="#000" stroke="#fff"/>'),
  edit: svg('<rect x="40" y="16" width="90" height="90" rx="6"/><path class="g-draw" d="M54 40h62M54 56h62M54 72h36" stroke="#2fd6ff"/><path class="g-pen" d="M124 84l34-34 12 12-34 34-16 4z" stroke="#ffb81c"/>'),
  deploy: svg('<path d="M60 58a26 26 0 0 1 50-8 20 20 0 1 1 26 26H64a18 18 0 0 1-4-18z"/><g class="g-up" stroke="#3dff8f"><path d="M100 110V70M88 82l12-12 12 12"/></g>'),
  domain: svg('<circle cx="100" cy="60" r="42"/><ellipse class="g-spin" cx="100" cy="60" rx="18" ry="42" stroke="#2fd6ff"/><path d="M58 60h84M66 36h68M66 84h68"/><circle class="g-blink" cx="142" cy="22" r="6" fill="#ff3dd0" stroke="none"/>'),
  legal: svg('<path d="M100 14l44 16v28c0 26-18 42-44 50-26-8-44-24-44-50V30z"/><path class="g-draw" d="M78 60l16 16 30-32" stroke="#3dff8f" stroke-width="6"/>')
};
const ART_CSS = `.g-lid{animation:lid 2.4s ease-in-out infinite;transform-origin:46px 56px}@keyframes lid{0%,100%{transform:none}50%{transform:translateY(-22px) rotate(-8deg)}}
.g-up{animation:up 1.8s ease-in-out infinite}@keyframes up{0%{transform:translateY(12px);opacity:0}40%,70%{opacity:1}100%{transform:translateY(-10px);opacity:0}}
.g-draw{stroke-dasharray:240;animation:draw 2.8s ease-in-out infinite}@keyframes draw{0%{stroke-dashoffset:240}60%,100%{stroke-dashoffset:0}}
.g-tap{animation:tap 1.6s ease-in-out infinite}@keyframes tap{50%{transform:translate(-8px,-6px)}}
.g-pen{animation:pen 1.4s ease-in-out infinite}@keyframes pen{50%{transform:translate(-14px,-8px)}}
.g-spin{animation:spin 3s ease-in-out infinite;transform-origin:100px 60px}@keyframes spin{50%{transform:scaleX(.1)}}
.g-blink{animation:blink 1.2s steps(2) infinite}@keyframes blink{50%{opacity:.15}}
@media (prefers-reduced-motion:reduce){svg *{animation:none!important;stroke-dasharray:none!important}}`;

const DEPLOY = {
  cloudflare: { fr:'Créez un compte sur dash.cloudflare.com → Workers & Pages → créez un projet Pages par envoi direct, puis glissez le dossier <b>site</b>.', en:'Create an account at dash.cloudflare.com → Workers & Pages → create a Pages project with direct upload, then drop the <b>site</b> folder.' },
  netlify: { fr:'Ouvrez app.netlify.com/drop et glissez le dossier <b>site</b>. Créez un compte pour conserver le site.', en:'Open app.netlify.com/drop and drop the <b>site</b> folder. Create an account to keep the site.' },
  github: { fr:'Créez un dépôt public, envoyez le <b>contenu</b> du dossier site, puis Settings → Pages → branche main. Réservé aux projets non commerciaux.', en:'Create a public repository, upload the <b>contents</b> of the site folder, then Settings → Pages → main branch. For non-commercial projects only.' },
  other: { fr:'Envoyez le <b>contenu</b> du dossier site à la racine de votre hébergement (FTP/SFTP ou gestionnaire de fichiers).', en:'Upload the <b>contents</b> of the site folder to your hosting root (FTP/SFTP or file manager).' }
};

function steps(c) {
  const d = DEPLOY[c.host] || DEPLOY.cloudflare;
  return [
    { art:'unzip', fr:['Décompressez','Clic droit sur le .zip → « Extraire tout ». Vous obtenez un dossier avec le site et ses guides.'], en:['Unzip','Right-click the .zip → “Extract all”. You get a folder holding the site and its guides.'] },
    { art:'open', fr:['Testez chez vous','Double-cliquez sur <b>site/index.html</b> : le site s’ouvre dans votre navigateur, même sans Internet.'], en:['Try it locally','Double-click <b>site/index.html</b>: the site opens in your browser, even offline.'] },
    { art:'legal', fr:['Relisez','Vérifiez les prix, les horaires et surtout les <b>mentions légales</b>.'], en:['Proofread','Check prices, hours and above all the <b>legal notice</b>.'] },
    { art:'deploy', fr:['Mettez en ligne', d.fr], en:['Publish', d.en] },
    { art:'domain', fr:['Votre adresse','L’adresse fournie par l’hébergeur est gratuite. Un nom de domaine à vous est facultatif et payant ; il se branche dans « Custom domain ».'], en:['Your address','The host’s address is free. Your own domain name is optional and paid; you connect it under “Custom domain”.'] },
    { art:'edit', fr:['Modifiez','Rouvrez WiBi, changez un champ, reconstruisez, puis renvoyez le dossier. Le fichier <b>wibi.config.json</b> restaure vos réponses.'], en:['Update','Reopen WiBi, change a field, rebuild and upload again. <b>wibi.config.json</b> restores your answers.'] }
  ];
}

const DOC_CSS = `*{box-sizing:border-box;margin:0}body{background:#000;color:#f4f4f5;font:16px/1.6 system-ui,"Segoe UI",Roboto,sans-serif;padding:24px}
main{max-width:920px;margin:auto}h1{font-weight:200;font-size:clamp(2rem,7vw,4rem);letter-spacing:-.02em;margin:10px 0}
.k{color:#2fd6ff;letter-spacing:.3em;font-size:12px;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:26px}
.c{border:1px solid #23252b;border-radius:10px;padding:18px;background:#0a0b0d;animation:in .6s both}@keyframes in{from{opacity:0;transform:translateY(14px)}}
.c h3{font-weight:500;margin:8px 0}.c p,.mut{color:#9aa0aa;font-size:14px}.c svg{width:100%;height:120px;color:#e8e8ea}
table{width:100%;border-collapse:collapse;margin:20px 0}td{border-bottom:1px solid #23252b;padding:9px 6px;vertical-align:top}
.ok{color:#3dff8f}.ko{color:#ff4d4f}.w{border-left:3px solid #ffb81c;padding:8px 12px;margin:8px 0;background:#141207}
.big{font-size:clamp(4rem,16vw,9rem);font-weight:100;line-height:1;color:#3dff8f}
.sw{position:fixed;right:14px;top:14px}.sw label{border:1px solid #30333a;border-radius:99px;padding:7px 14px;cursor:pointer;font-size:13px;background:#0a0b0d}
input#l{position:absolute;opacity:0}.fr{display:none}#l:checked~* .fr,#l:checked~.fr{display:revert}#l:checked~* .en,#l:checked~.en{display:none}
a{color:#2fd6ff}
${ART_CSS}`;

/* Both languages are in the page; a CSS-only checkbox switches them (works offline, no script). */
const both = (fr, en) => `<span class="fr">${fr}</span><span class="en">${en}</span>`;
const doc = (lang, title, body) => `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${DOC_CSS}</style></head>
<body><input type="checkbox" id="l"${lang === 'fr' ? ' checked' : ''}><div class="sw"><label for="l">${both('EN', 'FR')}</label></div>
<main>${body}<p class="mut" style="margin-top:30px">∇TLO · MTbots · WiBi ${C.VERSION}</p></main></body></html>
`;

function docs(c, r) {
  const card = (s, i) => `<article class="c" style="animation-delay:${i * .12}s">${ART[s.art]}<h3>${i + 1}. ${both(s.fr[0], s.en[0])}</h3><p>${both(s.fr[1], s.en[1])}</p></article>`;
  const start = doc(c.siteLang, `START HERE — ${C.str(c.name)}`, `<p class="k">MTBOTS · WIBI</p><h1>${esc(c.name)}</h1><p class="mut">${both('Votre site est prêt. Six étapes, sans rien installer.', 'Your website is ready. Six steps, nothing to install.')}</p><div class="grid">${steps(c).map(card).join('')}</div><p style="margin-top:24px"><a href="site/index.html">${both('Ouvrir le site', 'Open the website')} →</a> · <a href="REPORT.html">${both('Rapport de construction', 'Build report')} →</a></p>`);
  const report = doc(c.siteLang, `REPORT — ${C.str(c.name)}`, `<p class="k">${both('RAPPORT DE CONSTRUCTION', 'BUILD REPORT')}</p><h1>${esc(c.name)}</h1><div class="big">${r.score}<small style="font-size:.25em">/100</small></div>
<p class="mut">${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · ${r.site.length} ${both('fichiers', 'files')} · ${both('contrôles automatiques de WiBi, pas un audit externe', 'WiBi’s own automatic checks, not an external audit')}</p>
<table>${r.checks.map(x => `<tr><td class="${x.ok ? 'ok' : 'ko'}">${x.ok ? '✓' : '✗'}</td><td>${both(x.fr, x.en)}</td><td class="mut">${esc(x.detail)}</td></tr>`).join('')}</table>
<h3>${both('À vérifier', 'To check')}</h3>${r.warns.map(w => `<div class="w">${both(esc(w.fr), esc(w.en))}</div>`).join('')}
<p style="margin-top:20px"><a href="START-HERE.html">← ${both('Guide de démarrage', 'Getting started')}</a></p>`);
  const txt = [`${C.str(c.name)} — website pack (MTbots WiBi ${C.VERSION})`, '',
    'FR : ouvrez START-HERE.html. Seul le dossier "site" se met en ligne (wibi.config.json contient vos réponses : gardez-le pour vous).',
    'EN : open START-HERE.html. Only the "site" folder goes online (wibi.config.json holds your answers: keep it private).', ''].join('\n');
  return [{ path:'START-HERE.html', data:start }, { path:'REPORT.html', data:report }, { path:'README.txt', data:txt }];
}

root.WiBiDocs = docs;
root.WiBiGuide = { ART, ART_CSS, steps };
})(typeof globalThis !== 'undefined' ? globalThis : this);
