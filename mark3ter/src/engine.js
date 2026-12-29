/* Mark3ter — the automation: one project → every script, then a pack. © VTLO · GPL-3.0.
 * Rule: a result is either built on the user's data, or a demonstration on fictitious data. Never both. */
import { RUNNERS, CATEGORIES, WORKFLOWS, exporterTexte, MAJ_REGLES } from './core/registry.js';
import { analyserLigne } from './core/ligne.js';

export { RUNNERS, CATEGORIES, WORKFLOWS, analyserLigne, exporterTexte, MAJ_REGLES };

export const PROJECT_KEYS = ['entreprise', 'activite', 'ville', 'site', 'budget_mensuel', 'cpa_cible', 'marge_pct', 'panier_moyen', 'taux_conv_pct'];

/* Fields the project line can fill, beyond the ones the scripts already declare. */
const has = (v) => v != null && String(v).trim() !== '';
const join = (...a) => a.filter(has).join(' ');
const FROM_PROJECT = {
  'rsa-builder': { motcle: (p) => trade(p) },
  'textes-social': { produit: (p) => p.entreprise },
  'hooks-video-court': { produit: (p) => trade(p) },
  'structure-compte': { services: (p) => trade(p), zone: (p) => has(p.ville) && String(p.ville).normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() },
  'negatifs-builder': { pos: (p) => has(p.activite) && join(trade(p), p.ville) },
  'ngram-termes': { protege: (p) => trade(p) },
  'clusters-motscles': { kw: (p) => has(p.activite) && join(trade(p), p.ville) },
  'mots-cles-variantes': { services: (p) => trade(p), villes: (p) => p.ville },
  'seo-onpage': { kw: (p) => has(p.activite) && join(trade(p), p.ville), url: (p) => p.site },
  'brief-contenu': { kw: (p) => trade(p) },
  'runbook-campagne': { nom: (p) => has(p.entreprise) && 'Lancement ' + p.entreprise },
};

/* Without these, a script only prints an empty template or measures nothing: it stays a demonstration. */
const REQUIRED = {
  'rsa-builder': ['benefices'], 'textes-social': ['probleme', 'benefice', 'preuve', 'offre', 'cta'], 'hooks-video-court': ['benef', 'preuve'], 'pmax-assets': ['titres', 'descs'],
  'seo-onpage': ['title', 'txt'], 'llms-aeo': ['resume', 'pages'], 'rythme-budget': ['depense', 'ecoules'], 'choix-enchere': ['conv'],
};
/* "boulangerie à Lyon" → "boulangerie": the city is added where a script needs it. */
const trade = (p) => has(p.activite) && (has(p.ville) ? p.activite.replace(new RegExp(`\\s+(à|a|sur|près de)\\s+${p.ville}$`, 'i'), '') : p.activite);

const DATA = new Set(['text', 'textarea', 'csv', 'checks', 'number', undefined]);
const WORDS = new Set(['text', 'textarea', undefined]);

