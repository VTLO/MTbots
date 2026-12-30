<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-proch3ck.webp"><img src="../assets/banner-proch3ck.svg" alt="MTbots — ProCh3ck" width="86%"></picture> <a href="README.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-fr.svg"><img src="../assets/switch-fr.svg" alt="Read in English" width="10.7%"></picture></a></p>

# ProCh3ck — MTbot#4

Une entreprise en entrée, un check marché en direct et un pack commercial en sortie. **Du code seulement** : sans IA, sans clé d’API, sans frais.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-proch3ck-fr.svg"><img src="../assets/flow-proch3ck-fr.svg" alt="" width="100%"></picture></p>

## Démarrer

1. Téléchargez [**ProCh3ck.zip**](https://github.com/VTLO/MTbots/raw/main/proch3ck/dist/ProCh3ck.zip), extrayez-le, double-cliquez sur `ProCh3ck.html`. Une connexion internet est nécessaire.
2. Saisissez une ligne : `Nom, activité à Ville`. Vérifiez le code d’activité et choisissez un rayon.
3. **Analyser mon marché** : concurrents, ouvertures par année, établissements les plus proches.
4. Remplissez **Mes chiffres** pour débloquer offre, prix, plan d’activité et proposition.
5. **Télécharger le pack (.zip)** : rapport, liste des concurrents (CSV), données brutes, fichier projet.

## Ce qui est lu, et ce qui ne l’est pas

| Lu en direct | Jamais fait |
|---|---|
| Registre des entreprises ([Recherche d’entreprises](https://recherche-entreprises.api.gouv.fr)) : établissements actifs du même code d’activité autour de la ville | collecte de noms de dirigeants, e-mails ou téléphones |
| Position et population de la ville ([geo.api.gouv.fr](https://geo.api.gouv.fr)) | liste nominative des entreprises individuelles (elles sont seulement comptées) |
| Pages d’accueil publiques que vous indiquez (ligne de commande) | pages que `robots.txt` refuse |

Les deux API sont gratuites et sans clé. Seuls le code d’activité et un point sur la carte quittent votre ordinateur. **France uniquement.** Un code d’activité est large : vérifiez la liste avant de parler de concurrent. Le chiffre d’affaires n’est publié que par une minorité et couvre tous les sites. La courbe montre les établissements encore ouverts, pas toutes les ouvertures.

## Suite commerciale

| Module | Méthode | Fonctionne avec |
|---|---|---|
| Lecture concurrentielle, opportunités et menaces, plan 30·60·90 | stratège d’entreprise | chiffres du registre |
| Équation de valeur de l’offre | stratège offre et prospects | vos notes |
| Prix plancher et remises | analyste prix | vos coûts |
| Plan d’activité commerciale | analyste pipeline, prospection | vos objectifs |
| Entretien de découverte, objections | coach découverte | méthode, plus vos preuves |
| Trame de proposition | stratège propositions | vos textes |

Un module sans vos données le dit et attend. Il ne comble pas le vide par une supposition.

**1.1.0** : qualification d’une affaire sur 16 points et calendrier de relances après devis (`relances.ics` dans le pack).

## En ligne de commande

```sh
cd proch3ck
node proch3ck.mjs "Acme, plombier à Grenoble" --radius 5 --out out
node proch3ck.mjs examples/config.json --site monsite.fr --site autre.fr  # contrôle de sites
node proch3ck.mjs examples/config.json --every 168                        # chaque semaine : quoi de neuf ?
npm install && node tools/build.mjs                                       # reconstruit dist/
node --test tests/test.mjs
```

Node.js 22.2+, aucun paquet pour l’exécuter. Une seconde exécution sur la même question liste les établissements apparus depuis la première.

## Crédits

Données publiques sous Licence Ouverte 2.0. Sans affiliation ni certification de Google ou d’un organisme public.

© VTLO — [MIT](../LICENSE).
