<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-mark3ter.webp"><img src="../assets/banner-mark3ter.svg" alt="MTbots — Mark3ter" width="86%"></picture> <a href="README.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-fr.svg"><img src="../assets/switch-fr.svg" alt="Read in English" width="10.7%"></picture></a></p>

# Mark3ter — MTbot#3

Décrivez une entreprise en une ligne et recevez un pack marketing. **Du code seulement** : sans IA, sans API, sans réseau.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-mark3ter-fr.svg"><img src="../assets/flow-mark3ter-fr.svg" alt="" width="100%"></picture></p>

## Démarrer

1. Téléchargez [**Mark3ter.zip**](https://github.com/VTLO/MTbots/raw/main/mark3ter/dist/Mark3ter.zip), extrayez-le, double-cliquez sur `Mark3ter.html`.
2. Saisissez une ligne : `Nom, activité à Ville, site.fr, 800 €/mois, CPA cible 10 €`.
3. Appuyez sur **Lancer le pipeline**. Les 64 scripts s’exécutent dans votre navigateur.
4. Ouvrez une carte grise, **Utiliser mes données**, ajoutez vos textes ou exports CSV, relancez.
5. **Télécharger le pack (.zip)** : un rapport, un dossier par résultat et le fichier projet.

Mark3ter applique les règles Google Ads pour le marché français. L’interface bascule entre français et anglais.

## Vos résultats et les démonstrations

| | Vert · vos données | Gris · démonstration |
|---|---|---|
| Construit à partir de | votre ligne, vos textes, vos exports | l’exemple fictif du script |
| Dans le pack | `1-vos-resultats/`, avec les fichiers à importer | `2-demonstrations-fictives/`, texte seul, marqué en tête |
| Usage | relire, puis utiliser | voir ce que fait le script |

Un script ne passe au vert que s’il a votre matière. Les textes manquants ne sont jamais empruntés à l’entreprise d’exemple : aucune note, aucun avis ni prix que vous n’avez pas écrit ne finit dans vos annonces. Les nombres et choix que Mark3ter a dû supposer sont listés comme hypothèses à vérifier. Une ligne suffit en général pour environ 8 scripts ; les autres demandent ce que vous seul avez.

## Ce qu’il couvre

Audit et conformité, création publicitaire, mots-clés, budget et enchères, mesure et consentement, social et programmatique, prospection, contenu et SEO, automatisation et reporting. Cinq workflows ne lancent que les scripts d’un métier.

## En ligne de commande

```sh
cd mark3ter
node mark3ter.mjs examples/boulangerie --out out            # dossier : config.json + <id-script>.csv
node mark3ter.mjs --line "Nom, activité à Ville, 800 €/mois" --out out --workflow wf-audit
node mark3ter.mjs examples/boulangerie --out out --watch    # reconstruit à chaque changement
npm install && node tools/build.mjs                         # reconstruit dist/
node --test tests/test.mjs
```

Le worker et les tests demandent Node.js 20+ et aucun paquet. Seul le build utilise esbuild.

## Limites

- Du code déterministe, sans IA : les textes suivent des modèles et demandent votre relecture.
- Rien n’est publié, envoyé ni connecté à un compte publicitaire.
- Les règles des plateformes sont datées dans le code et changent : vérifiez avant d’agir.

Les scripts viennent d’[AdsAuto_runner](https://github.com/VTLO/AdsAuto_runner) de VTLO, sous **GPL-3.0** ; ce dossier garde cette [licence](LICENSE).

© VTLO.
