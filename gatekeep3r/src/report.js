// Report as one standalone page. Every value from the audited files is escaped.
import { RULES, STATIONS } from './rules.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const GATE = { open: ['GATE OPEN', 'PORTE OUVERTE'], caution: ['CAUTION', 'PRUDENCE'], closed: ['GATE CLOSED', 'PORTE FERMÉE'] };
export const WORDS = { en: { critical: 'critical', high: 'high', medium: 'medium', low: 'low', info: 'info' }, fr: { critical: 'critique', high: 'élevé', medium: 'moyen', low: 'faible', info: 'info' } };

export function reportHtml(r, lang = 'en') {
  const i = lang === 'fr' ? 1 : 0;
  const rows = r.findings.map((f) => {
    const x = RULES[f.rule], title = x[2 + i * 2], fix = x[3 + i * 2];
    return `<li class="${f.severity}"><b>${esc(WORDS[lang][f.severity])}</b><div><h3>${esc(title)}</h3><code>${esc(f.file || r.root || '.')}${f.line ? `:${f.line}` : ''}${f.proof ? ` · ${esc(f.proof)}` : ''}</code><p>${esc(fix)}</p></div></li>`;
  }).join('');
  const st = STATIONS.map((s) => `<span class="st ${r.stations[s[0]]}">${esc(s[1 + i])}</span>`).join('');
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>GateKeep3r · ${r.score}/100</title><style>
body{font:15px/1.5 Inter,system-ui,sans-serif;background:#eef2f7;color:#0b1736;margin:0;padding:20px}main{max-width:820px;margin:auto}h1{color:#0d47a1;margin:0}
.card{background:#fff;border:3px solid #0b1736;border-radius:16px;padding:18px;margin:16px 0}.v{font-size:34px;font-weight:800}.open{--c:#0a7d4f}.caution,.medium{--c:#b26a00}.closed,.critical{--c:#c62828}.high{--c:#e4610f}.low{--c:#1565c0}.info{--c:#607086}.clear{--c:#0a7d4f}.v{color:var(--c)}
.st{display:inline-block;border:2px solid var(--c);color:var(--c);border-radius:99px;padding:2px 12px;margin:3px;font-weight:700;font-size:13px}ul{list-style:none;padding:0}li{display:flex;gap:12px;border-top:1px solid #dbe2ee;padding:10px 0}li>b{color:var(--c);min-width:70px;text-transform:uppercase;font-size:12px}h3{margin:0;font-size:15px}p{margin:4px 0}code{word-break:break-all;font-size:12px;color:#51607a}</style><main>
<h1>GateKeep3r</h1><div>MTbots · PreTrained#6 · ∇TLO · ${esc(r.date)}</div>
<div class="card ${r.gate}"><div class="v">${GATE[r.gate][i]} · ${r.score}/100</div><div>${r.files} ${i ? 'fichiers lus' : 'files read'}${r.bots.length ? ` · ${esc(r.bots.join(' + '))}` : ''}${r.unread ? ` · ${r.unread} ${i ? 'trop gros, non lus' : 'too large, not read'}` : ''}</div><div>${st}</div></div>
<div class="card"><ul>${rows || `<li class="clear"><b>OK</b><div>${i ? 'Aucun point relevé par les contrôles.' : 'Nothing flagged by the checks.'}</div></li>`}</ul></div>
<p>${i ? 'Contrôles automatiques : ce n’est pas un test d’intrusion ni une certification.' : 'Automatic checks: this is not a penetration test or a certification.'}</p></main></html>`;
}
