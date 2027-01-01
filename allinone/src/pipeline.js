// The chain preview: one business brief goes through the seven bots that exist, each running its real engine.
import { run as marketRun, packFiles as marketFiles } from '../../mark3ter/src/engine.js';
import { run as proRun, packFiles as proFiles } from '../../proch3ck/src/engine.js';
import { audit, safeRelease, seal } from '../../gatekeep3r/src/engine.js';
import { reportHtml } from '../../gatekeep3r/src/report.js';
import { unzip, zip } from '../../gatekeep3r/src/zip.js';
import { run as devRun } from '../../xp3rt_dev/src/engine.js';
import { EXAMPLE } from '../../xp3rt_dev/src/brief.js';
import { webRunner } from '../../m3diaworkshop/src/web-runner.js';

const enc = new TextEncoder();
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'project';
const under = (dir, files) => files.map((f) => ({ path: `${dir}/${f.path}`, data: typeof f.data === 'string' ? enc.encode(f.data) : f.data }));

export const sample = (lang) => (lang === 'fr'
  ? { name: 'Atelier Rivet', trade: 'réparation de vélos', city: 'Grenoble', tagline: 'Votre vélo reparti le jour même', services: 'Révision complète | Freins, vitesses, roues | 69 €\nCrevaison | Chambre à air remplacée | 12 €', email: 'contact@example.com', color: '#1f4b99' }
  : { name: 'Atelier Rivet', trade: 'bike repair', city: 'Grenoble', tagline: 'Your bike back the same day', services: 'Full service | Brakes, gears, wheels | 69 €\nPuncture repair | Inner tube replaced | 12 €', email: 'contact@example.com', color: '#1f4b99' });

function siteConfig(b, lang) {
  return { type: 'local', siteLang: lang, template: 'maison', theme: 'atelier', accent: b.color, host: 'cloudflare', name: b.name, tagline: b.tagline,
    about: lang === 'fr' ? `${b.name}, ${b.trade} à ${b.city}. ${b.tagline}.` : `${b.name}, ${b.trade} in ${b.city}. ${b.tagline}.`,
    services: b.services, hours: lang === 'fr' ? 'Lundi – samedi : 9 h – 18 h' : 'Monday – Saturday: 9 am – 6 pm', email: b.email, phone: '04 00 00 00 00',
    address: lang === 'fr' ? '1 rue de l’Exemple' : '1 Example Street', zip: '38000', city: b.city, status: 'micro', owner: b.name, siren: '000000000', url: 'https://example.com', images: [] };
}

function poster(b) {
  const c = document.createElement('canvas'); c.width = 720; c.height = 720;
  const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 720, 720);
  grad.addColorStop(0, b.color); grad.addColorStop(1, '#05060a'); g.fillStyle = grad; g.fillRect(0, 0, 720, 720);
  g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2;
  for (let r = 90; r < 700; r += 55) { g.beginPath(); g.arc(610, 110, r, 0, 7); g.stroke(); }
  const text = (s, y, size, weight = 800) => { g.fillStyle = '#fff'; let n = size; do g.font = `${weight} ${n}px system-ui,sans-serif`; while (g.measureText(s).width > 640 && --n > 16); g.fillText(s, 40, y); };
  text(b.name, 420, 84); text(b.tagline, 495, 40, 500); text(`${b.trade} · ${b.city}`, 660, 30, 400);
  return new Promise((ok) => c.toBlob(async (blob) => ok(new Uint8Array(await blob.arrayBuffer())), 'image/png'));
}

const PREVIEW = `
const own = self.onmessage;
self.onmessage = async (e) => {
  const m = e.data;
  if (m.cmd !== 'preview') return own(e);
  try {
    await ready;
    const r = self.Voic3r.speak(null, m.text, m.opts);
    self.postMessage({ id: m.id, done: true, out: { wav: self.Voic3r.dsp.wav(r.samples), seconds: r.samples.length / r.sr } });
  } catch (err) { self.postMessage({ id: m.id, error: err.message }); }
};`;

