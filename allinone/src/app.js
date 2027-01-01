import { BOTS, SOON } from './bots.js';
import { sky, intro } from './fx.js';
import { STEPS, sample, bundle, slug, under } from './pipeline.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const data = (id) => $(`#${id}`).textContent.trim();
const art = (id) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(data(id))}`;
const VERSION = document.documentElement.dataset.version || '1.0.0';
let lang = store.get('mtbots.lang') || (navigator.language?.startsWith('fr') ? 'fr' : 'en');
const T = (en, fr) => (lang === 'fr' ? fr : en);
const L = () => (lang === 'fr' ? 1 : 0);
const space = sky($('#sky'));

/* ---------- the bots, unpacked on demand and run as they are ---------- */
const pages = {}, frames = {};
async function page(id) {
  return (pages[id] ||= (async () => {
    const bin = atob(data(`bot-${id}`)), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  })());
}
// The Android app adds a "Save as" shim to this page; each bot frame needs the same one.
const shim = window.VTLOSave ? $$('head script').find((s) => s.textContent.includes('VTLOSave'))?.textContent : '';
// Every bot keeps its own language switch: start it in the hub's language.
const syncLang = () => { for (const [k, json] of [['wibi.lang', 1], ['voic3r.lang', 0], ['mark3ter.lang', 1], ['proch3ck.lang', 1], ['m3w.lang', 0], ['xp3rt.lang', 1]]) store.set(k, json ? JSON.stringify(lang) : lang); };

function open(id) {
  return (frames[id] ||= (async () => {
    syncLang();
    let html = await page(id);
    if (shim) html = html.replace(/<meta charset=[^>]*>/i, (m) => `${m}<script>${shim}<\/script>`);
    const f = document.createElement('iframe');
    f.title = BOTS.find((b) => b.id === id).name; f.dataset.bot = id; f.allow = 'microphone; clipboard-write'; f.hidden = true;
    const loaded = new Promise((ok) => { f.onload = ok; });
    // srcdoc keeps the bot on the hub's origin, also when the page is opened from a file.
    // The <base> keeps "#section" links inside the bot instead of reloading the hub in the frame.
    f.srcdoc = html.replace(/<meta charset=[^>]*>/i, (m) => `${m}<base href="about:srcdoc">`);
    $('#v-bot .frames').append(f);
    await loaded;
    const doc = f.contentDocument;
    if (doc.documentElement.lang && doc.documentElement.lang !== lang) doc.getElementById('lang')?.click();
    f.classList.add('ready');
    return f;
  })().catch((e) => { delete frames[id]; throw e; }));
}

/* ---------- home ---------- */
function home() {
  $('#v-hq').innerHTML = `<div class="wrap">
  <div class="hero"><img class="banner" src="${art(lang === 'fr' ? 'art-hq-fr' : 'art-hq')}" alt="∇TLO MTbots">
    <h1 class="glitch" data-x="ALL-IN-ONE">ALL-IN-ONE</h1>
    <p class="sub">${T('Seven working bots in a single offline page. Use any of them on its own, or send one business idea down the whole chain. Code only: no AI, no key, no fee.', 'Sept bots fonctionnels dans une seule page hors ligne. Utilisez-les un par un, ou envoyez une idée d’entreprise dans toute la chaîne. Du code uniquement : pas d’IA, pas de clé, pas d’abonnement.')}</p>
    <div class="ctas"><a class="btn hot" href="#pipeline">▶ ${T('Launch the pipeline preview', 'Lancer l’aperçu de la chaîne')}</a><a class="btn ghost" href="#wibi">${T('Start with bot #1', 'Commencer par le bot #1')}</a></div></div>
  <div class="stats">${[[7, T('bots ready', 'bots prêts')], [64, T('marketing scripts', 'scripts marketing')], [2, T('app platforms built', 'plateformes d’app')], [0, T('AI, keys, fees', 'IA, clés, frais')]].map(([n, l]) => `<div class="stat rv"><b data-n="${n}">0</b><span>${l}</span></div>`).join('')}</div>
  <div class="cards">${BOTS.map((b) => `<a class="card rv" href="#${b.id}" style="--c:${b.c}"><div class="in"><img class="art" src="${art(`art-${b.id}`)}" alt=""><h3><small>PRETRAINED#${b.n}</small>${b.name}</h3><p>${b.job[L()]}</p><ul>${b.tags.map((t) => `<li>${esc(t[L()])}</li>`).join('')}</ul><span class="go">${T('Open', 'Ouvrir')} →</span></div></a>`).join('')}</div>
  <h2 class="kicker" style="--ac:var(--rd);margin-top:34px">Rogue Squadron · ${T('still in the hangar', 'encore au hangar')}</h2>
  <div class="soon">${SOON.map((n) => `<a class="rv" href="#bot${n}"><b>#${n}</b>${T('Not built yet', 'Pas encore construit')}</a>`).join('')}</div>
  <footer>∇TLO MTbots · v${VERSION} · © VTLO · GPL-3.0<br>${T('Everything runs on your device. Only ProCh3ck goes online, to read the public business register.', 'Tout reste sur votre appareil. Seul ProCh3ck va en ligne, pour lire le registre public des entreprises.')}</footer></div>`;
  reveal($('#v-hq'));
}
function reveal(root) {
  const io = new IntersectionObserver((es) => es.forEach((x) => {
    if (!x.isIntersecting) return;
    x.target.classList.add('seen'); io.unobserve(x.target);
    const n = x.target.querySelector('[data-n]');
    if (n) { const to = +n.dataset.n; let i = 0; const tick = () => { n.textContent = Math.round(to * Math.min(1, ++i / 40)); if (i < 40) requestAnimationFrame(tick); }; tick(); }
  }), { threshold: 0.12 });
  $$('.rv', root).forEach((el) => io.observe(el));
}
// 3-D tilt and light that follows the pointer on the bot cards.
addEventListener('pointermove', (e) => {
  const c = e.target.closest?.('.card');
  $$('.card').forEach((x) => { if (x !== c) x.style.transform = ''; });
  if (!c || e.pointerType === 'touch') return;
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`);
  c.style.transform = `rotateY(${(x - 0.5) * 10}deg) rotateX(${(0.5 - y) * 10}deg) translateZ(14px)`;
}, { passive: true });
addEventListener('click', (e) => { const a = e.target.closest?.('a.card, .btn'); if (a) space.burst(e.clientX, e.clientY, a.style?.getPropertyValue('--c'), 46); });

