/* Trade words → NAF rev.2 code. The first pattern that matches wins. © VTLO · MIT */
export const TRADES = [
  ['10.71D', 'Pâtisserie', /patiss/], ['10.71C', 'Boulangerie-pâtisserie', /boulang/], ['47.22Z', 'Boucherie', /boucher|charcut/],
  ['43.22A', 'Plomberie', /plomb/], ['43.22B', 'Chauffage, climatisation', /chauffag|climatis|frigori|pompe a chaleur/], ['43.21A', 'Électricité', /electric/],
  ['43.32A', 'Menuiserie bois et PVC', /menuis/], ['43.32B', 'Serrurerie, menuiserie métallique', /serrur|metallerie/], ['43.34Z', 'Peinture, vitrerie', /peint|vitrier/],
  ['43.91B', 'Couverture', /couvreur|toiture/], ['43.33Z', 'Carrelage, revêtements', /carrel/], ['43.99C', 'Maçonnerie', /macon/], ['81.30Z', 'Paysagisme', /paysag|jardin|elagage/],
  ['81.21Z', 'Nettoyage de bâtiments', /nettoyage|menage|proprete/], ['96.02A', 'Coiffure', /coiff|barbier/], ['96.02B', 'Soins de beauté', /esthet|beaute|onglerie/],
  ['56.10C', 'Restauration rapide', /restauration rapide|pizz|snack|kebab|burger|food ?truck/], ['56.10A', 'Restauration traditionnelle', /restaurant|brasserie|creperie/],
  ['56.21Z', 'Traiteur', /traiteur/], ['56.30Z', 'Débit de boissons', /\bbar\b|\bcafe\b|pub\b/], ['55.10Z', 'Hôtellerie', /hotel/],
  ['47.76Z', 'Fleurs et animaux', /fleurist/], ['47.77Z', 'Horlogerie-bijouterie', /bijou|horlog|joaill/], ['47.71Z', 'Habillement', /vetement|pret a porter|boutique de mode/],
  ['47.72A', 'Chaussures', /chaussur/], ['47.61Z', 'Librairie', /librair/], ['47.78A', 'Optique', /opti/], ['47.73Z', 'Pharmacie', /pharmac/],
  ['47.25Z', 'Cave, boissons', /caviste|\bvins?\b/], ['47.11B', 'Alimentation générale', /epicerie/], ['45.20A', 'Réparation automobile', /garage|mecani|carross/],
  ['95.11Z', 'Réparation informatique', /depannage informatique|reparation (d.)?(ordinateur|informatique)/], ['62.01Z', 'Programmation informatique', /developp|logiciel|application/],
  ['62.02A', 'Conseil informatique', /informatique|cyber|infogerance/], ['69.20Z', 'Expertise comptable', /comptab/], ['69.10Z', 'Activités juridiques', /avocat|notaire/],
  ['70.22Z', 'Conseil de gestion', /consult|conseil/], ['68.31Z', 'Agence immobilière', /immobil/], ['71.11Z', 'Architecture', /architect/],
  ['74.20Z', 'Photographie', /photograph/], ['74.10Z', 'Design', /graphis|design/], ['73.11Z', 'Agence de publicité', /communication|publicit|marketing|agence web/],
  ['85.53Z', 'Auto-école', /auto.?ecole/], ['93.13Z', 'Salle de sport', /salle de sport|fitness/], ['85.51Z', 'Enseignement sportif', /coach sport|coaching sport/],
  ['49.32Z', 'Taxi, VTC', /taxi|vtc/], ['49.42Z', 'Déménagement', /demenag/], ['96.01B', 'Pressing, blanchisserie', /pressing|laverie/],
  ['95.29Z', 'Retouche et réparation', /couture|retouche|cordonn/], ['96.09Z', 'Services personnels (toilettage…)', /toilett/], ['85.59A', 'Formation d’adultes', /formation|formateur/],
];
export const plain = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const tradeOf = (words) => { const w = plain(words), hit = TRADES.find((t) => t[2].test(w)); return hit ? { naf: hit[0], label: hit[1] } : null; };
export const labelOf = (naf) => TRADES.find((t) => t[0] === naf)?.[1] ?? `NAF ${naf}`;
