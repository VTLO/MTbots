<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-gatekeep3r.webp"><img src="../assets/banner-gatekeep3r.svg" alt="MTbots — GateKeep3r" width="86%"></picture> <a href="README.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-fr.svg"><img src="../assets/switch-fr.svg" alt="Read in English" width="10.7%"></picture></a></p>

# GateKeep3r — MTbot#6

Le gardien de vos données et de ce que les autres bots produisent : rien ne part en ligne avant son feu vert. **Du code seul** : sans IA, sans clé d’API, sans frais, hors ligne.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-gatekeep3r-fr.svg"><img src="../assets/flow-gatekeep3r-fr.svg" alt="Déposer, six postes, version sûre, sceller" width="100%"></picture></p>

<p align="center"><img src="../assets/gatekeep3r.jpg" alt="GateKeep3r" width="70%"></p>

## Démarrer

1. Téléchargez [**GateKeep3r.zip**](https://github.com/VTLO/MTbots/raw/main/gatekeep3r/dist/GateKeep3r.zip), extrayez-le, double-cliquez sur `GateKeep3r.html`.
2. Déposez le zip ou le dossier que vous allez publier (ou **Essayer la démo**).
3. Corrigez ce qui est rouge, puis prenez la **Version sûre** et **Scellez**-la.

## Les six postes

| Poste | Ce qui est recherché |
|---|---|
| Clés et mots de passe | clés privées, clés de services, jetons, mots de passe écrits dans les fichiers (toujours masqués) |
| Données personnelles | fichiers privés dans le dossier public, listes d’adresses ou de téléphones, IBAN et cartes |
| Durcissement web | http, formulaires, scripts externes sans intégrité, CSP, en-têtes, `security.txt` |
| Sûreté du code | `eval`, HTML variable, messages sans origine, jetons stockés, requêtes et commandes concaténées |
| Chaîne logicielle | versions non fixées, scripts d’installation, réglages CI risqués |
| Métadonnées médias | position GPS et détails cachés dans photos et vidéos |

La version sûre est une **copie** : fichiers privés écartés, métadonnées des JPEG et PNG retirées, fichier `_headers` ajouté. Elle est refusée tant qu’un point critique ou élevé reste. La position dans une vidéo est signalée, pas retirée.

## Coffre scellé

Sept étapes, et l’arrêt au premier échec : rien n’est dit scellé si tout ne passe pas.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-gatekeep3r-vault-fr.svg"><img src="../assets/flow-gatekeep3r-vault-fr.svg" alt="Porte, copie propre, empreintes, signature, chiffrement, essai de restauration, registre" width="60%"></picture></p>

- **Signé** avec votre propre clé (ECDSA P-256). La partie privée est chiffrée par votre phrase secrète.
- **Chiffré** : sauvegarde de vos fichiers (AES-256-GCM, PBKDF2-SHA-256, 600 000 tours), ouverte une fois pour prouver qu’elle rend les mêmes fichiers.
- **Vérifié** contre l’empreinte que vous avez notée : un certificat re-signé par un tiers est refusé.
- **Chaîné** : chaque certificat renvoie au précédent.

Dans la page, ouvrez **Coffre scellé**. En ligne de commande :

```sh
node gatekeep3r.mjs keygen --key ../seal-key.json
node gatekeep3r.mjs guard ../my-site --key ../seal-key.json --out ../vault
node gatekeep3r.mjs check ../my-site ../vault/seal-0001.certificate.json --fingerprint XXXX-...
node gatekeep3r.mjs restore ../vault/seal-0001.gk3v --out ../restored
node gatekeep3r.mjs ledger --out ../vault --fingerprint XXXX-...
```

Ce qu’il ne fait pas : il détecte une altération, il ne l’empêche pas. Phrase secrète perdue, coffre perdu. Gardez la clé, l’empreinte et le coffre à des endroits distincts. Le certificat liste les noms de fichiers en clair. `.git` et `node_modules` ne sont pas dans le coffre. La suppression des derniers sceaux d’un registre n’est pas détectée. Aucun audit de sécurité indépendant n’a été fait.

## AgentsOnDuty : les patrouilles

- **Interrupteur activé** : une patrouille complète démarre (audit, comparaison avec le sceau précédent, répétition de la version sûre, nouveau sceau, rapport). **Arrêté** coupe les patrouilles quotidiennes.
- **Chaque jour** : une patrouille à l’heure choisie, avec une vue sur 30 jours où ignorer des jours. **Ajouter à mon agenda** exporte un fichier `.ics`.
- **Rapport** : trois feux à gyrophare et quatre degrés (Dangereux, Alerte, À surveiller, Sécurisé), les suspects, puis le détail poste par poste. Tout vert quand rien ne dépasse « faible ».

La page ne patrouille que lorsqu’elle est ouverte. Sur Chrome ou Edge (ordinateur), vous pouvez choisir un dossier, relu à chaque patrouille ; ailleurs elle contrôle la copie chargée, perdue au rechargement. Pour patrouiller sans la page :

```sh
node gatekeep3r.mjs patrol ../mon-site --out garde --daily 09:00   # reste en service, Ctrl+C pour arrêter
node gatekeep3r.mjs patrol ../mon-site --out garde --scheduled     # pour cron ou le Planificateur de tâches
```

Exemple de ligne cron : `0 9 * * * cd /chemin/gatekeep3r && node gatekeep3r.mjs patrol /chemin/site --out /chemin/garde --scheduled`

## Ligne de commande

```sh
cd gatekeep3r
node gatekeep3r.mjs scan ../mon-site --out rapport --lang fr   # ajouter --watch pour surveiller
node gatekeep3r.mjs release ../mon-site --out sortie
node gatekeep3r.mjs seal sortie/safe-release.zip --out sceaux
node gatekeep3r.mjs verify sortie/safe-release.zip sceaux/seal.json
node gatekeep3r.mjs chain ../packs-des-bots --out chaine        # un audit et un sceau par pack
node gatekeep3r.mjs token                                       # puis publier le jeton sur votre site
node gatekeep3r.mjs live votre-domaine.fr
```

Node.js 22.2+, aucune dépendance pour l’exécution. Code de sortie 2 quand la porte est fermée.

**Contrôle en ligne** : uniquement pour votre propre site. Il refuse tant que votre jeton n’est pas publié sur le domaine, puis se limite à quelques lectures.

## Limites

- Contrôles par motifs : des faux positifs et des oublis sont possibles.
- Les fichiers texte de plus de 4 Mo ne sont pas lus (le rapport le signale).
- Ce n’est ni un test d’intrusion, ni une certification, ni un avis juridique.
- Un sceau prouve qu’un fichier n’a pas changé seulement si le sceau est gardé ailleurs.
