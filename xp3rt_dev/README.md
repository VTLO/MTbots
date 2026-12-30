<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-xp3rt.webp"><img src="../assets/banner-xp3rt.svg" alt="MTbots — Xp3rt_Dev" width="86%"></picture> <a href="README.fr.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-en.svg"><img src="../assets/switch-en.svg" alt="Lire en français" width="10.7%"></picture></a></p>

# Xp3rt_Dev — MTbot#7

The senior developer of the squad: describe your business, get native **Android and iOS** apps with their tests, store pack and a How-To to publish them. **Code only**: no AI, no API key, no fee, offline. First of the **Rogue Squadron** (#7 to #10), the leading section of the MTbots TeamWork3r, named in memory of Luke's run.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-xp3rt-en.svg"><img src="../assets/flow-xp3rt-en.svg" alt="Plan, build, test, publish" width="100%"></picture></p>

<p align="center"><img src="../assets/xp3rt.jpg" alt="Xp3rt_Dev" width="70%"></p>

## Get started

1. Download [**Xp3rt_Dev.zip**](https://github.com/VTLO/MTbots/raw/main/xp3rt_dev/dist/Xp3rt_Dev.zip), extract it, double-click `Xp3rt_Dev.html`.
2. **Plan**: describe your business (or **Load the example**). **Build**: run the squad and download your pack.
3. Unzip the pack and follow `HOW-TO-FINALIZE.md`.

## The squad

Eight coded roles run in order, with gates: an invalid name, app ID or e-mail stops the line; a missing store requirement puts the pack **on hold**.

| Role | What it hands over |
|---|---|
| Product lead | scope sorted Must / Should / Won't |
| Designer | monogram icons in store sizes, readable text colour |
| Architect | short architecture note and backlog |
| Android engineer | Kotlin + Jetpack Compose project, unit tests, signed-bundle setup |
| iOS engineer | SwiftUI app, Xcode project, unit tests, privacy manifest |
| QA and store review | checks against Google Play and App Store rules, each with its official source |
| Security | GateKeep3r engine audit of the generated code |
| Release manager | store texts, privacy policy page, forms answers, GitHub build workflow, How-To, zip |

Your app can have: services with search and favourites, a request builder that opens a ready e-mail, a personal checklist, questions and answers, contact and privacy screens. No account, no ads, no tracking.

## Your own screens (Android)

Write one title and one field per line; each screen becomes real: add, edit, delete, search, sort, totals, calculations, CSV export and import, all kept on the phone.

```
# Quotes
Client*: text
Hours: number
Rate: money
Total: = Hours * Rate
Status: choice(Draft, Sent, Paid)
```

Types: text, long, number, money, date, yesno, choice(a, b), phone, email, or `=` a formula. Ready ideas: bookings, stock, quotes and jobs, expenses, training log. Up to 6 screens of 12 fields.

## Your own Kotlin (Android, optional)

Up to **3 blocks**, each at most **200 lines**, **8,000 characters** and **120 characters per line**. Each block shows one `@Composable fun MyTool()` screen under "My tools". Compose, `java.time/util/math/text` and Kotlin basics only; network, files, reflection, other apps and hidden characters are refused. You must tick that you read the code (`--accept-custom-code` on the command line). **The scan cannot prove code is safe**, and a block that does not compile stops the build.

## Store rules used (read on 30 December 2026)

- Google Play: target Android 16 (API 36); Android App Bundle; personal accounts created after 13 November 2023 need 12 testers for 14 days.
- App Store: built with Xcode 26 or later; from April 2027, Xcode 27 and iOS 15 or later (generated apps target iOS 16).

Stores change their rules: after 90 days the bot asks you to check the sources again.

## Command line

```sh
cd xp3rt_dev
node xp3rt.mjs new brief.json          # example to edit
node xp3rt.mjs plan brief.json         # scope and checks
node xp3rt.mjs build brief.json --out out
node --test tests/test.mjs
```

Node.js 22 or later. Exit code 0 ready, 2 on hold, 1 stopped.

## Proof

On 30 December 2026 the generated sample apps, including a French one full of awkward characters, built and passed their unit tests on GitHub: Android (bundle and lint) and iOS (Xcode 26.6 simulator). The [workflow](https://github.com/VTLO/MTbots/actions/workflows/xp3rt-dev.yml) runs again when the generator changes.

## Limits

- Business and record-keeping apps, not any app: no accounts, payments, server, sync, camera or push notifications. Own screens and own code are Android only for now.
- You still open the developer accounts, sign, take screenshots, try it on real phones and submit. iOS signing needs a Mac with Xcode.
- Google and Apple decide what is published. A very thin app can be refused (App Store guideline 4.2): fill it with real content.
- The icon is a simple monogram: replace it with your logo if you have one.

MIT © VTLO. The generated Android project includes the Gradle Wrapper (Apache-2.0).
