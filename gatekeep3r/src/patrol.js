// A patrol: audit, compare with the last seal, rehearse the safe release, seal again, report.
import { audit, safeRelease, seal, verify, VERSION } from './engine.js';
import { RULES, STATIONS } from './rules.js';
import { esc, WORDS } from './report.js';

// Degrees from worst to best. Low and info findings do not raise the alarm.
export const DEGREES = [
  ['danger', 'DANGEROUS', 'DANGEREUX', '#ff3b30'],
  ['alert', 'HIGH ALERT', 'ALERTE', '#ff6a1f'],
  ['watch', 'WATCH', 'À SURVEILLER', '#ffab00'],
  ['secured', 'SECURED · NOTHING TO REPORT', 'SÉCURISÉ · RIEN À SIGNALER', '#17d877'],
];
export const levelOf = (c) => (c.critical ? 'danger' : c.high ? 'alert' : c.medium ? 'watch' : 'secured');

export async function runPatrol(files, { previous = null, now = new Date(), trigger = 'switch', source = 'snapshot', name = '', skipped = 0 } = {}) {
  if (!files.length) throw new Error('nothing to patrol');
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const report = audit(files, { today: day });
  const release = safeRelease(files, report);
  const changes = previous?.seal && previous.name === name ? await verify(files, previous.seal) : null;
  return {
    version: VERSION, at: now.toISOString(), day, trigger, source, name, skipped,
    level: levelOf(report.counts), report, changes, since: changes ? previous.at : null,
    release: { blocked: release.blocked, files: release.files.length, left: release.left.length },
    seal: await seal(files, day),
  };
}

const CHECKS = {
  secrets: ['Private keys, service keys, session tokens and passwords written in text files. Values are masked.', 'Clés privées, clés de services, jetons de session et mots de passe écrits dans les fichiers texte. Les valeurs sont masquées.'],
  private: ['Private files in the public folder, e-mail and phone lists, IBAN and card numbers.', 'Fichiers privés dans le dossier public, listes d’adresses et de téléphones, IBAN et numéros de carte.'],
  web: ['Unsecured http, password forms, outside scripts without integrity, CSP, response headers, security.txt, open CORS.', 'http non sécurisé, formulaires à mot de passe, scripts externes sans intégrité, CSP, en-têtes, security.txt, CORS ouvert.'],
  code: ['Text run as code, variable HTML, messages without origin check, stored tokens, joined queries and commands, source maps.', 'Texte exécuté comme du code, HTML variable, messages sans contrôle d’origine, jetons stockés, requêtes et commandes concaténées, source maps.'],
  supply: ['Unfixed package versions, missing lock file, install scripts, risky CI settings.', 'Versions de paquets non fixées, verrou manquant, scripts d’installation, réglages CI risqués.'],
  media: ['GPS position and hidden details in pictures and clips.', 'Position GPS et détails cachés dans les photos et vidéos.'],
};

const L = {
  en: { scale: 'Alert degrees', last: 'Latest patrol', suspects: 'Suspects', none: 'No suspect finding', files: 'files', trigger: { switch: 'started by you', schedule: 'daily schedule', command: 'command line' }, disk: 'read from the folder', snapshot: 'copy loaded in the page: later changes on disk are not seen', checked: 'What was checked, what came out', what: 'Checked', result: 'Result', clear: 'Nothing flagged.', changes: 'Changes since the previous patrol', first: 'No previous patrol of this source to compare with.', same: 'No file changed.', changed: 'changed', added: 'added', removed: 'removed', release: 'Safe release rehearsal', blocked: 'Refused: critical or high findings remain in what would go online.', ready: 'Possible', kept: 'files kept', out: 'left out', unread: 'file(s) not read (too large or skipped)', limit: 'Automatic checks only: “secured” means these checks found nothing above low, not that no risk exists.', more: 'more' },
  fr: { scale: 'Degrés d’alerte', last: 'Dernière patrouille', suspects: 'Suspects', none: 'Aucun point suspect', files: 'fichiers', trigger: { switch: 'lancée par vous', schedule: 'planification quotidienne', command: 'ligne de commande' }, disk: 'lu dans le dossier', snapshot: 'copie chargée dans la page : les changements ultérieurs sur le disque ne sont pas vus', checked: 'Ce qui a été contrôlé, ce qui en ressort', what: 'Contrôlé', result: 'Résultat', clear: 'Rien relevé.', changes: 'Changements depuis la patrouille précédente', first: 'Aucune patrouille précédente de cette source à comparer.', same: 'Aucun fichier modifié.', changed: 'modifiés', added: 'ajoutés', removed: 'retirés', release: 'Répétition de la version sûre', blocked: 'Refusée : des points critiques ou élevés restent dans ce qui partirait en ligne.', ready: 'Possible', kept: 'fichiers gardés', out: 'écartés', unread: 'fichier(s) non lu(s) (trop gros ou écartés)', limit: 'Contrôles automatiques uniquement : « sécurisé » veut dire que rien au-dessus de faible n’a été relevé, pas qu’aucun risque n’existe.', more: 'autres' },
};

