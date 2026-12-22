/* WiBi template registry: 1 classic + 5 original (VTLO) + 5 adapted from Start Bootstrap (MIT). */
(function (root) {
'use strict';
const C = root.WiBiCore, { esc, paras, THEMES, FONTS } = C;

/* ---------------------------------------------------------------- procedural artwork (no stock photos) */
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const n1 = v => v.toFixed(1);
function art(kind, ac, bg, seed) {
  let b = '';
  const r = i => rnd(i + seed * 97);
  if (kind === 'radar') {
    for (let k = 80; k <= 640; k += 80) b += `<circle cx="800" cy="450" r="${k}" fill="none" stroke="${ac}" stroke-opacity="${n1(.6 - k / 1400)}" stroke-width="2"/>`;
    b += `<path d="M800 450H1440A640 640 0 0 0 1290 39Z" fill="${ac}" fill-opacity=".2"/>`;
    for (let i = 0; i < 28; i++) b += `<circle cx="${n1(800 + Math.cos(r(i) * 6.28) * (60 + r(i + 40) * 560))}" cy="${n1(450 + Math.sin(r(i) * 6.28) * (60 + r(i + 40) * 560))}" r="${n1(3 + r(i + 3) * 7)}" fill="${ac}"/>`;
  } else if (kind === 'waves') {
    for (let i = 0; i < 36; i++) b += `<path d="M0 ${i * 27}C400 ${n1(i * 27 + Math.sin(i * .5 + seed) * 140)} 1200 ${n1(i * 27 - Math.cos(i * .4 + seed) * 150)} 1600 ${i * 27 + 30}" fill="none" stroke="${ac}" stroke-opacity="${i % 5 ? '.22' : '.75'}" stroke-width="${i % 5 ? 2 : 4}"/>`;
  } else if (kind === 'arches') {
    for (let i = 0; i < 9; i++) { const w = 1300 - i * 135; b += `<path d="M${800 - w / 2} 900V${n1(900 - 250 - w * .28)}A${w / 2} ${w / 2} 0 0 1 ${800 + w / 2} ${n1(900 - 250 - w * .28)}V900" fill="${ac}" fill-opacity=".09" stroke="${ac}" stroke-opacity=".5" stroke-width="2"/>`; }
  } else if (kind === 'blocks') {
    for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++) { const i = y * 10 + x, v = r(i);
      if (v > .55) b += `<rect x="${x * 160}" y="${y * 150}" width="160" height="150" fill="${ac}" fill-opacity="${n1(.25 + r(i + 3) * .7)}"/>`;
      else if (v > .3) b += `<circle cx="${x * 160 + 80}" cy="${y * 150 + 75}" r="62" fill="none" stroke="${ac}" stroke-width="10"/>`; }
  } else {
    for (let i = 0; i < 9; i++) b += `<circle cx="${n1(r(i) * 1600)}" cy="${n1(r(i + 9) * 900)}" r="${n1(190 + r(i + 19) * 330)}" fill="url(#o)" fill-opacity="${n1(.35 + r(i + 29) * .5)}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="o"><stop offset="0" stop-color="${ac}"/><stop offset="1" stop-color="${ac}" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="900" fill="${bg}"/>${b}</svg>`;
}

/* ---------------------------------------------------------------- shared pieces */
const card = (s, attrs, extra) => `<li class="card" ${attrs || ''}>${extra || ''}<h3>${esc(s.t)}</h3>${s.d ? `<p>${esc(s.d)}</p>` : ''}${s.p ? `<span class="price">${esc(s.p)}</span>` : ''}</li>`;
const hoursBlock = (d, cls) => d.hours.length ? `<section id="hours"${cls ? ` class="${cls}"` : ''}><div class="wrap"><h2 data-in>${d.L.hours}</h2><ul class="plain">${d.hours.map(h => `<li data-in>${esc(h)}</li>`).join('')}</ul></div></section>` : '';
/* A picture wrapped for a tile effect. */
const pic = (d, src, fx, i, cls) => `<figure class="pic ${cls || ''}"${d.motion && fx ? ` data-fx="${fx}"` : ''}><img src="${src}" alt="${esc(d.c.name)} — ${d.L.gallery} ${i + 1}" loading="lazy"></figure>`;
const marquee = words => `<div class="marquee" aria-hidden="true"><div>${[0, 1].map(() => words.map(w => `<span>${esc(w)}</span><b>∇</b>`).join('')).join('')}</div></div>`;
const num = i => String(i + 1).padStart(2, '0');

const MOTION_CSS = `.pic{position:relative;margin:0;perspective:1100px}.pic img{width:100%;height:100%;object-fit:cover}
.fx-layer{position:absolute;left:0;top:0;width:100%;transform-style:preserve-3d;pointer-events:none}.fx-layer i{position:absolute;display:block;background-repeat:no-repeat;backface-visibility:hidden}
.fx-wait{opacity:0;transform:translateY(34px);transition:opacity .7s cubic-bezier(.2,.8,.2,1),transform .7s cubic-bezier(.2,.8,.2,1)}.fx-wait.fx-in{opacity:1;transform:none}
.fx-progress{position:fixed;left:0;top:0;height:3px;width:100%;background:var(--ac);transform:scaleX(0);transform-origin:0 0;z-index:1100}
[data-tilt]{transition:transform .25s ease-out}
.marquee{overflow:hidden;white-space:nowrap;border-block:1px solid var(--line);padding:14px 0}.marquee>div{display:inline-block;animation:mq 26s linear infinite}
.marquee span{font-size:clamp(1.2rem,3vw,2rem);text-transform:uppercase;letter-spacing:.06em;margin:0 22px}.marquee b{color:var(--ac)}
@keyframes mq{to{transform:translateX(-50%)}}
html,body{overflow-x:clip}
@media (prefers-reduced-motion:reduce){.marquee>div,.hero *,.hero,header.masthead{animation:none!important}}`;

/* ---------------------------------------------------------------- original templates */
const ORIGINAL = {
  classic: { name:{ en:'Classic', fr:'Classique' }, desc:{ en:'Clean and direct', fr:'Sobre et direct' }, theme:'neon', art:'orbs' },

  aurora: { name:{ en:'Aurora', fr:'Aurora' }, desc:{ en:'Living gradients, glass bento', fr:'Dégradés vivants, bento de verre' }, theme:'neon', art:'orbs',
    css:`.hero{position:relative;overflow:hidden;min-height:82vh;display:flex;align-items:center;text-align:center}
.hero::before,.hero::after{content:"";position:absolute;width:70vmax;height:70vmax;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--ac) 45%,transparent),transparent 62%);left:-20vmax;top:-30vmax;animation:au 14s ease-in-out infinite alternate}
.hero::after{left:auto;right:-25vmax;top:auto;bottom:-40vmax;background:radial-gradient(circle,color-mix(in srgb,#b44cff 38%,transparent),transparent 62%);animation-duration:19s;animation-direction:alternate-reverse}
@keyframes au{to{transform:translate(14vmax,9vmax) scale(1.25)}}
.hero .wrap{position:relative;z-index:1}.hero .lead{margin-inline:auto}
h1{background:linear-gradient(100deg,var(--tx) 30%,var(--ac),var(--tx) 70%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:sh 7s linear infinite}@keyframes sh{to{background-position:-220% 0}}
.bento{display:grid;grid-template-columns:repeat(6,1fr);gap:16px;list-style:none}
.bento .card{grid-column:span 2;background:color-mix(in srgb,var(--bg2) 70%,transparent);backdrop-filter:blur(12px);border-radius:calc(var(--r) * 2.5)}
.bento .card:first-child{grid-column:span 4;background:linear-gradient(135deg,color-mix(in srgb,var(--ac) 22%,var(--bg2)),var(--bg2))}.bento .card:first-child h3{font-size:1.7rem}
.bento .card:last-child:nth-child(3n){grid-column:span 6}
.shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:16px}.shots .pic{height:320px;border-radius:24px;overflow:hidden}
@media (max-width:760px){.bento .card{grid-column:1/-1!important}}`,
    home:d => `<div class="hero"><div class="wrap"><h1>${esc(d.c.name)}</h1><p class="lead">${esc(d.c.tagline)}</p><a class="btn" href="${d.n.contact}">${d.L.cta}</a></div></div>
<section id="services"><div class="wrap"><h2 data-in>${d.L.sections[d.c.type]}</h2><ul class="bento">${d.services.map(s => card(s, 'data-in data-tilt')).join('\n')}</ul></div></section>
<section class="alt" id="about"><div class="wrap two"><div><h2 data-in>${d.L.about}</h2>${paras(d.c.about)}</div>${pic(d, d.shot(0), 'explode', 0, 'tall')}</div></section>
${d.gallery.length > 1 ? `<section id="gallery"><div class="wrap"><h2 data-in>${d.L.gallery}</h2><div class="shots">${d.gallery.slice(1).map((g, i) => pic(d, g, 'explode', i + 1)).join('')}</div></div></section>` : ''}
${hoursBlock(d)}` },

  editorial: { name:{ en:'Editorial', fr:'Éditorial' }, desc:{ en:'Magazine type, venetian blinds', fr:'Typo magazine, stores vénitiens' }, theme:'studio', art:'waves',
    css:`h1,h2,h3{font-family:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;font-weight:400}
.hero{padding:clamp(40px,7vw,90px) 0 40px;background:var(--bg)}
.hero h1{font-size:clamp(3rem,13vw,10rem);line-height:.92;letter-spacing:-.04em;border-bottom:1px solid var(--tx);padding-bottom:24px}
.hero .row{display:flex;justify-content:space-between;gap:30px;flex-wrap:wrap;align-items:flex-end;margin-top:22px}.hero .lead{margin:0;font-style:italic}
.cover{height:min(70vh,620px);margin-top:36px}
.index{list-style:none;counter-reset:i}.index li{display:grid;grid-template-columns:minmax(50px,120px) 1fr auto;gap:18px;align-items:baseline;border-top:1px solid var(--line);padding:30px 0;transition:padding .35s,background .35s}
.index li:hover{padding-inline:18px;background:var(--bg2)}.index em{color:var(--ac);font-size:clamp(1.6rem,5vw,3.4rem);font-family:Georgia,serif;line-height:1}.index h3{font-size:clamp(1.4rem,3.5vw,2.2rem)}.index p{color:var(--mut)}.index .price{color:var(--ac);font-weight:700;white-space:nowrap}
.about .body{columns:2 300px;column-gap:44px}.about .body p:first-child::first-letter{float:left;font:400 4.4em/.85 Georgia,serif;padding-right:10px;color:var(--ac)}
.spread{display:grid;grid-template-columns:repeat(12,1fr);gap:16px}.spread .pic{grid-column:span 5;height:360px}.spread .pic:nth-child(2n){grid-column:span 7}
@media (max-width:760px){.spread .pic{grid-column:1/-1!important}.index li{grid-template-columns:52px 1fr}.index .price{grid-column:2}}`,
    home:d => `<div class="hero"><div class="wrap"><h1 data-in>${esc(d.c.name)}</h1><div class="row"><p class="lead">${esc(d.c.tagline)}</p><a class="btn" href="${d.n.contact}">${d.L.cta}</a></div>${pic(d, d.shot(0), 'blinds', 0, 'cover')}</div></div>
${marquee(d.services.map(s => s.t))}
<section id="services"><div class="wrap"><h2 data-in>${d.L.sections[d.c.type]}</h2><ul class="index">${d.services.map((s, i) => `<li data-in><em>${num(i)}</em><div><h3>${esc(s.t)}</h3>${s.d ? `<p>${esc(s.d)}</p>` : ''}</div><span class="price">${esc(s.p)}</span></li>`).join('')}</ul></div></section>
<section class="alt about" id="about"><div class="wrap"><h2 data-in>${d.L.about}</h2><div class="body">${paras(d.c.about)}</div></div></section>
${d.gallery.length > 1 ? `<section id="gallery"><div class="wrap"><h2 data-in>${d.L.gallery}</h2><div class="spread">${d.gallery.slice(1).map((g, i) => pic(d, g, 'blinds', i + 1)).join('')}</div></div></section>` : ''}
${hoursBlock(d)}` },

  signal: { name:{ en:'Signal', fr:'Signal' }, desc:{ en:'Poster blocks, puzzle pictures', fr:'Blocs affiche, images puzzle' }, theme:'studio', art:'blocks',
    css:`:root{--r:0px;--line:var(--tx)}h1,h2,h3{text-transform:uppercase;font-weight:900;letter-spacing:-.02em;font-family:"Arial Black","Segoe UI Black",system-ui,sans-serif}
header{border-bottom:3px solid var(--tx)}
.hero{background:var(--ac);color:var(--on);padding:clamp(50px,9vw,110px) 0}.hero h1{font-size:clamp(2.6rem,10vw,7.5rem);line-height:.95}.hero .lead{color:var(--on)}
.hero .btn{background:var(--bg);color:var(--tx);border:3px solid var(--tx);box-shadow:7px 7px 0 var(--tx)}
.btn{border:3px solid var(--tx);box-shadow:5px 5px 0 var(--tx);text-transform:uppercase;transition:transform .15s,box-shadow .15s}.btn:hover{transform:translate(3px,3px);box-shadow:2px 2px 0 var(--tx)}
.marquee{border-block:3px solid var(--tx);background:var(--tx);color:var(--bg)}
.posters{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr));gap:24px;list-style:none}
.posters .card{border:3px solid var(--tx);box-shadow:8px 8px 0 var(--ac);min-height:230px;display:flex;flex-direction:column}.posters .card em{font:900 3rem/1 "Arial Black",sans-serif;color:var(--ac);font-style:normal;margin-bottom:auto}.posters .card .price{color:var(--tx);font-size:1.4rem}
.board{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:24px}.board .pic{height:320px;border:3px solid var(--tx)}
.alt{border-block:3px solid var(--tx)}`,
    home:d => `<div class="hero"><div class="wrap"><h1 data-in>${esc(d.c.name)}</h1><p class="lead">${esc(d.c.tagline)}</p><a class="btn" href="${d.n.contact}">${d.L.cta}</a></div></div>
${marquee(d.services.map(s => s.t))}
<section id="services"><div class="wrap"><h2 data-in>${d.L.sections[d.c.type]}</h2><ul class="posters">${d.services.map((s, i) => card(s, 'data-in', `<em>${num(i)}</em>`)).join('\n')}</ul></div></section>
<section class="alt" id="about"><div class="wrap two"><div><h2 data-in>${d.L.about}</h2>${paras(d.c.about)}</div>${pic(d, d.shot(0), 'puzzle', 0, 'tall')}</div></section>
${d.gallery.length > 1 ? `<section id="gallery"><div class="wrap"><h2 data-in>${d.L.gallery}</h2><div class="board">${d.gallery.slice(1).map((g, i) => pic(d, g, 'puzzle', i + 1)).join('')}</div></div></section>` : ''}
${hoursBlock(d)}` },

  maison: { name:{ en:'Maison', fr:'Maison' }, desc:{ en:'Boutique luxury, shutter and concertina', fr:'Écrin boutique, volets et accordéon' }, theme:'atelier', art:'arches',
    css:`h1,h2,h3{font-family:"Didot","Bodoni 72","Playfair Display","Iowan Old Style",Georgia,serif;font-weight:400}h2,h1{letter-spacing:.02em}
.btn{background:transparent;color:var(--tx);border:1px solid var(--tx);border-radius:0;text-transform:uppercase;letter-spacing:.22em;font-size:.8rem;transition:background .4s,color .4s}.btn:hover{background:var(--tx);color:var(--bg);filter:none}
header nav a{text-transform:uppercase;letter-spacing:.2em;font-size:.76rem}.brand span{letter-spacing:.3em;text-transform:uppercase;font-weight:400;font-size:.92rem}
.hero{padding:0;display:grid;grid-template-columns:1fr 1fr;min-height:86vh;background:var(--bg)}.hero .txt{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:clamp(28px,6vw,90px)}.hero .pic{min-height:360px;height:100%}
.hero .lead{font-style:italic}.hero h1{font-size:clamp(2.6rem,5.5vw,5rem)}
section h2{text-align:center}section h2::after{content:"";display:block;width:54px;height:1px;background:var(--ac);margin:18px auto 0}
.menu-list{list-style:none;max-width:760px;margin-inline:auto}.menu-list li{padding:22px 0;text-align:center;border-bottom:1px solid var(--line)}.menu-list p{color:var(--mut);font-style:italic}.menu-list .price{color:var(--ac);letter-spacing:.12em}
.story{max-width:640px;margin-inline:auto;text-align:center}#hours ul{text-align:center}
.rail{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:0 20px 18px}.rail .pic{flex:0 0 min(420px,82vw);height:520px;scroll-snap-align:center}
@media (max-width:760px){.hero{grid-template-columns:1fr}}`,
    home:d => `<div class="hero"><div class="txt"><h1 data-in>${esc(d.c.name)}</h1><p class="lead">${esc(d.c.tagline)}</p><a class="btn" href="${d.n.contact}">${d.L.cta}</a></div>${pic(d, d.shot(0), 'shutter', 0)}</div>
<section class="alt" id="about"><div class="wrap story"><h2 data-in>${d.L.about}</h2>${paras(d.c.about)}</div></section>
<section id="services"><div class="wrap"><h2 data-in>${d.L.sections[d.c.type]}</h2><ul class="menu-list">${d.services.map(s => `<li data-in><h3>${esc(s.t)}</h3>${s.d ? `<p>${esc(s.d)}</p>` : ''}${s.p ? `<span class="price">${esc(s.p)}</span>` : ''}</li>`).join('')}</ul></div></section>
${d.gallery.length > 1 ? `<section class="alt" id="gallery"><h2 data-in>${d.L.gallery}</h2><div class="rail">${d.gallery.slice(1).map((g, i) => pic(d, g, 'concertina', i + 1)).join('')}</div></section>` : ''}
${hoursBlock(d)}` },

  radar: { name:{ en:'Radar', fr:'Radar' }, desc:{ en:'Cyber radar, slicing and flip cards', fr:'Radar cyber, tranches et cartes' }, theme:'neon', art:'radar',
    css:`h1{font-weight:200}.kicker,.price,.tag{font-family:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace}
body{background-image:linear-gradient(color-mix(in srgb,var(--tx) 5%,transparent) 1px,transparent 1px);background-size:100% 40px}
.hero{position:relative;overflow:hidden;min-height:84vh;display:flex;align-items:center;background:transparent}.hero .wrap{position:relative;z-index:1}
.sweep{position:absolute;right:-18vmin;top:50%;width:92vmin;height:92vmin;margin-top:-46vmin;border-radius:50%;border:1px solid var(--ac);background:repeating-radial-gradient(circle,transparent 0 9vmin,color-mix(in srgb,var(--ac) 30%,transparent) 9vmin calc(9vmin + 1px));opacity:.55}
.sweep::after{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(color-mix(in srgb,var(--ac) 60%,transparent),transparent 75deg);animation:rot 4.5s linear infinite}@keyframes rot{to{transform:rotate(360deg)}}
.kicker{color:var(--ac);letter-spacing:.3em;text-transform:uppercase;font-size:.75rem;margin-bottom:14px}.kicker::after{content:" _";animation:cur 1s steps(1) infinite}@keyframes cur{50%{opacity:0}}
.grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:14px;list-style:none;perspective:1200px}
.grid3 .card{background:linear-gradient(180deg,var(--bg2),var(--bg));border-top:2px solid var(--ac)}.grid3 .fx-wait{transform:rotateY(-80deg);transform-origin:0 50%}.grid3 .fx-wait.fx-in{transform:none}
.tag{color:var(--ac);font-size:.75rem}
.feed{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:14px}.feed .pic{height:300px;border:1px solid var(--line)}
@media (max-width:700px){.sweep{opacity:.28}}`,
    home:d => `<div class="hero"><div class="sweep" aria-hidden="true"></div><div class="wrap"><p class="kicker">${esc(d.c.city || d.c.name)}</p><h1 data-in>${esc(d.c.name)}</h1><p class="lead">${esc(d.c.tagline)}</p><a class="btn" href="${d.n.contact}">${d.L.cta}</a></div></div>
<section id="services"><div class="wrap"><h2 data-in>${d.L.sections[d.c.type]}</h2><ul class="grid3">${d.services.map((s, i) => card(s, 'data-in', `<span class="tag">[${num(i)}]</span>`)).join('\n')}</ul></div></section>
<section class="alt" id="about"><div class="wrap two"><div><h2 data-in>${d.L.about}</h2>${paras(d.c.about)}</div>${pic(d, d.shot(0), 'slices', 0, 'tall')}</div></section>
${d.gallery.length > 1 ? `<section id="gallery"><div class="wrap"><h2 data-in>${d.L.gallery}</h2><div class="feed">${d.gallery.slice(1).map((g, i) => pic(d, g, 'slices', i + 1)).join('')}</div></div></section>` : ''}
${hoursBlock(d)}` }
};

/* ---------------------------------------------------------------- adapted Start Bootstrap templates */
const light = { bg:'#ffffff', bg2:'#f8f9fa', tx:'#212529', mut:'#5c636a', line:'#dee2e6', dark:false };
const nav = (d, cls, extra) => `<nav class="navbar navbar-expand ${cls}" id="mainNav" aria-label="${d.L.menu}"><div class="container px-4 px-lg-5"><a class="navbar-brand" href="${d.base}${d.n.home}">${d.logo ? `<img class="brand-logo" src="${d.base}${d.logo}" alt=""> ` : ''}${esc(d.c.name)}</a><ul class="navbar-nav ms-auto ${extra || ''}">${[['home', d.L.home], ['contact', d.L.contact]].map(([k, t]) => `<li class="nav-item"><a class="nav-link${d.page === k ? ' active' : ''}" href="${d.base}${d.n[k]}">${t}</a></li>`).join('')}</ul></div></nav>`;
const legalLinks = d => `<a href="${d.base}${d.n.legal}">${d.L.legal}</a> · <a href="${d.base}${d.n.privacy}">${d.L.privacy}</a>`;
const foot = (d, cls) => `<footer class="footer ${cls}"><div class="container px-4 px-lg-5">© ${d.year} ${esc(d.c.name)} · ${legalLinks(d)}</div></footer>`;
const hoursRows = d => d.hours.map(h => `<p class="mb-1">${esc(h)}</p>`).join('');
const gal = (d, col, fx, cls) => d.gallery.length > 1 ? d.gallery.slice(1).map((g, i) => `<div class="${col}">${pic(d, g, fx, i + 1, cls)}</div>`).join('') : '';

const OPEN = {
  grayscale: { name:{ en:'Grayscale', fr:'Grayscale' }, desc:{ en:'Cinematic dark one-page', fr:'Une page sombre, cinématique' }, accent:'#64a19d', art:'waves', artBg:'#161616',
    css:`.masthead h1{background:none!important;-webkit-text-fill-color:#fff!important;color:#fff!important;font-size:clamp(2.2rem,7vw,6rem)!important;line-height:1.05!important;letter-spacing:.12em!important}.projects-section .featured-text{padding:1.2rem 1.5rem}.projects-section .col-lg-3{padding-inline:1.5rem}`,
    header:d => nav(d, 'navbar-light fixed-top'),
    footer:d => foot(d, 'bg-black small text-center text-white-50'),
    home:d => `<header class="masthead"><div class="container px-4 px-lg-5 d-flex h-100 align-items-center justify-content-center"><div class="text-center"><h1 class="mx-auto my-0 text-uppercase" data-in>${esc(d.c.name)}</h1><h2 class="text-white-50 mx-auto mt-2 mb-5">${esc(d.c.tagline)}</h2><a class="btn btn-primary" href="${d.n.contact}">${d.L.cta}</a></div></div></header>
<section class="about-section text-center" id="about"><div class="container px-4 px-lg-5"><div class="row gx-4 gx-lg-5 justify-content-center"><div class="col-lg-8"><h2 class="text-white mb-4" data-in>${d.L.about}</h2><div class="text-white-50">${paras(d.c.about)}</div></div></div><div class="pt-5">${pic(d, d.shot(0), 'explode', 0, 'wide')}</div></div></section>
<section class="projects-section bg-light" id="services"><div class="container px-4 px-lg-5"><h2 class="text-center mb-5" data-in>${d.L.sections[d.c.type]}</h2>${d.services.map(s => `<div class="row gx-0 mb-3 justify-content-center align-items-center" data-in><div class="col-lg-8"><div class="featured-text"><h4>${esc(s.t)}</h4><p class="text-black-50 mb-0">${esc(s.d)}</p></div></div><div class="col-lg-3 text-lg-end"><strong class="text-primary">${esc(s.p)}</strong></div></div>`).join('')}<div class="row gx-4">${gal(d, 'col-md-6 mb-4', 'explode', 'mid')}</div></div></section>
${d.hours.length ? `<section class="contact-section bg-black" id="hours"><div class="container px-4 px-lg-5"><div class="row justify-content-center"><div class="col-md-6"><div class="card py-4 h-100" data-in><div class="card-body text-center"><h4 class="text-uppercase m-0">${d.L.hours}</h4><hr class="my-4 mx-auto" /><div class="small text-black-50">${hoursRows(d)}</div></div></div></div></div></div></section>` : ''}` },

  creative: { name:{ en:'Creative', fr:'Creative' }, desc:{ en:'Bold hero, image wall', fr:'Grand visuel, mur d’images' }, accent:'#f4623a', art:'orbs', artBg:'#1c1310',
    header:d => nav(d, 'navbar-light fixed-top py-3'),
    footer:d => foot(d, 'bg-light py-5 text-center small text-muted'),
    home:d => `<header class="masthead"><div class="container px-4 px-lg-5 h-100"><div class="row gx-4 h-100 align-items-center justify-content-center text-center"><div class="col-lg-8 align-self-end"><h1 class="text-white font-weight-bold" data-in>${esc(d.c.name)}</h1><hr class="divider" /></div><div class="col-lg-8 align-self-baseline"><p class="text-white-75 mb-5">${esc(d.c.tagline)}</p><a class="btn btn-primary btn-xl" href="${d.n.contact}">${d.L.cta}</a></div></div></div></header>
<section class="page-section bg-primary" id="about"><div class="container px-4 px-lg-5"><div class="row justify-content-center"><div class="col-lg-8 text-center"><h2 class="text-white mt-0" data-in>${d.L.about}</h2><hr class="divider divider-light" /><div class="text-white-75">${paras(d.c.about)}</div></div></div></div></section>
<section class="page-section" id="services"><div class="container px-4 px-lg-5"><h2 class="text-center mt-0" data-in>${d.L.sections[d.c.type]}</h2><hr class="divider" /><div class="row gx-4 justify-content-center">${d.services.map((s, i) => `<div class="col-lg-3 col-md-6 text-center" data-in><div class="mt-5"><div class="mb-2 fs-1 text-primary">${num(i)}</div><h3 class="h4 mb-2">${esc(s.t)}</h3><p class="text-muted mb-0">${esc(s.d)}</p>${s.p ? `<p class="text-primary mt-2">${esc(s.p)}</p>` : ''}</div></div>`).join('')}</div></div></section>
<div id="gallery"><div class="container-fluid p-0"><div class="row g-0">${pic(d, d.shot(0), 'blinds', 0, 'wide col-12')}${gal(d, 'col-lg-4 col-sm-6', 'blinds', 'mid')}</div></div></div>
${d.hours.length ? `<section class="page-section bg-dark text-white" id="hours"><div class="container px-4 px-lg-5 text-center"><h2 class="mb-4" data-in>${d.L.hours}</h2>${hoursRows(d)}</div></section>` : ''}` },

  agency: { name:{ en:'Agency', fr:'Agency' }, desc:{ en:'Company page with portfolio', fr:'Page société avec réalisations' }, accent:'#ffc800', brightFill:true, art:'blocks', artBg:'#212529',
    header:d => nav(d, 'navbar-dark fixed-top', 'text-uppercase py-4 py-lg-0'),
    footer:d => foot(d, 'py-4 text-center small'),
    home:d => `<header class="masthead"><div class="container"><div class="masthead-subheading" data-in>${esc(d.c.tagline)}</div><h1 class="masthead-heading text-uppercase">${esc(d.c.name)}</h1><a class="btn btn-primary btn-xl text-uppercase" href="${d.n.contact}">${d.L.cta}</a></div></header>
<section class="page-section" id="services"><div class="container"><div class="text-center"><h2 class="section-heading text-uppercase" data-in>${d.L.sections[d.c.type]}</h2></div><div class="row text-center justify-content-center">${d.services.map((s, i) => `<div class="col-md-4 my-3" data-in><span class="dot">${num(i)}</span><h4 class="my-3">${esc(s.t)}</h4><p class="text-muted">${esc(s.d)}</p>${s.p ? `<p class="fw-bolder">${esc(s.p)}</p>` : ''}</div>`).join('')}</div></div></section>
<section class="page-section bg-light" id="gallery"><div class="container"><div class="text-center"><h2 class="section-heading text-uppercase" data-in>${d.L.gallery}</h2></div><div class="row justify-content-center">${[d.shot(0)].concat(d.gallery.slice(1)).map((g, i) => `<div class="col-lg-4 col-sm-6 mb-4"><div class="portfolio-item">${pic(d, g, 'puzzle', i, 'mid')}</div></div>`).join('')}</div></div></section>
<section class="page-section" id="about"><div class="container"><div class="row justify-content-center"><div class="col-lg-8 mx-auto text-center"><h2 class="section-heading text-uppercase" data-in>${d.L.about}</h2><div class="large text-muted">${paras(d.c.about)}</div></div></div></div></section>
${d.hours.length ? `<section class="page-section bg-light text-center" id="hours"><div class="container"><h2 class="section-heading text-uppercase" data-in>${d.L.hours}</h2>${hoursRows(d)}</div></section>` : ''}` },

  freelancer: { name:{ en:'Freelancer', fr:'Freelance' }, desc:{ en:'Portfolio for one person', fr:'Portfolio pour indépendant' }, accent:'#1abc9c', art:'arches', artBg:'#2c3e50',
    header:d => nav(d, 'bg-secondary navbar-dark text-uppercase fixed-top'),
    footer:d => `<footer class="footer text-center"><div class="container"><div class="row"><div class="col-lg-4 mb-5 mb-lg-0"><h4 class="text-uppercase mb-4">${d.L.address}</h4><p class="lead mb-0">${esc(d.c.city)}</p></div><div class="col-lg-4 mb-5 mb-lg-0"><h4 class="text-uppercase mb-4">${d.L.email}</h4><p class="lead mb-0">${esc(d.c.email)}</p></div><div class="col-lg-4"><h4 class="text-uppercase mb-4">© ${d.year}</h4><p class="lead mb-0">${legalLinks(d)}</p></div></div></div></footer>`,
    home:d => `<header class="masthead bg-primary text-white text-center"><div class="container d-flex align-items-center flex-column"><img class="masthead-avatar mb-5 avatar" src="${d.logo || 'assets/img/icon-512.png'}" alt=""><h1 class="masthead-heading text-uppercase mb-0" data-in>${esc(d.c.name)}</h1><div class="divider-custom divider-light"><div class="divider-custom-line"></div><div class="divider-custom-icon">∇</div><div class="divider-custom-line"></div></div><p class="masthead-subheading font-weight-light mb-0">${esc(d.c.tagline)}</p></div></header>
<section class="page-section portfolio" id="services"><div class="container"><h2 class="page-section-heading text-center text-uppercase text-secondary mb-0" data-in>${d.L.sections[d.c.type]}</h2><div class="divider-custom"><div class="divider-custom-line"></div><div class="divider-custom-icon">∇</div><div class="divider-custom-line"></div></div><div class="row justify-content-center">${d.services.map(s => `<div class="col-md-6 col-lg-4 mb-4" data-in data-tilt><div class="card h-100"><div class="card-body text-center"><h3 class="h4">${esc(s.t)}</h3><p class="text-muted">${esc(s.d)}</p><strong class="text-primary">${esc(s.p)}</strong></div></div></div>`).join('')}</div><div class="row justify-content-center">${[d.shot(0)].concat(d.gallery.slice(1)).map((g, i) => `<div class="col-md-6 col-lg-4 mb-4">${pic(d, g, 'shutter', i, 'mid')}</div>`).join('')}</div></div></section>
<section class="page-section bg-primary text-white mb-0" id="about"><div class="container"><h2 class="page-section-heading text-center text-uppercase text-white" data-in>${d.L.about}</h2><div class="divider-custom divider-light"><div class="divider-custom-line"></div><div class="divider-custom-icon">∇</div><div class="divider-custom-line"></div></div><div class="row justify-content-center"><div class="col-lg-8 lead">${paras(d.c.about)}</div></div></div></section>
${d.hours.length ? `<section class="page-section text-center" id="hours"><div class="container"><h2 class="text-uppercase" data-in>${d.L.hours}</h2>${hoursRows(d)}</div></section>` : ''}` },

  landing: { name:{ en:'Landing', fr:'Landing' }, desc:{ en:'Feature rows that convert', fr:'Rangées qui mènent au contact' }, accent:'#0d6efd', art:'orbs', artBg:'#0b1b33',
    header:d => nav(d, 'navbar-light bg-light static-top'),
    footer:d => foot(d, 'bg-light py-4 small text-muted'),
    home:d => `<header class="masthead"><div class="container position-relative"><div class="row justify-content-center"><div class="col-xl-7"><div class="text-center text-white"><h1 class="mb-4" data-in>${esc(d.c.name)}</h1><p class="lead mb-5">${esc(d.c.tagline)}</p><a class="btn btn-primary btn-lg" href="${d.n.contact}">${d.L.cta}</a></div></div></div></div></header>
<section class="features-icons bg-light text-center" id="services"><div class="container"><h2 class="mb-5" data-in>${d.L.sections[d.c.type]}</h2><div class="row justify-content-center">${d.services.map((s, i) => `<div class="col-lg-4" data-in><div class="features-icons-item mx-auto mb-5"><div class="features-icons-icon d-flex"><span class="m-auto text-primary">${num(i)}</span></div><h3>${esc(s.t)}</h3><p class="lead mb-0">${esc(s.d)}</p>${s.p ? `<p class="fw-bolder text-primary">${esc(s.p)}</p>` : ''}</div></div>`).join('')}</div></div></section>
<section class="showcase" id="about"><div class="container-fluid p-0"><div class="row g-0"><div class="col-lg-6 order-lg-2">${pic(d, d.shot(0), 'concertina', 0, 'full')}</div><div class="col-lg-6 order-lg-1 my-auto showcase-text"><h2 data-in>${d.L.about}</h2><div class="lead mb-0">${paras(d.c.about)}</div></div></div>${d.gallery.length > 1 ? `<div class="row g-0">${gal(d, 'col-lg-6', 'concertina', 'full')}</div>` : ''}</div></section>
${d.hours.length ? `<section class="testimonials text-center bg-light" id="hours"><div class="container"><h2 class="mb-4" data-in>${d.L.hours}</h2>${hoursRows(d)}</div></section>` : ''}
<section class="call-to-action text-white text-center" id="signup"><div class="container position-relative"><h2 class="mb-4">${esc(d.c.tagline)}</h2><a class="btn btn-primary btn-lg" href="${d.n.contact}">${d.L.cta}</a></div></section>` }
};

/* Rules the contact / legal / 404 pages need on top of a Bootstrap stylesheet. */
const bridge = (t, ac, fill) => `:root{--bg:${t.bg};--bg2:${t.bg2};--tx:${t.tx};--mut:${t.mut};--line:${t.line};--ac:${ac};--on:${C.onColor(ac)};--r:6px;--bs-primary:${ac}}
.wrap{width:min(1080px,100% - 40px);margin-inline:auto}.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:40px}
main>section.plainpage{padding:130px 0 80px;min-height:70vh}.legal{max-width:760px}.legal h2{font-size:1.3rem;margin:34px 0 10px}
dl dt{margin-top:16px}ul.plain{list-style:none;padding:0}form{display:grid;gap:14px}label{display:grid;gap:5px;font-weight:600}
input,textarea{font:inherit;padding:12px;border:1px solid var(--line);border-radius:var(--r);width:100%}.note{color:var(--mut);font-size:.9rem}.hp{position:absolute;left:-9999px}
.plainpage .btn{background:var(--ac);color:var(--on);border:0;padding:13px 24px}
.skip{position:absolute;left:-999px}.skip:focus{left:12px;top:12px;z-index:2000;background:var(--ac);color:var(--on);padding:8px 12px}
.brand-logo{height:34px;width:auto}.navbar .container{flex-wrap:wrap}.navbar-nav .nav-link{padding-inline:10px}
.pic{overflow:hidden}.pic.wide{height:min(64vh,520px)}.pic.mid{height:300px}.pic.full{height:100%;min-height:380px}
.dot{display:inline-flex;align-items:center;justify-content:center;width:96px;height:96px;border-radius:50%;font:700 1.6rem/1 system-ui}
img.avatar{width:13rem;height:13rem;object-fit:cover;border-radius:50%;border:6px solid #fff}
.divider-custom-icon{font-size:2rem;line-height:1}
footer a{color:inherit;text-decoration:underline}
header.masthead h1,header.masthead h2,header.masthead .masthead-subheading{overflow-wrap:break-word;max-width:100%}
.btn-primary{color:${C.onColor(fill)}!important}.dot{background:${fill};color:${C.onColor(fill)}}
@media (max-width:760px){header.masthead h1{font-size:clamp(1.7rem,8.4vw,3rem)!important;letter-spacing:.02em!important;line-height:1.15!important}header.masthead .container,header.masthead .container>div{min-width:0;max-width:100%}}
header.masthead{animation:pan 30s ease-in-out infinite alternate}@keyframes pan{from{background-position:30% 50%}to{background-position:70% 50%}}`;

const LIST = [...Object.entries(ORIGINAL).map(([id, t]) => Object.assign({ id, kind:'original' }, t)), ...Object.entries(OPEN).map(([id, t]) => Object.assign({ id, kind:'open' }, t))];
const get = id => LIST.find(t => t.id === id) || LIST[0];
root.WiBiTemplates = { LIST, get, art, bridge, MOTION_CSS, light };
})(typeof globalThis !== 'undefined' ? globalThis : this);
