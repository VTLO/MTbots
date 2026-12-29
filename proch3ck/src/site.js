/* Website check (command line only: browsers may not read other sites). Public home page, robots.txt respected. © VTLO · MIT */
const UA = 'ProCh3ck/1.0 (+https://github.com/VTLO/MTbots)';

export function allowed(robots, path = '/') {
  let applies = false, groups = [], inRules = false;
  const rules = [];
  for (const raw of String(robots).split(/\r?\n/)) {
    const m = raw.replace(/#.*/, '').trim().match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const key = m[1].toLowerCase(), val = m[2].trim();
    if (key === 'user-agent') { if (inRules) { groups = []; inRules = false; } groups.push(val.toLowerCase()); continue; }
    inRules = true;
    applies = groups.some((g) => g === '*' || 'proch3ck'.includes(g));
    if (applies && (key === 'allow' || key === 'disallow') && val) rules.push({ ok: key === 'allow', prefix: val.replace(/\*.*$/, '') });
  }
  const hit = rules.filter((r) => path.startsWith(r.prefix)).sort((a, b) => b.prefix.length - a.prefix.length || b.ok - a.ok)[0];
  return hit ? hit.ok : true;
}

export function grade(html, { https, ms }) {
  const h = String(html);
  const checks = [
    ['HTTPS', https, 10], ['Réponse en moins de 1,5 s', ms < 1500, 10],
    ['Titre de 15 à 65 caractères', (() => { const t = h.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1].trim() || ''; return t.length >= 15 && t.length <= 65; })(), 10],
    ['Description de la page', /<meta[^>]+name=["']description["']/i.test(h), 10], ['Titre principal (H1)', /<h1[\s>]/i.test(h), 10],
    ['Adapté au mobile', /<meta[^>]+name=["']viewport["']/i.test(h), 15], ['Données structurées', /application\/ld\+json/i.test(h), 10],
    ['Téléphone cliquable', /href=["']tel:/i.test(h), 10], ['Formulaire ou lien de contact', /<form[\s>]|href=["'][^"']*contact/i.test(h), 10],
    ['Mentions légales', /mentions[ -]l(é|e|&eacute;)gales/i.test(h), 5],
  ];
  return { score: checks.reduce((n, c) => n + (c[1] ? c[2] : 0), 0), missing: checks.filter((c) => !c[1]).map((c) => c[0]) };
}

export async function checkSite(address, { fetcher = fetch, now = () => Date.now() } = {}) {
  const url = new URL(/^https?:\/\//i.test(address) ? address : `https://${address}`);
  const get = (u) => fetcher(u, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(12000) });
  try {
    const robots = await get(new URL('/robots.txt', url).href).then((r) => (r.ok ? r.text() : ''), () => '');
    if (!allowed(robots, url.pathname)) return { url: url.href, error: 'robots.txt refuse la lecture' };
    const t0 = now(), res = await get(url.href);
    if (!res.ok) return { url: url.href, error: `réponse ${res.status}` };
    const html = (await res.text()).slice(0, 2e6), ms = now() - t0;
    return { url: url.href, ms, ...grade(html, { https: (res.url || url.href).startsWith('https:'), ms }) };
  } catch (e) { return { url: url.href, error: 'site injoignable' }; }
}