function voiceJob(frame, text, lang) {
  const url = URL.createObjectURL(new Blob([frame.Voic3rWorker, PREVIEW], { type: 'text/javascript' })), w = new Worker(url);
  return new Promise((ok, fail) => {
    // A worker of its own: the voice the user cloned in the Voic3r tab is left untouched.
    w.onmessage = ({ data }) => { if (data.error) fail(new Error(data.error)); else if (data.done) ok(data.out); };
    w.onerror = (e) => fail(new Error(e.message || 'voice engine stopped'));
    w.postMessage({ cmd: 'dict', data: frame.Voic3rDict });
    // No recording in a preview run: the built-in synthetic voice speaks.
    w.postMessage({ id: 1, cmd: 'preview', text, opts: { lang } });
  }).finally(() => { w.terminate(); URL.revokeObjectURL(url); });
}

/* Each step returns { note, files?, media? }. `open(id)` gives the window of a bot, loaded on demand. */
export const STEPS = [
  { id: 'wibi', title: ['Build the website', 'Construire le site'], dir: '1-website', async run(ctx) {
    const frame = await ctx.open('wibi');
    const r = await frame.WiBi.build(siteConfig(ctx.brief, ctx.lang));
    const z = new Uint8Array(r.zip instanceof frame.Blob ? await r.zip.arrayBuffer() : r.zip);
    ctx.site = (await unzip(z)).files;
    return { note: [`${ctx.site.length} files written, quality score ${r.score}/100`, `${ctx.site.length} fichiers écrits, score qualité ${r.score}/100`], files: ctx.site };
  } },
  { id: 'voic3r', title: ['Give it a voice', 'Lui donner une voix'], dir: '2-voice', async run(ctx) {
    const frame = await ctx.open('voic3r');
    const out = await voiceJob(frame, `${ctx.brief.name}. ${ctx.brief.tagline}.`, ctx.lang);
    ctx.voice = new Uint8Array(out.wav);
    return { note: [`${out.seconds.toFixed(1)} s spoken with the built-in synthetic voice (clone yours in tab #2)`, `${out.seconds.toFixed(1)} s dites avec la voix de synthèse intégrée (clonez la vôtre dans l’onglet #2)`], files: [{ path: 'spot.wav', data: ctx.voice }], media: { tag: 'audio', type: 'audio/wav', data: ctx.voice } };
  } },
  { id: 'mark3ter', title: ['Write the marketing pack', 'Rédiger le pack marketing'], dir: '3-marketing', async run(ctx) {
    const b = ctx.brief, config = { line: `${b.name}, ${b.trade} à ${b.city}` };
    const res = await marketRun(config), files = marketFiles(res, config);
    return { note: [`${res.results.length} scripts: ${res.own} on your data, ${res.demo} labelled demonstrations`, `${res.results.length} scripts : ${res.own} sur vos données, ${res.demo} démonstrations signalées`], files };
  } },
  { id: 'proch3ck', title: ['Check the market', 'Étudier le marché'], dir: '4-market', async run(ctx) {
    if (!ctx.online) return { skip: true, note: ['Skipped: needs the live public register. Tick “go online” to include it.', 'Ignoré : nécessite le registre public en direct. Cochez « aller en ligne » pour l’inclure.'] };
    const b = ctx.brief, config = { line: `${b.name}, ${b.trade} à ${b.city}` };
    const res = await proRun(config);
    return { note: [`${res.s.count} competitors found around ${res.market.centre.name}`, `${res.s.count} concurrents trouvés autour de ${res.market.centre.name}`], files: proFiles(res, config) };
  } },
  { id: 'm3diaworkshop', title: ['Cut the promo clip', 'Monter le clip promo'], dir: '5-media', async run(ctx) {
    await ctx.assets('m3diaworkshop', ['core-js', 'core-wasm', 'font', 'presets']);
    const png = await poster(ctx.brief), runner = webRunner(), job = await runner.job();
    try {
      const inPng = await job.add({ data: png }, 'poster.png'), out = job.path('promo.mp4');
      const args = ['-y', '-loop', '1', '-framerate', '10', '-i', inPng];
      if (ctx.voice) args.push('-i', await job.add({ data: ctx.voice }, 'voice.wav'), '-af', 'apad=pad_dur=1', '-c:a', 'aac', '-b:a', '128k', '-shortest');
      else args.push('-t', '4');
      args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'stillimage', '-pix_fmt', 'yuv420p', out);
      const r = await job.exec(args, () => {});
      if (r.code) throw new Error(r.log.split('\n').filter(Boolean).slice(-2).join(' · '));
      const mp4 = await job.read(out);
      return { note: [`Poster and ${(mp4.length / 1024).toFixed(0)} KB promo video with sound`, `Affiche et vidéo promo sonore de ${(mp4.length / 1024).toFixed(0)} Ko`], files: [{ path: 'poster.png', data: png }, { path: 'promo.mp4', data: mp4 }], media: { tag: 'video', type: 'video/mp4', data: mp4 } };
    } finally { await job.close(); }
  } },
  { id: 'gatekeep3r', title: ['Audit and seal the site', 'Auditer et sceller le site'], dir: '6-security', async run(ctx) {
    if (!ctx.site) throw new Error('no website to audit (step #1 did not succeed)');
    const report = audit(ctx.site), safe = safeRelease(ctx.site, report), today = new Date().toISOString().slice(0, 10);
    const manifest = await seal(safe.files, today);
    const n = report.findings.length;
    return { note: [`${ctx.site.length} files audited, ${n} finding(s), safe release ${safe.blocked ? 'refused' : 'ready'} and sealed (SHA-256)`, `${ctx.site.length} fichiers audités, ${n} alerte(s), version sûre ${safe.blocked ? 'refusée' : 'prête'} et scellée (SHA-256)`],
      files: [{ path: 'audit.html', data: reportHtml(report, ctx.lang) }, { path: 'seal.json', data: JSON.stringify(manifest, null, 2) }, ...under('safe-release', safe.files)] };
  } },
  { id: 'xp3rt_dev', title: ['Write the Android and iOS app', 'Écrire l’application Android et iOS'], dir: '7-app', async run(ctx) {
    const b = ctx.brief;
    const services = b.services.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p[0]).map(([title, detail = '', price = '']) => ({ title, detail, price }));
    const res = await devRun({ ...EXAMPLE, lang: ctx.lang, appName: b.name.slice(0, 30), bundleId: `fr.${slug(b.name).replace(/-/g, '').replace(/^\d+/, '') || 'business'}.app`, company: b.name, sector: b.trade, email: b.email, color: b.color,
      goal: ctx.lang === 'fr' ? `Permettre aux clients de voir les services et de préparer une demande` : 'Let customers see services and prepare a request',
      shortDesc: b.tagline.slice(0, 78), description: `${b.name} — ${b.trade}, ${b.city}. ${b.tagline}.`, address: b.city, services: services.length ? services : EXAMPLE.services,
      privacyUrl: 'https://example.com/privacy', supportUrl: 'https://example.com/support', screens: undefined, faq: [], tasks: [] });
    if (!res.files.length) throw new Error(res.checks.filter((c) => c.level === 'stop').map((c) => c.text).join(' · ') || 'stopped');
    return { note: [`${res.files.length} files: Android and iOS projects, store sheets, How-To (${res.status === 'ready' ? 'ready' : 'your web page addresses still to add'})`, `${res.files.length} fichiers : projets Android et iOS, fiches stores, notice (${res.status === 'ready' ? 'prêt' : 'adresses de vos pages web à ajouter'})`], files: res.files };
  } },
];

export function bundle(ctx, rows) {
  const L = ctx.lang === 'fr' ? 1 : 0;
  const e = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const report = `<!DOCTYPE html><html lang="${ctx.lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MTbots pipeline — ${e(ctx.brief.name)}</title><style>body{font:15px/1.5 system-ui,sans-serif;background:#05060a;color:#eef2ff;max-width:800px;margin:auto;padding:24px}li{margin:10px 0}b{color:#2fd6ff}</style><h1>∇TLO MTbots — ${e(ctx.brief.name)}</h1><p>${L ? 'Aperçu de la chaîne : 7 bots sur 10. Les bots #8 à #10 ne sont pas encore construits.' : 'Pipeline preview: 7 bots out of 10. Bots #8 to #10 are not built yet.'}</p><ol>${rows.map((r) => `<li><b>#${r.n} ${e(r.name)}</b> — ${e(r.state)} — ${e(r.note)}</li>`).join('')}</ol></html>`;
  return zip([{ path: 'PIPELINE-REPORT.html', data: enc.encode(report) }, ...ctx.out]);
}

export { slug, under };
