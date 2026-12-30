// Xp3rt_Dev orchestrator: one lead, eight coded roles, run in order with a gate after each. No AI, no network.
import { normalize, MODULES } from './brief.js';
import { preflight, count, CHECKED } from './rules.js';
import { rgb, inkOn, contrast, initials, mark } from './icon.js';
import { androidProject } from './android.js';
import { iosProject } from './ios.js';
import { listingFiles, howTo, ciWorkflow } from './listing.js';
import { zip, bytes } from './zip.js';
import { audit } from '../../gatekeep3r/src/engine.js';

export const VERSION = '1.1.0';
export const ROLES = [
  ['lead', 'Product lead', 'Chef de produit'], ['design', 'Designer', 'Designer'], ['architect', 'Architect', 'Architecte'],
  ['android', 'Android engineer', 'Ingénieur Android'], ['ios', 'iOS engineer', 'Ingénieur iOS'], ['qa', 'QA and store review', 'QA et revue store'],
  ['security', 'Security (GateKeep3r engine)', 'Sécurité (moteur GateKeep3r)'], ['release', 'Release manager', 'Responsable de livraison'],
];

export function plan(brief) {
  const b = normalize(brief), fr = b.lang === 'fr';
  const item = (priority, en, f) => ({ priority, text: fr ? f : en });
  const backlog = [item('must', 'Home screen with your offer', 'Accueil avec votre offre'), item('must', 'Contact, privacy and policy link', 'Contact, confidentialité et lien vers la politique')];
  for (const m of Object.keys(MODULES)) backlog.push(item(b.modules.includes(m) ? (m === 'faq' ? 'should' : 'must') : 'wont', ...MODULES[m]));
  for (const s of b.screens) backlog.push(item('must', `Own screen: ${s.title} (${s.fields.length} fields)`, `Écran à vous : ${s.title} (${s.fields.length} champs)`));
  for (const c of b.custom) backlog.push(item('should', `Own code: ${c.title}`, `Votre code : ${c.title}`));
  backlog.push(item('wont', 'Accounts, payments, ads, tracking (bigger store obligations)', 'Comptes, paiements, publicité, suivi (obligations store plus lourdes)'));
  return { brief: b, backlog };
}

export const architecture = (b) => [
  '# Architecture', '', `App: ${b.appName} · ${b.bundleId} · ${b.version} (${b.build})`, `Goal: ${b.goal || '-'}`, '',
  '## Decisions',
  '- Native on each platform (Kotlin + Jetpack Compose, SwiftUI): no web wrapper, no third-party library.',
  '- Content lives in one file per platform (Content.kt, Content.swift): edit it, raise the build number, rebuild.',
  '- Rules of the screens live in Logic.kt and Logic.swift and are unit tested.',
  '- No server, no account, no tracking: everything typed is stored on the phone.',
  ...(b.screens.length ? ['- Android own screens: rules in Records.kt (unit tested), one CSV file per screen written atomically, export and import through the system file picker.'] : []),
  ...(b.custom.length ? ['- Android own code: each block is in its own package (custom1, custom2…). Remove a block in Xp3rt_Dev and generate again to take it out.'] : []),
  '- Android: no permission requested. iOS: privacy manifest, no permission requested.', '',
].join('\n');

export async function graphics(b) {
  const color = rgb(b.color), ink = inkOn(color), text = initials(b.appName), files = [];
  if (b.platforms.includes('android')) {
    files.push({ path: 'store/graphics/play-icon-512.png', data: await mark({ w: 512, h: 512, text, ink, unit: text.length > 1 ? 32 : 50, bg: color, rgba: true }) });
    files.push({ path: 'store/graphics/feature-graphic-1024x500.png', data: await mark({ w: 1024, h: 500, text, ink, unit: 34, bg: color }) });
  }
  if (b.platforms.includes('ios')) files.push({ path: 'store/graphics/appstore-icon-1024.png', data: await mark({ w: 1024, h: 1024, text, ink, unit: text.length > 1 ? 64 : 100, bg: color }) });
  return files;
}