export function patrolBody(rec, lang = 'en') {
  const i = lang === 'fr' ? 1 : 0, t = L[lang], r = rec.report;
  const now = DEGREES.findIndex((d) => d[0] === rec.level), degree = DEGREES[now];
  const ok = rec.level === 'secured';
  const when = new Date(rec.at).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  const unread = r.unread + rec.skipped;
  const suspects = r.findings.filter((f) => ['critical', 'high', 'medium'].includes(f.severity));
  const chips = suspects.slice(0, 5).map((f) => `<li class="s-${f.severity}"><b>${esc(WORDS[lang][f.severity])}</b> ${esc(RULES[f.rule][2 + i * 2])}<code>${esc(f.file || r.root || '.')}${f.line ? `:${f.line}` : ''}</code></li>`).join('');
  // A secured patrol shows green only: no red or orange lamp, step or turning point.
  const steps = DEGREES.map((d, n) => `<li class="${n === now ? 'on' : ''}" style="--c:${ok ? DEGREES[3][3] : d[3]};--h:${4 - n}"><span></span>${esc(d[1 + i])}</li>`).join('');
  const stations = STATIONS.map((s) => {
    const found = r.findings.filter((f) => f.station === s[0]);
    const out = found.length ? `<ul>${found.map((f) => `<li><b>${esc(WORDS[lang][f.severity])}</b> ${esc(RULES[f.rule][2 + i * 2])} — <code>${esc(f.file || r.root || '.')}${f.line ? `:${f.line}` : ''}${f.proof ? ` · ${esc(f.proof)}` : ''}</code><br>${esc(RULES[f.rule][3 + i * 2])}</li>`).join('')}</ul>` : `<p>${t.clear}</p>`;
    return `<section><h4>${esc(s[1 + i])}</h4><p><em>${t.what} :</em> ${esc(CHECKS[s[0]][i])}</p><p><em>${t.result} :</em></p>${out}</section>`;
  }).join('');
  const c = rec.changes;
  const changes = !c ? t.first : c.intact ? t.same : ['changed', 'added', 'removed'].filter((k) => c[k].length).map((k) => `${c[k].length} ${t[k]} : ${c[k].slice(0, 12).map(esc).join(', ')}${c[k].length > 12 ? ` +${c[k].length - 12}` : ''}`).join('<br>');
  return `<article class="patrol lv-${rec.level}">
<h2 class="ptitle">MTBots GateKeep3r</h2>
<div class="rect">
  <div class="lamps" role="img" aria-label="${esc(degree[1 + i])}"><i class="lamp a"></i><i class="lamp b"></i><i class="lamp c"></i></div>
  <p class="degree">${esc(degree[1 + i])}</p>
  <p class="sum">${t.last} : ${esc(when)} · ${t.trigger[rec.trigger]} · ${r.files} ${r.files === 1 ? t.files.slice(0, -1) : t.files}${r.bots.length ? ` · ${esc(r.bots.join(' + '))}` : ''} · ${Object.entries(r.counts).filter(([, n]) => n).map(([k, n]) => `${n} ${WORDS[lang][k]}`).join(', ') || t.none}${unread ? `<br>⚠ ${unread} ${t.unread}` : ''}</p>
  <ol class="scale" aria-label="${t.scale}">${steps}</ol>
  <h3>${t.suspects}</h3>
  <ul class="suspects">${chips || `<li class="s-ok">${t.none}</li>`}${suspects.length > 5 ? `<li>+${suspects.length - 5} ${t.more}</li>` : ''}</ul>
</div>
<div class="detail">
  <h3>${t.checked}</h3>
  <p>${esc(rec.name || '—')} · ${t[rec.source]}</p>
  ${stations}
  <section><h4>${t.changes}</h4><p>${changes}</p></section>
  <section><h4>${t.release}</h4><p>${rec.release.blocked ? t.blocked : `${t.ready} : ${rec.release.files} ${t.kept}, ${rec.release.left} ${t.out}.`}</p></section>
  <p class="limit">${t.limit}</p>
</div></article>`;
}

