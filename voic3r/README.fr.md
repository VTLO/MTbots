<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-voic3r.webp"><img src="../assets/banner-voic3r.svg" alt="MTbots — Voic3r" width="86%"></picture> <a href="README.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-fr.svg"><img src="../assets/switch-fr.svg" alt="Read in English" width="10.7%"></picture></a></p>

# Voic3r — MTbot#2

**Des voix naturelles lisent ce que vous écrivez ou dictez**, sur votre propre appareil. Cloner votre voix est une option.

**À quoi il sert :** la narration de publicités, vidéos produit, formations ou messages d’accueil, sans payer un comédien voix à chaque enregistrement. Écoutez le résultat avant de le publier.

## Démarrer

1. Téléchargez [**Voic3r.zip**](https://github.com/VTLO/MTbots/raw/main/voic3r/dist/Voic3r.zip), extrayez-le, double-cliquez sur `Voic3r.html` (ou installez l’[APK Android](https://github.com/VTLO/MTbots/releases)).
2. Écrivez votre texte, ou appuyez sur **Dicter** et parlez.
3. Appuyez une fois sur **Installer les voix** (401 Mo, Wi-Fi conseillé). La dictée demande ses 78 Mo à la première utilisation.
4. Choisissez l’une des dix voix, le débit et la qualité, appuyez sur **Parler**, téléchargez le WAV.

## Ce qu’il y a dedans

| Tâche | Moteur | Tourne | Langues |
|---|---|---|---|
| Lecture à voix haute | [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) (neuronal), dix voix | sur l’appareil | 31, dont le français et l’anglais |
| Dictée | [Whisper base](https://huggingface.co/onnx-community/whisper-base) (neuronal) | sur l’appareil | français, anglais, espagnol, allemand, italien, portugais, néerlandais |
| Votre voix (option) | le code de Voic3r : des morceaux de vos enregistrements | sur l’appareil | français, anglais |

Les deux modèles sont téléchargés depuis Hugging Face, vérifiés fichier par fichier (SHA-256) et gardés dans le navigateur. Vos textes et enregistrements ne sont envoyés nulle part. Sans compte, sans clé d’API, sans frais.

Voic3r 2.0 utilise des modèles neuronaux (IA) pour la lecture et la dictée ; les versions précédentes n’en utilisaient pas.

## Limites

- La première installation est lourde, et charger les voix demande environ 1 Go de mémoire libre : un téléphone ancien peut échouer.
- La vitesse dépend de la machine. Sur un serveur de test à deux cœurs, une seconde d’audio demandait entre une et une seconde et demie en qualité « Naturel ».
- « Supertonic 3 » a été retenu comme la meilleure option multilingue naturelle capable de tourner dans une page au moment de l’écriture ; c’est un choix, pas un banc d’essai de notre part.
- La dictée peut mal entendre les noms et les chiffres : relisez le texte.

## Votre propre voix (option)

Ouvrez **En option : utiliser votre propre voix**, cochez la case d’autorisation, lisez les phrases ou importez des WAV, **Cloner cette voix**, puis choisissez **Ma voix**. Ce n’est pas un clonage neuronal : il réutilise vos sons enregistrés, demande environ 15 minutes d’audio pour vous ressembler et reste en dessous des voix naturelles. Sous 4 minutes, vous obtenez une synthèse robotique à votre hauteur. Mesuré en français (corpus SIWIS, Whisper small, part des mots mal compris) : 15 min 23 %, 2 min 64 %, enregistrement humain d’origine 4 %.

## Ligne de commande

```sh
cd voic3r
node voic3r.mjs setup                       # les voix naturelles, une fois
node voic3r.mjs say --text "Bonjour à tous" --lang fr --voice F2 --out salut.wav
node voic3r.mjs setup --dictation
node voic3r.mjs dictate --in moi.wav --lang fr
node voic3r.mjs clone --list takes/list.txt --lang fr --voice moi.voic3r --consent    # option
node voic3r.mjs say --my moi.voic3r --text "Bonjour" --out moi.wav
node tools/build.mjs                        # reconstruit dist/
node --test tests/*.mjs
```

Node.js 22.2+.

## Bon usage

L’audio est généré par une machine : dites-le quand vous le publiez. Ne clonez que votre voix, ou celle d’une personne qui est d’accord. Pas d’usurpation. Un fichier `.voic3r` contient vos enregistrements : traitez-le comme votre voix.

## Licences

Voic3r : © VTLO — [MIT](../LICENSE). Modèle de voix : Supertonic 3, © Supertone Inc., [BigScience OpenRAIL-M](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE) (usage commercial permis, avec restrictions d’usage). Code de lecture adapté de l’exemple de Supertone (MIT). Modèle de dictée : Whisper, © OpenAI (MIT). ONNX Runtime, © Microsoft ([MIT](src/vendor/NOTICE-onnxruntime.txt)). CMUdict, © Carnegie Mellon University ([notice](src/vendor/NOTICE-cmudict.txt)). Police : Poppins ([OFL](src/vendor/LICENSE-poppins)).