export async function run(raw, opts = {}) {
  const today = opts.today || new Date().toISOString().slice(0, 10);
  const log = [], step = async (id, fn) => { const note = await fn(); log.push({ id, note }); opts.onStep?.(id, note); };
  let b, backlog, checks, files = [], projects = [], security;
  const t = (en, fr) => (b?.lang === 'fr' ? fr : en);

  await step('lead', () => { ({ brief: b, backlog } = plan(raw)); return t(`${backlog.filter((i) => i.priority !== 'wont').length} items in scope`, `${backlog.filter((i) => i.priority !== 'wont').length} éléments au périmètre`); });
  checks = preflight(b, today);
  if (b.custom.length && !opts.acceptCustom) checks.push({ level: 'stop', store: 'android', id: 'own-code-consent', text: t('Own code: read what it does, then accept it (box in the Plan tab, or --accept-custom-code)', 'Votre code : lisez ce qu’il fait puis acceptez-le (case dans l’onglet Cadrer, ou --accept-custom-code)'), source: null });
  if (checks.some((c) => c.level === 'stop')) return { ok: false, status: 'stop', brief: b, backlog, checks, counts: count(checks), log, files: [] };

  await step('design', async () => { files.push(...(await graphics(b))); const ratio = contrast(rgb(b.color), inkOn(rgb(b.color))).toFixed(1); return t(`Icon "${initials(b.appName)}", contrast ${ratio}:1`, `Icône « ${initials(b.appName)} », contraste ${ratio}:1`); });
  await step('architect', () => { files.push({ path: 'ARCHITECTURE.md', data: architecture(b) }, { path: 'BACKLOG.md', data: `# Backlog (MoSCoW)\n\n${backlog.map((i) => `- **${i.priority}**: ${i.text}`).join('\n')}\n` }); return t('Native, offline, no third-party code', 'Natif, hors ligne, sans code tiers'); });
  for (const [id, name, make] of [['android', 'android', androidProject], ['ios', 'ios', iosProject]]) {
    await step(id, async () => {
      if (!b.platforms.includes(id)) return t('Not selected', 'Non choisi');
      const made = (await make(b)).map((f) => ({ ...f, path: `${name}/${f.path}` }));
      projects.push(...made);
      return t(`${made.length} files written, unit tests included`, `${made.length} fichiers écrits, tests unitaires inclus`);
    });
  }
  await step('qa', () => { const c = count(checks); return t(`${c.ok} rules met, ${c.hold} to fix, ${c.warn} risks, ${c.todo} for you`, `${c.ok} règles tenues, ${c.hold} à corriger, ${c.warn} risques, ${c.todo} pour vous`); });
  await step('security', () => {
    const report = audit(projects.map((f) => ({ path: f.path, data: bytes(f.data) })), { today, root: 'none/' });
    security = report.findings.filter((f) => ['critical', 'high'].includes(f.severity));
    for (const f of security) checks.push({ level: 'hold', store: 'both', id: 'security', text: `GateKeep3r: ${f.rule} in ${f.file}:${f.line}`, source: null });
    return t(`${projects.length} project files audited, ${security.length} serious finding(s)`, `${projects.length} fichiers audités, ${security.length} alerte(s) sérieuse(s)`);
  });
  const counts = count(checks), status = counts.hold ? 'hold' : 'ready';
  await step('release', () => {
    files.push(...projects, ...listingFiles(b, today));
    files.push({ path: '.github/workflows/build.yml', data: ciWorkflow(b) });
    files.push({ path: b.lang === 'fr' ? 'A-LIRE-FINALISER.md' : 'HOW-TO-FINALIZE.md', data: howTo(b, checks, today) });
    files.push({ path: 'xp3rt.brief.json', data: `${JSON.stringify(b, null, 2)}\n` });
    return status === 'ready' ? t('Pack ready for your tests', 'Dossier prêt pour vos tests') : t(`Pack built, ${counts.hold} point(s) to fix before submitting`, `Dossier construit, ${counts.hold} point(s) à corriger avant l’envoi`);
  });
  const slug = b.appName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app';
  const name = `${slug}-${b.version}`;
  return { ok: true, status, brief: b, backlog, checks, counts, log, files, name, rules: CHECKED, pack: () => zip(files.map((f) => ({ ...f, path: `${name}/${f.path}` }))) };
}
