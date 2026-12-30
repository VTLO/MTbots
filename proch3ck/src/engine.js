/* ProCh3ck — one business line in, a market check and a commercial pack out. © VTLO · MIT */
import { tradeOf, labelOf, TRADES, plain } from './trades.js';
import { scan } from './market.js';
import { stats, newSince } from './stats.js';
import { runPlaybooks, PLAYBOOKS, FIELDS, eur, followIcs } from './playbooks.js';
import { zip } from './zip.js';

export { TRADES, PLAYBOOKS, FIELDS, eur, tradeOf, labelOf, scan, stats, newSince, runPlaybooks, zip };

/** "Name, activity à City" → { name, activity, city } */
export function parseLine(line) {
  const parts = String(line || '').split(/\s*[,|]\s*/).filter(Boolean);
  if (!parts.length) return {};
  const o = { name: parts[0] };
  const rest = parts.slice(1).join(', ');
  const m = rest.match(/^(.*?)(?:^|\s+)(?:à|a|sur|near|in)\s+([^,]+)/i);
  if (m) { o.activity = m[1].replace(/,\s*$/, '').trim(); o.city = m[2].trim(); }
  else { o.activity = parts[1] || ''; o.city = parts[2] || ''; }
  return o;
}

export function resolve(config) {
  const p = { ...parseLine(config.line), ...Object.fromEntries(['name', 'activity', 'city', 'naf'].filter((k) => config[k]).map((k) => [k, config[k]])) };
  if (!p.name || !p.city) throw new Error('give a line such as "Name, activity à City"');
  p.naf ||= tradeOf(p.activity)?.naf;
  if (!p.naf) throw new Error(`unknown trade "${p.activity || ''}": add its NAF code (for example 10.71C)`);
  p.naf = p.naf.toUpperCase().replace(/^(\d{2})(\d{2}[A-Z])$/, '$1.$2');
  return p;
}

export function analyse(config, market) {
  const project = resolve(config), s = stats(market);
  const playbooks = runPlaybooks({ s, market, project, you: config.you || {}, trade: labelOf(project.naf) });
  return { project, trade: labelOf(project.naf), market, s, playbooks };
}

export async function run(config, options) {
  const p = resolve(config);
  return analyse(config, await scan({ city: p.city, naf: p.naf, radius: config.radius, maxPages: config.maxPages }, options));
}

const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cell = (v) => { let t = String(v ?? ''); if (/^[=+\-@\t]/.test(t)) t = `'${t}`; return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export const competitorsCsv = (res) => '\ufeff' + [['nom', 'commune', 'km', 'ouvert en', 'sites', 'effectif min', 'CA publié', 'année CA', 'labels'],
  ...res.market.businesses.filter((b) => b.listed).map((b) => [b.name, b.town, String(b.km).replace('.', ','), b.created, b.sites, b.headcount, b.revenue, b.revenueYear, b.labels.join(' ')])].map((r) => r.map(cell).join(';')).join('\r\n');

export const SOURCE_NOTE = 'Sources : API Recherche d’entreprises et geo.api.gouv.fr (données publiques, Licence Ouverte 2.0). Les entreprises individuelles sont comptées mais non listées.';

export function report(res, extra = {}) {
  const { s, market, project, trade } = res;
  const kpi = [['Concurrents', s.count, '#1a73e8'], ['Ouverts < 3 ans', `${s.recentShare} %`, '#d93025'], ['Âge médian', s.age == null ? '—' : `${s.age} ans`, '#188038'], ['CA médian publié', s.revenue == null ? '—' : eur(s.revenue), '#e37400']];
  const block = (p) => `<section><h2>${esc(p.name)}</h2>${p.basis === 'waiting' ? `<p>En attente de : ${esc(p.missing.join(' · '))}</p>` : `<ul>${[...p.items, ...p.notes].map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`}</section>`;
  return `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ProCh3ck — ${esc(project.name)}</title>
<style>body{font:15px/1.55 system-ui,sans-serif;color:#3c4043;background:#f8f9fa;max-width:900px;margin:auto;padding:24px}h1{font-weight:400}.k{display:flex;flex-wrap:wrap}.k div{flex:1;min-width:150px;color:#fff;padding:14px 18px;font-size:13px}.k b{display:block;font-size:30px;font-weight:400}section{background:#fff;border:1px solid #dadce0;border-radius:12px;padding:6px 18px;margin:14px 0}h2{font-size:18px;font-weight:500;margin-bottom:0}small{color:#80868b}table{width:100%;border-collapse:collapse;background:#fff;font-size:13px}td,th{border-bottom:1px solid #e8eaed;padding:6px;text-align:left}</style>
<h1>${esc(project.name)}</h1><p>${esc(trade)} (${esc(market.naf)}) · ${esc(market.centre.name)} · ${market.radius} km · relevé du ${esc(market.date)}${market.partial ? ` · échantillon : ${market.read} fiches lues sur ${market.total}` : ''}</p>
<div class="k">${kpi.map((k) => `<div style="background:${k[2]}">${k[0]}<b>${esc(k[1])}</b></div>`).join('')}</div>
<p><small>CA publié pour ${s.revenueCount} établissements sur ${s.count} ; il s’agit du chiffre de l’entreprise entière, tous sites confondus.</small></p>
${extra.sites?.length ? `<section><h2>Sites web</h2><ul>${extra.sites.map((w) => `<li>${esc(w.url)} — ${w.error ? esc(w.error) : `${w.score}/100${w.missing.length ? ` · à corriger : ${esc(w.missing.join(', '))}` : ''}`}</li>`).join('')}</ul></section>` : ''}
${extra.fresh ? `<section><h2>Nouveaux depuis le relevé précédent</h2><ul>${extra.fresh.filter((b) => b.listed).map((b) => `<li>${esc(b.name)} — ${esc(b.town)}, ${b.km} km</li>`).join('') || '<li>Aucun établissement listable.</li>'}</ul></section>` : ''}
${res.playbooks.map(block).join('')}
<h2>Les plus proches</h2><table><tr><th>Nom</th><th>Commune</th><th>km</th><th>Depuis</th></tr>${market.businesses.filter((b) => b.listed).slice(0, 25).map((b) => `<tr><td>${esc(b.name)}</td><td>${esc(b.town)}</td><td>${b.km}</td><td>${b.created ?? ''}</td></tr>`).join('')}</table>
<p><small>${SOURCE_NOTE}<br>ProCh3ck · © VTLO · ∇TLO MTbots</small></p></html>`;
}

export const slug = (v) => plain(v).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'projet';
export const packFiles = (res, config, extra) => [
  { path: 'REPORT.html', data: report(res, extra) },
  { path: 'concurrents.csv', data: competitorsCsv(res) },
  { path: 'market.json', data: JSON.stringify(res.market, null, 1) },
  { path: 'proch3ck.config.json', data: JSON.stringify(config, null, 2) },
  ...(followIcs(config.you?.quote_date) ? [{ path: 'relances.ics', data: followIcs(config.you.quote_date) }] : []),
];
