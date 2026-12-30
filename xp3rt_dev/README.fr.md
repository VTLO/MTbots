<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-xp3rt.webp"><img src="../assets/banner-xp3rt.svg" alt="MTbots — Xp3rt_Dev" width="86%"></picture> <a href="README.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-fr.svg"><img src="../assets/switch-fr.svg" alt="Read in English" width="10.7%"></picture></a></p>

# Xp3rt_Dev — MTbot#7

Le développeur senior de l’escouade : décrivez votre activité, recevez des apps **Android et iOS** natives avec leurs tests, le dossier store et une note pour les publier. **Que du code** : pas d’IA, pas de clé API, aucun frais, hors ligne. Premier du **Rogue Squadron** (#7 à #10), la section de tête du TeamWork3r MTbots, nommée en mémoire du raid de Luke.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-xp3rt-fr.svg"><img src="../assets/flow-xp3rt-fr.svg" alt="Cadrer, construire, tester, publier" width="100%"></picture></p>

<p align="center"><img src="../assets/xp3rt.jpg" alt="Xp3rt_Dev" width="70%"></p>

## Démarrer

1. Téléchargez [**Xp3rt_Dev.zip**](https://github.com/VTLO/MTbots/raw/main/xp3rt_dev/dist/Xp3rt_Dev.zip), extrayez-le, double-cliquez sur `Xp3rt_Dev.html`.
2. **Cadrer** : décrivez votre activité (ou **Charger l’exemple**). **Construire** : lancez l’équipe et téléchargez votre dossier.
3. Décompressez-le et suivez `A-LIRE-FINALISER.md`.

## L’équipe

Huit rôles codés s’enchaînent avec des portes : un nom, un identifiant ou un e-mail invalide arrête la chaîne ; une exigence store manquante met le dossier **en attente**.

| Rôle | Ce qu’il livre |
|---|---|
| Chef de produit | périmètre trié Must / Should / Won’t |
| Designer | icônes monogramme aux tailles des stores, texte lisible |
| Architecte | note d’architecture et backlog |
| Ingénieur Android | projet Kotlin + Jetpack Compose, tests, bundle à signer |
| Ingénieur iOS | app SwiftUI, projet Xcode, tests, manifeste de confidentialité |
| QA et revue store | contrôles des règles Google Play et App Store, avec leur source officielle |
| Sécurité | audit du code généré par le moteur GateKeep3r |
| Responsable de livraison | textes store, politique de confidentialité, réponses aux formulaires, workflow GitHub, note, zip |

Votre app peut contenir : services avec recherche et favoris, demande qui prépare un e-mail, liste personnelle, questions-réponses, contact et confidentialité. Sans compte, sans publicité, sans suivi.

## Vos propres écrans (Android)

Un titre puis un champ par ligne ; chaque écran devient réel : ajouter, modifier, supprimer, chercher, trier, totaux, calculs, export et import CSV, le tout gardé sur le téléphone.

```
# Devis
Client*: texte
Heures: nombre
Taux: prix
Total: = Heures * Taux
État: choix(Brouillon, Envoyé, Payé)
```

Types : texte, long, nombre, prix, date, oui/non, choix(a, b), téléphone, email, ou `=` une formule. Idées prêtes : rendez-vous, stock, devis et chantiers, dépenses, entraînement. Jusqu’à 6 écrans de 12 champs.

## Votre propre Kotlin (Android, facultatif)

Jusqu’à **3 blocs**, chacun de **200 lignes**, **8 000 caractères** et **120 caractères par ligne** au maximum. Chaque bloc affiche un écran `@Composable fun MonOutil()` dans « Mes outils ». Compose, `java.time/util/math/text` et les bases de Kotlin seulement ; réseau, fichiers, réflexion, autres apps et caractères cachés sont refusés. Vous devez cocher que vous avez lu le code (`--accept-custom-code` en ligne de commande). **Le contrôle ne prouve pas qu’un code est sûr**, et un bloc qui ne compile pas arrête la construction.

## Règles store utilisées (relevées le 30 décembre 2026)

- Google Play : cible Android 16 (API 36) ; Android App Bundle ; un compte personnel créé après le 13 novembre 2023 exige 12 testeurs pendant 14 jours.
- App Store : compilation avec Xcode 26 ou plus ; à partir d’avril 2027, Xcode 27 et iOS 15 ou plus (les apps générées visent iOS 16).

Les stores changent leurs règles : après 90 jours le bot demande de revérifier les sources.

## Ligne de commande

```sh
cd xp3rt_dev
node xp3rt.mjs new brief.json          # exemple à modifier
node xp3rt.mjs plan brief.json         # périmètre et contrôles
node xp3rt.mjs build brief.json --out out
node --test tests/test.mjs
```

Node.js 22 ou plus. Code de sortie 0 prêt, 2 en attente, 1 arrêté.

## Preuve

Le 30 décembre 2026, les apps d’exemple générées, dont une en français bourrée de caractères piégeux, ont été compilées et testées sur GitHub : Android (bundle et lint) et iOS (simulateur Xcode 26.6). Le [workflow](https://github.com/VTLO/MTbots/actions/workflows/xp3rt-dev.yml) se relance quand le générateur change.

## Limites

- Des apps professionnelles et de suivi, pas n’importe quelle app : ni comptes, paiements, serveur, synchronisation, caméra ni notifications. Écrans et code personnels : Android seulement pour l’instant.
- Restent à vous : les comptes développeur, la signature, les captures, les essais sur vrais téléphones et l’envoi. Signer pour iOS demande un Mac avec Xcode.
- Google et Apple décident de la publication. Une app trop pauvre peut être refusée (règle 4.2 de l’App Store) : mettez du vrai contenu.
- L’icône est un simple monogramme : remplacez-la par votre logo si vous en avez un.

MIT © VTLO. Le projet Android généré inclut le Gradle Wrapper (Apache-2.0).
