<p align="center"><img src="../assets/banner-voic3r.svg" alt="MTbots — Voic3r" width="86%"> <a href="README.fr.md"><img src="../assets/switch-en.svg" alt="Lire en français" width="10.7%"></a></p>

# Voic3r — MTbot#2

Record a voice, then make it say any text. **Code only**: no AI, no neural model, no API, no network.

## Get started

1. Download [**Voic3r.zip**](https://github.com/VTLO/MTbots/raw/main/voic3r/dist/Voic3r.zip), extract it, double-click `Voic3r.html`.
2. Tick the permission box. Buttons are icons: hover one for its name, or press **?** for the guide.
3. Read the sentences aloud in a quiet room, or import WAV files with a `name.wav|exact words` list.
4. Press the **wave** button to clone, type a text, press **▶**. Download the WAV, or save the voice as `.voic3r`.

If your browser refuses the microphone on a local file, record with any app and import the files.

## How it compares with OmniVoice

It borrows the workflow of [OmniVoice](https://github.com/k2-fsa/OmniVoice) (reference audio + transcript → any text), not its method. OmniVoice is a neural model that clones from a few seconds. Voic3r is signal processing, and **needs far more audio for far less realism**.

| Step | What Voic3r does |
|---|---|
| Listen | pitch, range, speaking rate, long-term spectrum |
| Align | synthesises your transcript itself, then time-warps it onto your recording to locate each sound |
| Cut | each sound becomes two halves, kept with their neighbours |
| Select | picks the chain of halves with the smoothest joins |
| Reshape | moves pitch and length to the new sentence, period by period |

## Measured

French, one human speaker ([SIWIS](https://datashare.ed.ac.uk/handle/10283/2353) corpus, studio recording, CC BY 4.0), 10 sentences absent from the reference. Figure: share of words a speech recogniser (Whisper small) got wrong. Lower is better.

| Reference audio | Method | Words wrong |
|---|---|---|
| Original human recording | — | 4 % |
| 15 minutes | your sounds | 23 % |
| 2 minutes | your sounds | 64 % |
| 30 seconds | your sounds | 83 % |
| 30 seconds | shaped synthesiser | 43 % |

So under 4 minutes Voic3r switches by default to its **shaped synthesiser**: clearer, but robotic, sharing only your pitch and timbre. Above that it uses your own sounds.

This measures intelligibility, **not likeness**. A home microphone will do worse than a studio. English was not measured on a human voice.

## Command line

```sh
cd voic3r
node voic3r.mjs clone --list takes/list.txt --lang fr --voice me.voic3r --consent
node voic3r.mjs say --voice me.voic3r --text "Bonjour à tous" --out hello.wav
node tools/build.mjs          # rebuild dist/
node --test tests/test.mjs
```

Node.js 22.2+. CLI input is WAV; `list.txt` holds one `file.wav|words` per line.

## Limits

- French and English. French pronunciation follows rules and will miss some names.
- Intonation is rule-based: flat compared with a person.
- About 15 minutes of audio: cloning took about 50 s and the first sentences several seconds on the test machine.
- A `.voic3r` file contains your recordings. Treat it as your voice.

## Use it fairly

Clone your own voice, or one whose owner agreed. Say that the audio is synthetic when someone could believe otherwise.

## Licence

© VTLO — [MIT](../LICENSE). Pronouncing dictionary: CMUdict, © Carnegie Mellon University ([notice](src/vendor/NOTICE-cmudict.txt)). Font: Poppins ([OFL](src/vendor/LICENSE-poppins)).