/* ---------- one bot ---------- */
let current = null, sub = 'app';
async function bot(b) {
  current = b;
  const v = $('#v-bot');
  v.style.setProperty('--ac', b.c);
  $('.who', v).innerHTML = `#${b.n} ${b.name}<small>${b.role[L()]}</small>`;
  const [app, guide] = $$('.seg button', v);
  app.textContent = T('App', 'Appli'); guide.textContent = 'Guide';
  app.classList.toggle('on', sub === 'app'); guide.classList.toggle('on', sub === 'guide');
  $('.frames', v).hidden = sub !== 'app'; $('.guide', v).hidden = sub !== 'guide';
  $('.guide', v).innerHTML = data(`guide-${b.id}-${lang}`);
  $$('.frames iframe', v).forEach((f) => { f.hidden = f.dataset.bot !== b.id; });
  if (sub !== 'app') return;
  const load = $('.loading', v); load.hidden = false; $('span', load).textContent = T(`Waking ${b.name}…`, `Réveil de ${b.name}…`);
  try {
    const f = await open(b.id);
    if (current !== b) return;
    $$('.frames iframe', v).forEach((x) => { x.hidden = x !== f; });
    load.hidden = true;
  } catch (e) { $('span', load).textContent = `${b.name}: ${e.message}`; }
}
$$('#v-bot .seg button').forEach((x) => x.addEventListener('click', () => { sub = x.dataset.sub; bot(current); }));