/** What a script will run on. → { mode:'own'|'demo', values, assumed:[labels], empty:[labels], needs:[labels] } */
export function prepare(r, project = {}, given = {}) {
  const values = {}, assumed = [], empty = [], needs = [];
  let mine = 0;
  for (const c of r.champs) {
    let v = given[c.id];
    const filled = c.type === 'checks' ? Boolean(v) && c.items.every((it) => v[it.id]) : has(v);
    if (c.type === 'checks' && !filled) v = undefined;
    if (!filled) {
      const derived = FROM_PROJECT[r.id]?.[c.id]?.(project);
      v = has(derived) ? derived : c.depuis && has(project[c.depuis]) ? project[c.depuis] : undefined;
    }
    if (has(v) || (c.type === 'checks' && v)) { values[c.id] = v; if (DATA.has(c.type) || has(given[c.id])) mine++; continue; }
    if (c.type === 'csv' || c.type === 'checks') needs.push(c.label);
    else if (c.type === 'select') {
      const o = c.options.find((x) => (Array.isArray(x) ? x[0] : x) === c.defaut) ?? c.options[0];
      values[c.id] = Array.isArray(o) ? o[0] : o; assumed.push(`${c.label} = ${Array.isArray(o) ? o[1] : o}`);
    }
    else if (c.type === 'number') { values[c.id] = r.exemple[c.id] ?? c.defaut ?? ''; assumed.push(`${c.label} = ${values[c.id]}`); }
    // Words are never borrowed from the example: it would put another business's claims in yours.
    else { values[c.id] = ''; if (WORDS.has(c.type)) empty.push(c.label); }
  }
  const missing = (REQUIRED[r.id] || []).filter((id) => !has(given[id]));
  if (missing.length) return demo(r, r.champs.filter((c) => missing.includes(c.id)).map((c) => c.label));
  // An export or a checklist is essential; a script with nothing of yours proves nothing.
  if (needs.some(() => true) && !(r.champs.filter((c) => c.type === 'csv').some((c) => has(values[c.id])))) return demo(r, needs);
  if (!mine) return demo(r, r.champs.filter((c) => DATA.has(c.type)).map((c) => c.label));
  return { mode: 'own', values, assumed, empty, needs: [] };
}
const demo = (r, needs) => ({ mode: 'demo', values: structuredClone(r.exemple), assumed: [], empty: [], needs });

export async function runScript(r, project, given) {
  let p = prepare(r, project, given);
  try {
    return { r, ...p, out: await r.run(structuredClone(p.values)), error: null };
  } catch (e) {
    const error = String(e.message || e);
    if (p.mode === 'demo') return { r, ...p, out: null, error };
    p = demo(r, p.empty.length ? p.empty : r.champs.map((c) => c.label));
    return { r, ...p, out: await r.run(structuredClone(p.values)), error };
  }
}

export const ordered = () => CATEGORIES.flatMap((c) => RUNNERS.filter((r) => r.cat === c.id));
export const workflow = (id) => { const w = WORKFLOWS.find((x) => x.id === id); if (!w) throw new Error(`unknown workflow: ${id} (${WORKFLOWS.map((x) => x.id).join(', ')})`); return w.etapes.map((s) => RUNNERS.find((r) => r.id === s)); };

/** config: { line?, project?, scripts?:{id:{field:value}}, workflow? } */
export async function run(config, onStep) {
  const project = { ...analyserLigne(config.line || ''), ...Object.fromEntries(Object.entries(config.project || {}).filter(([, v]) => has(v))) };
  if (!has(project.entreprise)) throw new Error('no business name: give a line such as "Name, activity à City, site.fr, 800 €/mois"');
  const list = config.workflow ? workflow(config.workflow) : ordered();
  const results = [];
  for (const [i, r] of list.entries()) {
    const res = await runScript(r, project, config.scripts?.[r.id]);
    results.push(res);
    if (onStep) await onStep(res, i, list.length);
  }
  const own = results.filter((x) => x.mode === 'own').length;
  return { project, results, own, demo: results.length - own };
}

/* ------------------------------------------------------------------- pack */
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const safe = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^[-.]+|-+$/g, '') || 'fichier';
const DEMO_NOTE = 'DÉMONSTRATION SUR DONNÉES FICTIVES — ne pas publier ni envoyer.';

