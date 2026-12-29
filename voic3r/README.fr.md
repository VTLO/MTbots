<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-voic3r.webp"><img src="../assets/banner-voic3r.svg" alt="MTbots — Voic3r" width="86%"></picture> <a href="README.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-fr.svg"><img src="../assets/switch-fr.svg" alt="Read in English" width="10.7%"></picture></a></p>

# Voic3r — MTbot#2

Enregistrez une voix, puis faites-lui dire n’importe quel texte. **Du code uniquement** : sans IA, sans réseau de neurones, sans API, sans réseau.

**À quoi il sert :** la narration vocale de vos publicités, vidéos produit et autres supports commerciaux. Écrivez ce qui doit être dit : Voic3r le prononce avec votre voix, ou celle d’une personne qui est d’accord, sans avoir à payer un comédien voix ou un présentateur à chaque enregistrement. Écoutez le résultat avant de le publier.

## Démarrer

1. Téléchargez [**Voic3r.zip**](https://github.com/VTLO/MTbots/raw/main/voic3r/dist/Voic3r.zip), extrayez-le, double-cliquez sur `Voic3r.html`.
2. Cochez la case d’autorisation. Ouvrez le guide avec **?**.
3. Lisez les phrases à voix haute dans une pièce calme, ou importez des WAV avec une liste `nom.wav|mots exacts`.
4. **Cloner cette voix**, tapez un texte, **Parler**. Téléchargez le WAV ou gardez la voix en `.voic3r`.

Si le navigateur refuse le micro sur un fichier local, enregistrez avec une autre application et importez les fichiers.

## Mesures

Français, une seule voix humaine (corpus [SIWIS](https://datashare.ed.ac.uk/handle/10283/2353), studio, CC BY 4.0), 10 phrases absentes de la référence. Chiffre : part des mots mal compris par une reconnaissance vocale (Whisper small). Plus bas est meilleur.

| Audio de référence | Méthode | Mots mal compris |
|---|---|---|
| Enregistrement humain d’origine | — | 4 % |
| 15 minutes | vos sons | 23 % |
| 2 minutes | vos sons | 64 % |
| 30 secondes | vos sons | 83 % |
| 30 secondes | synthèse teintée | 43 % |

Sous 4 minutes, Voic3r passe donc par défaut en **synthèse teintée** : plus nette mais robotique, avec seulement votre hauteur et votre timbre. Au-delà, il utilise vos propres sons.

Ces chiffres mesurent l’intelligibilité, **pas la ressemblance**. Un micro de salon fera moins bien qu’un studio. L’anglais n’a pas été mesuré sur une voix humaine.

## Ligne de commande

```sh
cd voic3r
node voic3r.mjs clone --list takes/list.txt --lang fr --voice moi.voic3r --consent
node voic3r.mjs say --voice moi.voic3r --text "Bonjour à tous" --out salut.wav
node tools/build.mjs          # reconstruit dist/
node --test tests/test.mjs
```

Node.js 22.2+. La ligne de commande lit du WAV ; `list.txt` contient une ligne `fichier.wav|mots` par prise.

## Bon usage

Clonez votre voix, ou celle d’une personne qui est d’accord. Dites que l’audio est synthétique quand on pourrait croire le contraire. Un fichier `.voic3r` contient vos enregistrements : traitez-le comme votre voix.

## Licence

© VTLO — [MIT](../LICENSE). Dictionnaire de prononciation : CMUdict, © Carnegie Mellon University ([notice](src/vendor/NOTICE-cmudict.txt)). Font: Poppins ([OFL](src/vendor/LICENSE-poppins)).