/* ---------- pipeline ---------- */
let running = false, result = null;
function pipeline() {
  const v = $('#v-pipeline');
  if (running || v.dataset.lang === lang) return;
  v.dataset.lang = lang; result = null;
  const b = sample(lang);
  const field = (k, label, cls = '') => `<div class="${cls}"><label for="p-${k}">${label}</label><input id="p-${k}" name="${k}" value="${esc(b[k])}"></div>`;
  v.innerHTML = `<div class="pipe"><div class="kicker">Full pipeline · ${T('test preview', 'aperçu de test')}</div><h1>${T('One idea. Seven bots.', 'Une idée. Sept bots.')}</h1>
  <p class="mut">${T('Each step runs the bot’s real engine on the brief below. Bots #8 to #10 are not built yet, so this is a preview of the full chain.', 'Chaque étape fait tourner le vrai moteur du bot sur la fiche ci-dessous. Les bots #8 à #10 ne sont pas encore construits : c’est un aperçu de la chaîne complète.')}</p>
  <form class="brief">${field('name', T('Business name', 'Nom de l’entreprise'))}${field('trade', T('Trade', 'Métier'))}${field('city', T('City', 'Ville'))}${field('email', 'E-mail')}${field('tagline', T('Tagline', 'Accroche'), 'full')}
  <div class="full"><label for="p-services">${T('Services — name | detail | price, one per line', 'Services — nom | détail | prix, un par ligne')}</label><textarea id="p-services" name="services" rows="3">${esc(b.services)}</textarea></div>
  <div><label for="p-color">${T('Brand colour', 'Couleur de marque')}</label><input id="p-color" name="color" type="color" value="${b.color}"></div>
  <label class="chk full"><input type="checkbox" name="online"><span>${T('Go online for step #4 (reads the public French business register).', 'Aller en ligne pour l’étape n°4 (lit le registre public des entreprises françaises).')}</span></label></form>
  <div class="ctas"><button class="btn hot" id="go">▶ ${T('Launch', 'Lancer')}</button></div>
  <div class="meter"><i></i></div><pre class="term" aria-live="polite">$ mtbots --preview\n</pre>
  <ol class="chain">${STEPS.map((s, i) => { const x = BOTS[i]; return `<li class="node" data-i="${i}" style="--c:${x.c}"><div class="orb"><span>#${x.n}</span></div><div class="box"><b><span>${x.name} · ${s.title[L()]}</span><em>${T('waiting', 'en attente')}</em></b><p></p></div></li>`; }).join('')}
  ${SOON.map((n) => `<li class="node skip" style="--c:#ff3b4e"><div class="orb"><span>#${n}</span></div><div class="box"><b><span>Rogue Squadron</span><em>${T('not built yet', 'pas encore construit')}</em></b></div></li>`).join('')}</ol>
  <div class="done" hidden><button class="btn" id="dl">⬇ ${T('Download everything (.zip)', 'Tout télécharger (.zip)')}</button></div></div>`;
  $('#go', v).onclick = run;
  $('#dl', v).onclick = () => { if (!result) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([result.zip], { type: 'application/zip' })); a.download = result.name; document.body.append(a); a.click(); a.remove(); };
}

async function assets(id, ids) {
  if ($(`#${ids[0]}`)) return;
  const html = await page(id);
  for (const k of ids) {
    const from = html.indexOf(`id="${k}">`), s = document.createElement('script');
    if (from < 0) throw new Error(`missing asset ${k}`);
    s.type = 'application/octet-stream'; s.id = k; s.textContent = html.slice(from + k.length + 6, html.indexOf('</script>', from));
    document.body.append(s);
  }
}

async function run() {
  const v = $('#v-pipeline'), form = new FormData($('.brief', v)), brief = sample(lang);
  for (const k of Object.keys(brief)) brief[k] = String(form.get(k) || '').trim() || brief[k];
  const ctx = { brief, lang, online: form.has('online'), open: async (id) => (await open(id)).contentWindow, assets, out: [] };
  const go = $('#go', v), term = $('.term', v), meter = $('.meter i', v), nodes = $$('.node[data-i]', v), rows = [];
  const log = (s) => { term.textContent += `${s}\n`; term.scrollTop = term.scrollHeight; };
  running = true; go.disabled = true; $('.done', v).hidden = true; term.textContent = '$ mtbots --preview\n'; meter.style.width = '0';
  nodes.forEach((n) => { n.className = 'node'; $('em', n).textContent = T('waiting', 'en attente'); $('p', n).textContent = ''; $$('audio,video', n).forEach((m) => m.remove()); });
  for (const [i, step] of STEPS.entries()) {
    const n = nodes[i], x = BOTS[i], state = (cls, text) => { n.className = `node ${cls}`; $('em', n).textContent = text; };
    state('run', T('working…', 'en cours…')); log(`> #${x.n} ${x.name}: ${step.title[L()].toLowerCase()}…`); space.warp();
    n.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const t0 = performance.now();
    let row;
    try {
      await new Promise((r) => setTimeout(r, 350));
      const out = await step.run(ctx);
      const note = out.note[L()];
      if (out.files) ctx.out.push(...under(step.dir, out.files));
      $('p', n).textContent = note;
      if (out.media) { const m = document.createElement(out.media.tag); m.controls = true; m.src = URL.createObjectURL(new Blob([out.media.data], { type: out.media.type })); $('.box', n).append(m); }
      row = { n: x.n, name: x.name, note, state: out.skip ? T('skipped', 'ignoré') : T('done', 'terminé') };
      state(out.skip ? 'skip' : 'ok', `${row.state}${out.skip ? '' : ` · ${((performance.now() - t0) / 1000).toFixed(1)} s`}`);
      if (!out.skip) { const r = $('.orb', n).getBoundingClientRect(); space.burst(r.left + 31, r.top + 28, x.c); }
    } catch (e) {
      const note = String(e?.errors ? e.errors.map((q) => `${q.field} (${q.code})`).join(', ') : e?.message || e).slice(0, 240);
      row = { n: x.n, name: x.name, note, state: T('failed', 'échec') };
      $('p', n).textContent = note; state('fail', row.state);
    }
    rows.push(row); log(`  ${row.state}: ${row.note}`);
    meter.style.width = `${((i + 1) / STEPS.length) * 100}%`;
  }
  const ok = rows.filter((r) => r.state === T('done', 'terminé')).length;
  result = { zip: bundle(ctx, rows), name: `mtbots-${slug(brief.name)}.zip` };
  log(T(`$ chain finished: ${ok}/7 bots delivered, ${ctx.out.length} files`, `$ chaîne terminée : ${ok}/7 bots ont livré, ${ctx.out.length} fichiers`));
  $('.done', v).hidden = false; go.disabled = false; running = false;
  for (let k = 0; k < 6; k++) setTimeout(() => space.burst(Math.random() * innerWidth, Math.random() * innerHeight * 0.6, null, 60), k * 160);
}