function reportHtml(res, date) {
  const block = (x) => `<details><summary><b class="${x.mode}">${x.mode === 'own' ? 'vos données' : 'démo'}</b> ${esc(x.r.nom)}</summary>
${x.mode === 'demo' ? `<p class="w">${DEMO_NOTE}<br>Pour obtenir votre résultat, fournir : ${esc(x.needs.join(' · '))}</p>` : ''}${x.assumed.length ? `<p class="w">Hypothèses à vérifier : ${esc(x.assumed.join(' · '))}</p>` : ''}${x.empty.length ? `<p class="w">Champs laissés vides : ${esc(x.empty.join(' · '))}</p>` : ''}
<pre>${esc(x.out ? exporterTexte(x.out) : x.error)}</pre></details>`;
  return `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mark3ter — ${esc(res.project.entreprise)}</title>
<style>body{background:#000;color:#f4f4f5;font:15px/1.55 system-ui,sans-serif;max-width:900px;margin:auto;padding:24px}h1{font-weight:200;font-size:48px}h2{font-weight:300;color:#ffb81c}details{border:1px solid #23252b;border-radius:8px;padding:10px 14px;margin:8px 0;animation:in .5s both}@keyframes in{from{opacity:0;transform:translateY(8px)}}summary{cursor:pointer}b{font-size:11px;letter-spacing:.1em;border-radius:4px;padding:2px 7px;margin-right:8px;text-transform:uppercase}.own{background:#3dff8f;color:#000}.demo{background:#30333a;color:#f4f4f5}.w{border-left:3px solid #ffb81c;padding-left:10px;color:#c9ccd3;font-size:13px}pre{white-space:pre-wrap;word-break:break-word;font-size:12.5px;color:#c9ccd3}@media(prefers-reduced-motion:reduce){details{animation:none}}</style>
<h1>${esc(res.project.entreprise)}</h1><p>${date} · ${res.own} résultats sur vos données · ${res.demo} démonstrations · règles Google au ${esc(MAJ_REGLES)}</p>
${CATEGORIES.map((c) => { const l = res.results.filter((x) => x.r.cat === c.id); return l.length ? `<h2>${esc(c.nom)}</h2>${[...l.filter((x) => x.mode === 'own'), ...l.filter((x) => x.mode === 'demo')].map(block).join('')}` : ''; }).join('')}
<p>Mark3ter · © VTLO · ∇TLO MTbots</p></html>`;
}

export function packFiles(res, config, date = new Date().toISOString().slice(0, 10)) {
  const files = [
    { path: 'REPORT.html', data: reportHtml(res, date) },
    { path: 'mark3ter.config.json', data: JSON.stringify({ ...config, project: res.project }, null, 2) },
  ];
  for (const x of res.results) {
    if (!x.out) continue;
    const dir = `${x.mode === 'own' ? '1-vos-resultats' : '2-demonstrations-fictives'}/${x.r.cat}/${x.r.id}`;
    const note = x.mode === 'demo' ? DEMO_NOTE + '\n\n' : x.assumed.length ? `Hypothèses à vérifier : ${x.assumed.join(' · ')}\n\n` : '';
    files.push({ path: `${dir}/resultat.txt`, data: note + exporterTexte(x.out) + '\n' });
    // Ready-to-import files are only produced from your own data.
    if (x.mode === 'own') for (const e of x.out.exports || []) files.push({ path: `${dir}/${safe(e.nom)}`, data: e.txt });
  }
  return files;
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function zip(files) {
  const enc = new TextEncoder(), local = [], central = [];
  let off = 0;
  for (const f of files) {
    const name = enc.encode(f.path), data = enc.encode(f.data);
    let c = 0xffffffff; for (const b of data) c = CRC[(c ^ b) & 255] ^ (c >>> 8); c = (c ^ 0xffffffff) >>> 0;
    const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(12, 0x21, true); lh.setUint32(14, c, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 0x21, true); ch.setUint32(16, c, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
    local.push(new Uint8Array(lh.buffer), name, data); central.push(new Uint8Array(ch.buffer), name);
    off += 30 + name.length + data.length;
  }
  const len = (l) => l.reduce((n, b) => n + b.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, len(central), true); end.setUint32(16, off, true);
  const all = [...local, ...central, new Uint8Array(end.buffer)], out = new Uint8Array(len(all));
  let p = 0; for (const b of all) { out.set(b, p); p += b.length; }
  return out;
}
export const packName = (res) => `mark3ter-${safe(res.project.entreprise).toLowerCase()}.zip`;
