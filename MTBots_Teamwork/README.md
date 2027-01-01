<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-teamwork.webp"><img src="../assets/banner-teamwork.svg" alt="MTBots_Teamwork" width="100%"></picture></p>

<p align="center"><a href="README.fr.md">Lire en français</a></p>

# ∇TLO MTBots_Teamwork

The seven working MTbots in **one offline app**. Use each bot on its own, or send one business brief down the chain. No cloud, no API key, no fee. Only Voic3r uses neural (AI) models, for its natural voices and dictation, downloaded on request.

## Get started

- **Computer:** download [MTBots_Teamwork.zip](https://github.com/VTLO/MTbots/raw/main/MTBots_Teamwork/dist/MTBots_Teamwork.zip), extract it, double-click `MTBots_Teamwork.html`.
- **Android:** install the APK from the [MTBots_Teamwork release](https://github.com/VTLO/MTbots/releases/tag/MTBots_Teamwork-v1.0.0).

## What is inside

| Tab | What you get |
|---|---|
| HQ | The line-up, with one card per bot |
| #1 to #7 | Each bot complete, as released on its own, with its guide in English and French |
| #8 to #10 | Empty seats: not built yet |
| ▶ Pipeline | A test preview of the full chain |

## Pipeline preview

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-teamwork-en.svg"><img src="../assets/flow-teamwork-en.svg" alt="Brief, then the seven bots, then one zip" width="100%"></picture></p>

Fill in a business name, trade, city and services, then press **Launch**. Each step runs that bot's own engine:

1. **WiBi** builds the website.
2. **Voic3r** reads your tagline with a natural voice if you installed the voices in tab #2, otherwise with its built-in synthetic voice.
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
