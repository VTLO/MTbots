/* What the registry records say, as numbers. © VTLO · MIT */
export const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const share = (n, d) => (d ? Math.round((n / d) * 100) : 0);

export function stats(market, thisYear = Number(market.date.slice(0, 4))) {
  const b = market.businesses, n = b.length;
  const dated = b.filter((x) => x.created);
  const revenues = b.map((x) => x.revenue).filter((x) => x != null);
  const known = b.filter((x) => x.headcount != null);
  const inCity = b.filter((x) => x.commune === market.centre.code).length;
  const years = Array.from({ length: 10 }, (_, i) => thisYear - 9 + i);
  const series = (list) => years.map((y) => list.filter((x) => x.created === y).length);
  return {
    count: n, inCity, within2: b.filter((x) => x.km <= 2).length,
    per10k: market.centre.population ? Math.round((inCity / market.centre.population) * 100000) / 10 : null,
    recent: dated.filter((x) => x.created >= thisYear - 2).length, recentShare: share(dated.filter((x) => x.created >= thisYear - 2).length, dated.length),
    age: median(dated.map((x) => thisYear - x.created)),
    revenue: median(revenues), revenueCount: revenues.length,
    sole: b.filter((x) => x.sole).length, soleShare: share(b.filter((x) => x.sole).length, n),
    chains: b.filter((x) => x.sites >= 3).length, chainShare: share(b.filter((x) => x.sites >= 3).length, n),
    small: share(known.filter((x) => x.headcount < 10).length, known.length), headcountKnown: known.length,
    labelled: b.filter((x) => x.labels.length).length,
    years, openings: series(b), openingsSole: series(b.filter((x) => x.sole)), openingsChain: series(b.filter((x) => x.sites >= 3)),
  };
}
/** Listed businesses that were not there at the previous scan. */
export const newSince = (previous, market) => { const old = new Set(previous.businesses.map((x) => x.siren)); return market.businesses.filter((x) => !old.has(x.siren)); };
