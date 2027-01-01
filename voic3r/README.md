<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-voic3r.webp"><img src="../assets/banner-voic3r.svg" alt="MTbots — Voic3r" width="86%"></picture> <a href="README.fr.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-en.svg"><img src="../assets/switch-en.svg" alt="Lire en français" width="10.7%"></picture></a></p>

# Voic3r — MTbot#2

**Natural voices read what you write or dictate**, on your own device. Cloning a voice of your own is optional.

**What it is for:** narration for adverts, product videos, training or phone greetings, without paying a speaker for each recording. Listen to the result before you publish it.

## Get started

1. Download [**Voic3r.zip**](https://github.com/VTLO/MTbots/raw/main/voic3r/dist/Voic3r.zip), extract it, double-click `Voic3r.html` (or install the [Android APK](https://github.com/VTLO/MTbots/releases)).
2. Write your text, or press **Dictate** and speak.
3. Press **Install the voices** once (401 MB, Wi-Fi advised). Dictation asks for its own 78 MB the first time.
4. Pick one of ten voices, the speed and the quality, press **Speak**, download the WAV.

## What is inside

| Job | Engine | Runs | Languages |
|---|---|---|---|
| Reading aloud | [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) (neural), ten voices | on your device | 31, including French and English |
| Dictation | [Whisper base](https://huggingface.co/onnx-community/whisper-base) (neural) | on your device | French, English, Spanish, German, Italian, Portuguese, Dutch |
| Your own voice (optional) | Voic3r's own code: pieces of your recordings | on your device | French, English |

Both models are downloaded from Hugging Face, checked file by file (SHA-256) and kept in the browser. Your text and recordings are never sent anywhere. No account, no API key, no fee.

Voic3r 2.0 uses neural (AI) models for reading and dictation; earlier versions did not.

## Limits

- The first install is large, and loading the voices needs about 1 GB of free memory: older phones may fail.
- Speed depends on the machine. On a two-core test server, a second of audio took between one and one and a half seconds to create at "Natural" quality.
- "Supertonic 3" was chosen as the best natural multilingual option that runs in a page at the time of writing; that is a judgement, not a benchmark of ours.
- Dictation can mishear names and numbers: read the text over.

## Your own voice (optional)

Open **Optional: use a voice of your own**, tick the permission box, read the sentences or import WAV files, press **Clone this voice**, then choose **My voice**. This is not a neural clone: it reuses your recorded sounds, needs about 15 minutes of audio to sound like you, and stays below the natural voices. Under 4 minutes you get a robotic synthesiser at your pitch. Measured on French (SIWIS corpus, Whisper small, share of words misheard): 15 min 23 %, 2 min 64 %, original human recording 4 %.

## Command line

```sh
cd voic3r
node voic3r.mjs setup                       # the natural voices, once
node voic3r.mjs say --text "Hello there" --lang en --voice F2 --out hello.wav
node voic3r.mjs setup --dictation
node voic3r.mjs dictate --in me.wav --lang en
node voic3r.mjs clone --list takes/list.txt --lang fr --voice me.voic3r --consent    # optional
node voic3r.mjs say --my me.voic3r --text "Bonjour" --out me.wav
node tools/build.mjs                        # rebuild dist/
node --test tests/*.mjs
```

Node.js 22.2+.

## Use it fairly

The audio is machine-generated: say so when you publish it. Clone only your own voice, or one whose owner agreed. No impersonation. A `.voic3r` file contains your recordings: treat it as your voice.

## Licences

Voic3r: © VTLO — [MIT](../LICENSE). Voice model: Supertonic 3, © Supertone Inc., [BigScience OpenRAIL-M](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE) (commercial use allowed, with use restrictions). Reading code adapted from Supertone's example (MIT). Dictation model: Whisper, © OpenAI (MIT). ONNX Runtime, © Microsoft ([MIT](src/vendor/NOTICE-onnxruntime.txt)). CMUdict, © Carnegie Mellon University ([notice](src/vendor/NOTICE-cmudict.txt)). Font: Poppins ([OFL](src/vendor/LICENSE-poppins)).