/* ---------- routing ---------- */
function route() {
  const key = location.hash.slice(1) || 'hq';
  const b = BOTS.find((x) => x.id === key), soon = /^bot(8|9|10)$/.exec(key);
  const view = b ? 'bot' : soon ? 'locked' : key === 'pipeline' ? 'pipeline' : 'hq';
  $('#urlhash').textContent = `#${key}`;
  $$('.view').forEach((v) => v.classList.toggle('on', v.id === `v-${view}`));
  $$('#tabs a').forEach((a) => { const on = a.hash === `#${key}`; a.classList.toggle('on', on); if (on) { const t = $('#tabs'); t.scrollTo({ left: a.offsetLeft - t.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' }); } });
  document.documentElement.style.setProperty('--head', `${$('.chrome').offsetHeight}px`);
  space.pause(view === 'bot'); space.warp();
  current = null;
  if (b) { sub = 'app'; bot(b); }
  if (soon) $('#v-locked').innerHTML = `<div class="locked"><b>#${soon[1]}</b><h2>${T('Not built yet', 'Pas encore construit')}</h2><p class="mut">${T('This Rogue Squadron seat is still empty. The chain grows when the bot lands.', 'Cette place de la Rogue Squadron est encore libre. La chaîne grandira à son arrivée.')}</p><p><a class="btn ghost" href="#hq">${T('Back to HQ', 'Retour au QG')}</a></p></div>`;
  if (view === 'pipeline') pipeline();
  scrollTo(0, 0);
}

function shell() {
  document.documentElement.lang = lang;
  $('#lang').textContent = lang === 'fr' ? 'EN' : 'FR';
  $('#tabs').innerHTML = [['hq', 'HQ', '#ffffff'], ...BOTS.map((b) => [b.id, `#${b.n} ${b.name}`, b.c]), ...SOON.map((n) => [`bot${n}`, `#${n}`, '#ff3b4e', 'lock']), ['pipeline', '▶ Pipeline', '#ff3dd0']]
    .map(([h, label, c, cls = '']) => `<a class="${cls}" href="#${h}" style="--c:${c}"><i></i>${label}</a>`).join('');
  home();
}

$('#lang').onclick = () => {
  if (running) return;
  lang = lang === 'fr' ? 'en' : 'fr'; store.set('mtbots.lang', lang); syncLang();
  // Bots already open keep what they hold: their own switch follows.
  $$('#v-bot iframe').forEach((f) => { const d = f.contentDocument; if (d.documentElement.lang !== lang) d.getElementById('lang')?.click(); });
  shell(); route();
};
const play = () => { $('#intro img').src = art('art-hq'); $('#intro p').textContent = 'ALL-IN-ONE'; intro($('#intro'), () => {}); };
$('#replay').onclick = play;
addEventListener('hashchange', route);
shell(); route();
if (!location.hash) play();
