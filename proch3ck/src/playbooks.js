/* The commercial automations. Recoded as deterministic rules from the sales, pricing, strategy and AEO
 * agents of agency-agents (MIT, © Michael Sitarzewski). Rule: a figure comes from the registry or from you;
 * what you did not give is asked for, never invented. © VTLO · MIT */
const has = (v) => v != null && String(v).trim() !== '';
const num = (v) => { const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return has(v) && Number.isFinite(n) ? n : null; };
export const eur = (n) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: Math.abs(n) < 100 && !Number.isInteger(n) ? 2 : 0, maximumFractionDigits: Math.abs(n) < 100 ? 2 : 0 })} €`;
const lines = (v) => String(v || '').split(/\n|;/).map((x) => x.trim()).filter(Boolean);
const out = (items, notes = []) => ({ items, notes });

/** Inputs shown by the interface and accepted by the config file. */
export const FIELDS = [
  ['dream', 'Résultat que le client veut vraiment obtenir', 'text'],
  ['proofs', 'Vos preuves réelles (une par ligne)', 'textarea'],
  ['guarantee', 'Votre garantie, si vous en avez une', 'text'],
  ['l_dream', 'Note 1–10 : résultat promis (vu par le client)', 'number'],
  ['l_proof', 'Note 1–10 : crédibilité perçue', 'number'],
  ['l_delay', 'Note 1–10 : rapidité du résultat (10 = immédiat)', 'number'],
  ['l_effort', 'Note 1–10 : effort demandé au client (10 = aucun)', 'number'],
  ['cost', 'Coût de revient d’une vente (€)', 'number'],
  ['margin', 'Marge visée sur le prix de vente (%)', 'number'],
  ['price', 'Votre prix actuel (€)', 'number'],
  ['goal', 'Objectif de chiffre d’affaires mensuel (€)', 'number'],
  ['winrate', 'Devis ou prospects qui deviennent clients (%)', 'number'],
  ['cycle', 'Jours entre premier contact et vente', 'number'],
];

export const PLAYBOOKS = [
  { id: 'position', name: 'Lecture concurrentielle', source: 'business-strategist', basis: 'registry', run({ s, market, trade }) {
    const facts = [`${s.count} établissements actifs « ${trade} » relevés dans un rayon de ${market.radius} km autour de ${market.centre.name}, dont ${s.within2} à moins de 2 km.`];
    if (s.per10k != null) facts.push(`${s.inCity} dans la commune, soit ${String(s.per10k).replace('.', ',')} pour 10 000 habitants.`);
    facts.push(s.recentShare >= 30 ? `Marché mouvant : ${s.recentShare} % ont ouvert depuis moins de 3 ans. Différenciez-vous avant d’investir en publicité.` : `Marché installé : ${s.recentShare} % seulement ont moins de 3 ans (âge médian ${s.age ?? '?'} ans). La preuve et l’ancienneté pèsent.`);
    facts.push(s.chainShare >= 20 ? `${s.chainShare} % appartiennent à des structures de 3 sites ou plus : évitez la guerre des prix, jouez la proximité et le sur-mesure.` : `Peu de réseaux (${s.chainShare} %) : le terrain se joue entre indépendants.`);
    return out(facts);
  } },
  { id: 'swot', name: 'Opportunités et menaces constatées', source: 'business-strategist', basis: 'registry', run({ s }) {
    const o = [], m = [];
    (s.chainShare < 20 ? o : m).push(`Réseaux multi-sites : ${s.chainShare} %`);
    (s.labelled / (s.count || 1) < 0.1 ? o : m).push(`Établissements avec un label public (RGE, bio, Qualiopi…) : ${s.labelled}`);
    (s.recentShare >= 30 ? m : o).push(`Ouvertures de moins de 3 ans : ${s.recentShare} %`);
    (s.within2 > 10 ? m : o).push(`Concurrents à moins de 2 km : ${s.within2}`);
    return out([...o.map((x) => `Opportunité · ${x}`), ...m.map((x) => `Menace · ${x}`)], ['Forces et faiblesses sont les vôtres : elles ne se lisent pas dans un registre.']);
  } },
  { id: 'offer', name: 'Équation de valeur de l’offre', source: 'sales-offer-lead-gen-strategist', needs: ['l_dream', 'l_proof', 'l_delay', 'l_effort'], run({ you }) {
    const levers = [['l_dream', 'Résultat promis', 'Décrivez la transformation obtenue, avec les mots du client.'], ['l_proof', 'Crédibilité', 'Ajoutez des preuves vérifiables : photos avant/après, références qui acceptent d’être citées, certifications détenues.'], ['l_delay', 'Rapidité', 'Offrez un premier résultat visible en quelques jours.'], ['l_effort', 'Effort demandé', 'Faites à la place du client : prise de rendez-vous, démarches, installation.']].map(([k, label, fix]) => ({ label, fix, v: Math.min(10, Math.max(1, num(you[k]))) }));
    const weak = [...levers].sort((a, b) => a.v - b.v)[0];
    const items = [`Score : ${Math.round(levers.reduce((n, l) => n + l.v, 0) * 2.5)} / 100`, ...levers.map((l) => `${l.label} : ${l.v}/10`), `Levier à travailler d’abord : ${weak.label}. ${weak.fix}`];
    items.push(has(you.guarantee) ? `Garantie à afficher près du prix : ${you.guarantee}` : 'Pas de garantie déclarée : choisissez-en une que vous pouvez tenir (satisfait ou repris, résultat, paiement après livraison).');
    return out(items);
  } },
  { id: 'pricing', name: 'Prix plancher et remises', source: 'specialized-pricing-analyst', needs: ['cost', 'margin'], run({ you }) {
    const cost = num(you.cost), m = num(you.margin);
    if (m < 0 || m >= 95 || cost <= 0) return out([], ['Indiquez un coût positif et une marge entre 0 et 94 %.']);
    const target = cost / (1 - m / 100), price = num(you.price);
    const items = [`Plancher (marge nulle) : ${eur(cost)}`, `Prix à la marge visée (${m} %) : ${eur(target)}`];
    if (price != null) {
      const unit = price - cost;
      if (unit <= 0) items.push(`Au prix actuel (${eur(price)}), chaque vente perd de l’argent.`);
      else {
        items.push(`Marge actuelle : ${Math.round((unit / price) * 100)} % (${eur(unit)} par vente).`);
        for (const d of [5, 10, 20]) { const left = price * (1 - d / 100) - cost; items.push(left > 0 ? `Remise de ${d} % : il faut vendre ${Math.round((unit / left - 1) * 100)} % de plus pour gagner autant.` : `Remise de ${d} % : vente à perte.`); }
      }
    }
    return out(items, ['Préférez à la remise : un service ajouté, un délai raccourci ou un paiement en plusieurs fois.']);
  } },
  { id: 'pipeline', name: 'Plan d’activité commerciale', source: 'sales-pipeline-analyst · sales-outbound-strategist', needs: ['goal', 'price', 'winrate'], run({ you }) {
    const goal = num(you.goal), price = num(you.price), win = num(you.winrate), cycle = num(you.cycle);
    if (!(goal > 0 && price > 0 && win > 0 && win <= 100)) return out([], ['Objectif, prix et taux de transformation doivent être positifs.']);
    const sales = Math.ceil(goal / price), leads = Math.ceil(sales / (win / 100));
    const items = [`${sales} ventes par mois pour ${eur(goal)}.`, `${leads} devis ou prospects qualifiés par mois, soit ${Math.ceil(leads / 4)} par semaine.`];
    if (cycle > 0) items.push(`Valeur générée par jour (vélocité) : ${eur((leads * (win / 100) * price) / cycle)}. Raccourcir le cycle de ${cycle} jour${cycle > 1 ? 's' : ''} l’augmente directement.`);
    return out(items);
  } },
  { id: 'discovery', name: 'Guide d’entretien (SPIN)', source: 'sales-discovery-coach', run({ trade }) {
    return out([`Situation : « Comment faites-vous aujourd’hui pour ce besoin (${trade.toLowerCase()}) ? »`, 'Problème : « Qu’est-ce qui vous gêne le plus dans cette façon de faire ? »', 'Implication : « Que se passe-t-il si rien ne change dans six mois ? Qu’est-ce que cela coûte ? »', 'Bénéfice : « Si c’était réglé, qu’est-ce que cela changerait pour vous ? »', 'Fin : fixez la prochaine étape avec une date, ou concluez que ce n’est pas pour eux.']);
  } },
  { id: 'objections', name: 'Réponses aux objections (AECR)', source: 'sales-discovery-coach', run({ you }) {
    const proof = lines(you.proofs)[0];
    const show = proof ? `« ${proof} »` : '[votre preuve vérifiable]';
    return out([['C’est trop cher', 'Comparé à quoi ?'], ['Je vais réfléchir', 'Quel point reste à éclaircir ?'], ['J’ai déjà un prestataire', 'Qu’aimeriez-vous qu’il fasse mieux ?'], ['Ce n’est pas le moment', 'Qu’est-ce qui en ferait le bon moment ?']].map(([o, q]) => `${o} → Accueillir, faire préciser (« ${q} »), recadrer avec ${show}, vérifier que la réponse suffit.`), proof ? [] : ['Ajoutez vos preuves pour compléter les réponses.']);
  } },
  { id: 'proposal', name: 'Trame de proposition', source: 'sales-proposal-strategist', needs: ['dream', 'proofs'], run({ you, project, market }) {
    return out([`Votre objectif : ${you.dream}.`, `Notre réponse : ${project.name} — ${project.activity || 'notre service'}, à ${market.centre.name}.`, ...lines(you.proofs).slice(0, 3).map((p, i) => `Argument ${i + 1} : ${p}`), ...(has(you.guarantee) ? [`Notre engagement : ${you.guarantee}`] : []), 'Prochaine étape : [date et action proposées].']);
  } },
  { id: 'plan', name: 'Plan 30 · 60 · 90 jours', source: 'business-strategist · sales-offer-lead-gen-strategist', basis: 'registry', run({ s, you }) {
    return out([`J1–30 : relever prix, horaires et avis publics des ${Math.min(5, s.count)} établissements les plus proches ; fiche d’établissement complète ; une offre claire.`, `J31–60 : un aimant à prospects utile à lui seul (checklist, diagnostic, devis-type) ; ${s.soleShare >= 40 ? 'partenariats avec des métiers voisins' : 'mise en avant de ce que les grandes structures ne font pas'}.`, 'J61–90 : règle des 100 (100 prises de contact ou 100 minutes de contenu par jour ouvré, à votre échelle) ; noter l’origine de chaque client.', has(you.goal) ? `Revue mensuelle face à l’objectif : ${you.goal} €.` : 'Fixez un objectif mensuel chiffré pour la revue.']);
  } },
];

export function runPlaybooks(context) {
  return PLAYBOOKS.map((p) => {
    const missing = (p.needs || []).filter((k) => (FIELDS.find((f) => f[0] === k)[2] === 'number' ? num(context.you[k]) == null : !has(context.you[k])));
    const meta = { id: p.id, name: p.name, source: p.source };
    if (missing.length) return { ...meta, basis: 'waiting', missing: missing.map((k) => FIELDS.find((f) => f[0] === k)[1]), items: [], notes: [] };
    return { ...meta, basis: p.basis || (p.needs ? 'you' : 'method'), missing: [], ...p.run(context) };
  });
}
