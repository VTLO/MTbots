<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-teamwork.webp"><img src="../assets/banner-teamwork.svg" alt="MTBots_Teamwork" width="100%"></picture></p>

<p align="center"><a href="README.md">Read in English</a></p>

# ∇TLO MTBots_Teamwork

Les sept MTbots fonctionnels dans **une seule application hors ligne**. Utilisez chaque bot seul, ou envoyez une fiche d'entreprise dans toute la chaîne. Sans cloud, sans clé d’API, sans abonnement. Seul Voic3r utilise des modèles neuronaux (IA), pour ses voix naturelles et la dictée, téléchargés sur demande.

## Démarrer

- **Ordinateur :** téléchargez [MTBots_Teamwork.zip](https://github.com/VTLO/MTbots/raw/main/MTBots_Teamwork/dist/MTBots_Teamwork.zip), extrayez-le, double-cliquez sur `MTBots_Teamwork.html`.
- **Android :** installez l’APK depuis la [version publiée MTBots_Teamwork](https://github.com/VTLO/MTbots/releases/tag/MTBots_Teamwork-v1.0.0).

## Contenu

| Onglet | Ce que vous obtenez |
|---|---|
| HQ | L'équipe, une carte par bot |
| #1 à #7 | Chaque bot complet, tel que publié seul, avec son guide en français et en anglais |
| #8 à #10 | Places vides : pas encore construits |
| ▶ Pipeline | Un aperçu de test de la chaîne complète |

## Aperçu de la chaîne

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-teamwork-fr.svg"><img src="../assets/flow-teamwork-fr.svg" alt="La fiche, puis les sept bots, puis un zip" width="100%"></picture></p>

Indiquez un nom d'entreprise, un métier, une ville et des services, puis appuyez sur **Lancer**. Chaque étape fait tourner le moteur du bot :

1. **WiBi** construit le site.
2. **Voic3r** lit votre accroche avec une voix naturelle si vous avez installé les voix dans l’onglet #2, sinon avec sa voix de synthèse intégrée.
3. **Mark3ter** rédige le pack marketing.
4. **ProCh3ck** lit le registre public des entreprises, seulement si vous cochez **aller en ligne**.
5. **M3diaWorkshop** dessine une affiche et encode une courte vidéo promo.
6. **GateKeep3r** audite le site de l'étape 1 et scelle une copie propre.
7. **Xp3rt_Dev** écrit les projets Android et iOS. Il vous reste à publier vos pages de confidentialité et d'assistance.

Le tout se télécharge en un seul zip, avec un rapport.

## À savoir

- C'est un **aperçu** : la chaîne s'arrête au #7 tant que les #8 à #10 n'existent pas.
- La fiche est courte : Mark3ter et Xp3rt_Dev vont plus loin depuis leurs propres onglets.
- Le fichier pèse environ 16 Mo, surtout à cause du moteur vidéo de M3diaWorkshop. Il faut un navigateur récent.
- Licence : GPL-3.0, voir [NOTICE.txt](NOTICE.txt) pour la licence de chaque bot.

## Construire

```
npm ci && npm run build && npm test
```

À reconstruire après tout changement d'un bot ; les tests échouent tant que l'application contient une copie ancienne.