// Lamp cycle of 5 s: three red-to-green sweeps in the first 3 s, then the verdict lamp holds.
// Each lamp flashes about once a second, well under the three-per-second safety threshold.
const sweep = (name, from, width, hold) => {
  const on = 'opacity:1', off = 'opacity:.12', k = [];
  for (let n = 0; n < 3; n++) { const a = n * 20 + from, b = a + width - 0.1; k.push(`${a}%,${b.toFixed(1)}%{${on}}`, `${(b + 0.1).toFixed(1)}%{${off}}`); if (a > 0) k.push(`${(a - 0.1).toFixed(1)}%{${off}}`); }
  k.push(`59.9%{${off}}`, `60%,100%{${hold ? on : off}}`);
  return `@keyframes ${name}{${k.join('')}}`;
};

export const PATROL_CSS = `
.patrol{color:#0b1736}.ptitle{font-family:"Arial Narrow","Archivo Narrow","Liberation Sans Narrow","Roboto Condensed",sans-serif-condensed,Arial,sans-serif;font-weight:900;font-stretch:condensed;font-size:clamp(30px,8vw,54px);color:#000;text-align:center;margin:8px 0;-webkit-text-stroke:.5px #000}
.rect{position:relative;background:#0c1122;color:#fff;border-radius:18px;border:3px solid var(--v);padding:18px;text-align:center;overflow:hidden;animation:frame 5s ease-in-out infinite}
@keyframes frame{0%,100%{box-shadow:0 0 6px var(--v)}60%{box-shadow:0 0 26px var(--v)}}
.lv-danger{--v:#ff3b30}.lv-alert{--v:#ff6a1f}.lv-watch{--v:#ffab00}.lv-secured{--v:#17d877}
.lamps{display:flex;justify-content:center;gap:clamp(14px,5vw,44px);padding:8px 0}
.lamp{--c:#17d877;position:relative;width:clamp(62px,18vw,96px);aspect-ratio:1;border-radius:50%;border:5px solid #2b3240;background:#161c2e;overflow:hidden}
.lamp::before,.lamp::after{content:"";position:absolute;inset:0;border-radius:50%;opacity:.12}
.lamp::before{background:radial-gradient(circle,#fff 0 6%,var(--c) 30%,var(--c) 100%)}
.lamp::after{background:conic-gradient(from 0deg,#fffc,#fff0 55deg 180deg,#fffc 180deg,#fff0 235deg);animation:gyro 1.25s linear infinite}
@keyframes gyro{to{rotate:360deg}}
.lv-danger .a,.lv-alert .a{--c:#ff3b30}.lv-danger .b,.lv-alert .b,.lv-watch .b{--c:#ffab00}.lv-watch .a{--c:#2b3240}
.lv-danger .a::before,.lv-danger .a::after,.lv-alert .a::before,.lv-alert .a::after{animation:r-hold 5s linear infinite}
.lv-danger .b::before,.lv-danger .b::after,.lv-alert .b::before,.lv-alert .b::after{animation:o 5s linear infinite}
.lv-danger .c::before,.lv-danger .c::after,.lv-alert .c::before,.lv-alert .c::after{animation:g 5s linear infinite}
.lv-watch .b::before,.lv-watch .b::after{animation:wo 5s linear infinite}.lv-watch .c::before,.lv-watch .c::after{animation:wg 5s linear infinite}
.lv-secured .lamp::before,.lv-secured .lamp::after{animation:ok 5s linear infinite}
.lv-danger .lamp::after,.lv-alert .lamp::after{animation:r-hold 5s linear infinite,gyro 1.25s linear infinite}
.lv-danger .b::after,.lv-alert .b::after{animation:o 5s linear infinite,gyro 1.25s linear infinite}.lv-danger .c::after,.lv-alert .c::after{animation:g 5s linear infinite,gyro 1.25s linear infinite}
.lv-watch .b::after{animation:wo 5s linear infinite,gyro 1.25s linear infinite}.lv-watch .c::after{animation:wg 5s linear infinite,gyro 1.25s linear infinite}.lv-watch .a::before,.lv-watch .a::after{animation:none;opacity:.12}
.lv-secured .lamp::after{animation:ok 5s linear infinite,gyro 1.25s linear infinite}
${sweep('r-hold', 0, 6.6, true)}${sweep('o', 6.6, 6.6, false)}${sweep('g', 13.3, 6.6, false)}${sweep('wo', 0, 10, true)}${sweep('wg', 10, 10, false)}${sweep('ok', 0, 10, true)}
.degree{font-size:clamp(18px,5vw,28px);font-weight:900;color:var(--v);margin:6px 0}.sum{font-size:13px;margin:4px 0;color:#dfe6f5}
.scale{display:flex;align-items:flex-end;gap:5px;list-style:none;padding:0;margin:12px 0}.scale li{flex:1;font-size:10px;font-weight:700;opacity:.5;min-width:0;overflow-wrap:break-word}.scale span{display:block;height:calc(var(--h) * 9px);background:var(--c);border-radius:4px 4px 0 0;margin-bottom:4px}.scale .on{opacity:1}.scale .on span{box-shadow:0 0 0 2px #fff}
.rect h3{margin:8px 0 4px;font-size:14px;letter-spacing:3px;text-transform:uppercase}.suspects{list-style:none;padding:0;margin:0;text-align:left}
.suspects li{border-left:8px solid #8b97ab;background:#161c2e;border-radius:8px;padding:6px 10px;margin:6px 0;font-size:13px}.suspects code{display:block;word-break:break-all;color:#aeb9d3}
.suspects .s-critical{border-color:#ff3b30;animation:hl 2.5s ease-in-out infinite}.suspects .s-high{border-color:#ff6a1f;animation:hl 2.5s ease-in-out infinite}.suspects .s-medium{border-color:#ffab00}.suspects .s-ok{border-color:#17d877;text-align:center}
@keyframes hl{50%{background:#3a2233}}
.detail{background:#fff;border:3px solid #0b1736;border-radius:14px;padding:4px 16px;margin-top:12px}.detail h4{margin:14px 0 2px;border-bottom:2px solid #dbe2ee}.detail p{margin:4px 0}.detail ul{padding-left:18px}.detail code{word-break:break-all;font-size:12px}.limit{font-size:12px;color:#51607a}
@media (prefers-reduced-motion:reduce){.rect,.lamp::before,.lamp::after,.suspects li{animation:none!important}
.lv-danger .a::before,.lv-alert .a::before,.lv-watch .b::before,.lv-secured .lamp::before{opacity:1}}`;

export const patrolHtml = (rec, lang = 'en') => `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>MTBots GateKeep3r</title><style>body{margin:0;background:#eef2f7;font:15px/1.5 Inter,system-ui,sans-serif;padding:12px}main{max-width:820px;margin:auto}${PATROL_CSS}</style><main>${patrolBody(rec, lang)}</main></html>`;
