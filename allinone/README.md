<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-allinone.webp"><img src="../assets/banner-allinone.svg" alt="MTbots all-in-one" width="100%"></picture></p>

<p align="center"><a href="README.fr.md">Lire en français</a></p>

# ∇TLO MTbots — All-in-one

The seven working MTbots in **one offline app**. Use each bot on its own, or send one business brief down the chain. Code only: no AI, no API key, no fee.

## Get started

- **Computer:** download [MTbots.zip](https://github.com/VTLO/MTbots/raw/main/allinone/dist/MTbots.zip), extract it, double-click `MTbots.html`.
- **Android:** download `allinone-apk` from the latest run of the [MTbots all-in-one APK](https://github.com/VTLO/MTbots/actions/workflows/apk-allinone.yml) workflow, unzip it and install the APK.

## What is inside

| Tab | What you get |
|---|---|
| HQ | The line-up, with one card per bot |
| #1 to #7 | Each bot complete, as released on its own, with its guide in English and French |
| #8 to #10 | Empty seats: not built yet |
| ▶ Pipeline | A test preview of the full chain |

## Pipeline preview

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-allinone-en.svg"><img src="../assets/flow-allinone-en.svg" alt="Brief, then the seven bots, then one zip" width="100%"></picture></p>

Fill in a business name, trade, city and services, then press **Launch**. Each step runs that bot's own engine:

1. **WiBi** builds the website.
2. **Voic3r** speaks your tagline with its built-in synthetic voice (your cloned voice stays in tab #2).
3. **Mark3ter** writes the marketing pack.
4. **ProCh3ck** reads the public French business register, only if you tick **go online**.
5. **M3diaWorkshop** draws a poster and encodes a short promo video.
6. **GateKeep3r** audits the website from step 1 and seals a clean copy.
7. **Xp3rt_Dev** writes the Android and iOS projects. You still have to publish your privacy and support pages.

Everything downloads as one zip, with a report.

## Good to know

- It is a **preview**: the chain stops at #7 until #8 to #10 exist.
- The brief is short: Mark3ter and Xp3rt_Dev go further from their own tabs.
- The file is about 16 MB, mostly the video engine of M3diaWorkshop. It needs a recent browser.
- Licence: GPL-3.0, see [NOTICE.txt](NOTICE.txt) for the licence of each bot.

## Build

```
npm ci && npm run build && npm test
```

Rebuild it after any bot changes; the tests fail while the app holds an older copy.
