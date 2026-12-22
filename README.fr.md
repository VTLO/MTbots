<p align="center"><img src="assets/banner.svg" alt="MTbots — WiBi" width="86%"> <a href="README.md"><img src="assets/switch-fr.svg" alt="Read in English" width="10.7%"></a></p>

# ∇TLO MTbots

Une équipe de bots autonomes qui fonctionnent **uniquement avec du code** : sans IA, sans clé d’API, sans jetons, sans frais. Chaque bot reçoit des données, fait son travail de la même façon à chaque fois et rend un résultat.

| # | Bot | Mission | État |
|---|---|---|---|
| 1 | [**WiBi** — Website Build3r](wibi/) `PreTrained#1` | Transforme un formulaire en un site complet, prêt à publier, dans un seul zip | 1.0.0 |

## Démarrer

<p align="center"><img src="assets/flow-fr.svg" alt="Remplir, construire, télécharger, publier" width="100%"></p>

1. Téléchargez [**WiBi.zip**](https://github.com/VTLO/MTbots/raw/main/wibi/dist/WiBi.zip) et décompressez-le.
2. Double-cliquez sur `WiBi.html`. Il s’ouvre dans votre navigateur et fonctionne hors ligne.
3. Remplissez les champs obligatoires, cliquez sur **Construire**, téléchargez votre pack.

## Contenu du pack

```
your-name/
├── START-HERE.html     guide animé, FR/EN
├── REPORT.html         rapport de construction et contrôles
├── README.txt
├── wibi.config.json    vos réponses, pour reconstruire (à garder pour vous)
└── site/               ← seul ce dossier se met en ligne
    ├── index.html · contact.html · 404.html
    ├── mentions-legales.html · confidentialite.html
    ├── assets/ (CSS, JS, icônes, image de partage, vos photos)
    └── robots.txt · sitemap.xml · manifest · _headers · security.txt
```

## Méthodes de construction comparées

WiBi retient le **HTML/CSS statique généré par script**. C’est la voie qui ne demande rien à installer, rien à mettre à jour et aucun serveur.

| Méthode | Pour | Contre | WiBi |
|---|---|---|---|
| HTML/CSS statique | Rapide, hébergement gratuit, surface d’attaque réduite | Pas d’interface d’administration | ✅ |
| Générateurs statiques (Astro, Hugo, Eleventy) | Très bons pour de gros contenus | Outils à installer et maintenir | — |
| CMS (WordPress…) | Édition dans le navigateur | Serveur, base de données, mises à jour | — |
| Créateurs en ligne | Édition visuelle | Compte ; offres gratuites souvent limitées | — |

Hébergeurs gratuits : **Cloudflare Pages** (par défaut) et **Netlify** conviennent à une activité ; **GitHub Pages** [n’est pas prévu pour héberger un commerce en ligne](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), et WiBi le signale. Un nom de domaine personnel est facultatif et payant chez un bureau d’enregistrement.

## Ligne de commande : le mode autonome

```sh
cd wibi
node wibi.mjs examples/boulangerie.json --out out   # un site
node wibi.mjs my-clients/ --out out --watch         # reconstruit chaque configuration modifiée
node tools/build.mjs                                # reconstruit dist/WiBi.html
node --test tests/test.mjs
```

Node.js 18+, aucune dépendance.

## Limites

- Sites vitrines : pas de paiement en ligne, de comptes ni de base de données.
- Les pages légales sont des modèles fondés sur les obligations françaises ([source](https://www.economie.gouv.fr/entreprises/site-internet-mentions-obligatoires)). Elles ne constituent pas un conseil juridique.
- Vérifiez les coordonnées de l’hébergeur avant publication.
- Le score compte les contrôles de WiBi ; ce n’est pas un audit externe.

## Licence

© VTLO — [MIT](LICENSE).
