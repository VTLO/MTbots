/* Live market data from French public APIs (free, no key). © VTLO · MIT
 * Only the activity code and a point are sent. Directors' names are never kept;
 * sole traders are counted but never listed; partially diffused records are never listed. */
const GEO = 'https://geo.api.gouv.fr/communes';
const REG = 'https://recherche-entreprises.api.gouv.fr/near_point';
const PER_PAGE = 25;

async function getJson(url, fetcher, wait, tries = 4) {
  for (let i = 1; ; i++) {
    let res = null;
    try { res = await fetcher(url); } catch (e) { if (i >= tries) throw new Error(`network unreachable: ${new URL(url).host}`); }
    if (res?.ok) return res.json();
    if (res && res.status !== 429 && res.status < 500) throw new Error(`${new URL(url).host} answered ${res.status}`);
    if (i >= tries) throw new Error(`${new URL(url).host} is not answering (${res?.status ?? 'network'})`);
    await wait(700 * i);
  }
}

export async function locate(city, { fetcher = fetch, wait = sleep } = {}) {
  const q = /^\d{5}$/.test(city.trim()) ? `codePostal=${city.trim()}` : `nom=${encodeURIComponent(city.trim())}`;
  const list = await getJson(`${GEO}?${q}&fields=nom,code,codeDepartement,centre,population&boost=population&limit=1`, fetcher, wait);
  if (!list.length) throw new Error(`unknown city: ${city}`);
  const c = list[0];
  return { name: c.nom, code: c.code, department: c.codeDepartement, population: c.population, lon: c.centre.coordinates[0], lat: c.centre.coordinates[1] };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function km(a, b) {
  const rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

const HEADCOUNT = { NN: null, '00': 0, '01': 1, '02': 3, '03': 6, 11: 10, 12: 20, 21: 50, 22: 100, 31: 200, 32: 250, 41: 500, 42: 1000, 51: 2000, 52: 5000, 53: 10000 };

/** Registry record → one business, stripped of anything personal. null = closed or outside. */
export function toBusiness(u, centre, naf, radius) {
  if (u.etat_administratif !== 'A') return null;
  const places = [...(u.matching_etablissements || []), u.siege].filter((e) => e && e.etat_administratif === 'A' && e.activite_principale === naf && e.latitude != null)
    .map((e) => ({ e, d: km(centre, { lat: Number(e.latitude), lon: Number(e.longitude) }) })).filter((x) => x.d <= radius + 0.05).sort((a, b) => a.d - b.d);
  if (!places.length) return null;
  const { e, d } = places[0];
  const sole = u.nature_juridique === '1000' || Boolean(u.complements?.est_entrepreneur_individuel);
  const hidden = sole || u.statut_diffusion !== 'O' || e.statut_diffusion_etablissement === 'P';
  const year = Object.keys(u.finances || {}).sort().pop();
  const ca = year ? u.finances[year].ca : null;
  return {
    siren: u.siren, sole, listed: !hidden,
    name: hidden ? null : e.liste_enseignes?.[0] || e.nom_commercial || u.nom_raison_sociale || u.nom_complet,
    town: e.libelle_commune, commune: e.commune, km: Math.round(d * 10) / 10,
    created: Number(String(e.date_creation || u.date_creation || '').slice(0, 4)) || null,
    since: Number(String(u.date_creation || '').slice(0, 4)) || null,
    sites: u.nombre_etablissements_ouverts || 1,
    headcount: HEADCOUNT[u.tranche_effectif_salarie] ?? null,
    revenue: ca > 0 ? ca : null, revenueYear: ca > 0 ? Number(year) : null,
    labels: ['est_rge', 'est_bio', 'est_qualiopi', 'est_ess', 'est_patrimoine_vivant'].filter((k) => u.complements?.[k]).map((k) => k.slice(4).replace('_', ' ')),
  };
}

export async function scan({ city, naf, radius = 10, maxPages = 30 }, { fetcher = fetch, wait = sleep, onPage } = {}) {
  if (!/^\d{2}\.\d{2}[A-Z]$/.test(naf || '')) throw new Error('activity code missing: give a NAF code such as 10.71C');
  radius = Math.min(50, Math.max(1, Number(radius) || 10));
  const centre = await locate(city, { fetcher, wait });
  const found = new Map();
  let total = 0, pages = 1, page = 1;
  for (; page <= Math.min(pages, maxPages); page++) {
    const url = `${REG}?lat=${centre.lat}&long=${centre.lon}&radius=${radius}&activite_principale=${naf}&per_page=${PER_PAGE}&page=${page}&limite_matching_etablissements=20`;
    const data = await getJson(url, fetcher, wait);
    total = data.total_results; pages = data.total_pages;
    for (const u of data.results) { const b = toBusiness(u, centre, naf, radius); if (b) found.set(b.siren, b); }
    onPage?.(page, Math.min(pages, maxPages), found.size);
    await wait(180); // the registry allows about 7 calls a second
  }
  return { centre, naf, radius, date: new Date().toISOString().slice(0, 10), total, read: Math.min(total, (page - 1) * PER_PAGE), partial: pages > maxPages, businesses: [...found.values()].sort((a, b) => a.km - b.km) };
}
