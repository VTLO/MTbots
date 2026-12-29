<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-m3diaworkshop.webp"><img src="../assets/banner-m3diaworkshop.svg" alt="MTbots — M3diaWorkshop" width="86%"></picture> <a href="README.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-fr.svg"><img src="../assets/switch-fr.svg" alt="Read in English" width="10.7%"></picture></a></p>

# MTbot#5 · M3diaWorkshop — Atelier média

Un clip, un son ou une image en entrée, des packs média prêts en sortie, plus 84 runners ffmpeg sur un plateau de tournage. **Du code seulement** : sans IA, sans clé d’API, sans jetons, sans frais.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-m3diaworkshop-fr.svg"><img src="../assets/flow-m3diaworkshop-fr.svg" alt="Déposer un fichier, choisir un pack, action, télécharger" width="100%"></picture></p>

<p align="center"><img src="../assets/m3diaworkshop.jpg" alt="M3diaWorkshop" width="70%"></p>

## Démarrer

1. Téléchargez [**M3diaWorkshop.zip**](https://github.com/VTLO/MTbots/raw/main/m3diaworkshop/dist/M3diaWorkshop.zip), extrayez-le, double-cliquez sur `M3diaWorkshop.html`. Il fonctionne hors ligne et vos fichiers restent sur votre ordinateur.
2. Déposez une vidéo, un son ou une image sur le plateau.
3. Cliquez sur **ACTION** sur un pack, ou tournez tous les packs, puis téléchargez le zip.
4. Pour un travail précis, ouvrez **le rack** : choisissez un runner, tournez les boutons, modifiez la commande si besoin.

## Les packs

| Média | Packs |
|---|---|
| Vidéo | réseaux, YouTube, rushes (plans longs), master (montage final), livraison, inspection |
| Son | podcast, contrôle audio |
| Image | photo (clip, miniature, vertical, GIF) |

## En ligne de commande : le bot autonome

```sh
cd m3diaworkshop
node m3diaworkshop.mjs auto clip.mp4 --out out                     # tous les packs adaptés
node m3diaworkshop.mjs run crf --in input=clip.mp4 --set crf=28    # un seul runner
node m3diaworkshop.mjs watch rushes --pack rushes                  # traite chaque nouveau fichier
npm install && node tools/build.mjs                                # reconstruit dist/
node --test tests/test.mjs
```

Il faut Node.js 18+ et ffmpeg installé.

## Limites

- Le moteur du navigateur est bien plus lent que ffmpeg installé et limité par la mémoire : utilisez la ligne de commande pour les fichiers longs ou lourds.
- Dans le navigateur, le WebM VP9 et la diffusion RTMP sont réservés à la ligne de commande, et les suites d’images sortent en PNG.
- Il applique des recettes fixes. Il ne choisit pas les plans et ne monte pas à votre place.

## Crédits

Recettes issues de [VTLOffmp3g](https://github.com/VTLO/VTLOffmp3g). Cœur [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) embarqué (**GPL**) ; [police DejaVu](src/LICENSE-DejaVu.txt). Ce dossier est sous [GPL-3.0](LICENSE).
