<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-mark3ter.webp"><img src="../assets/banner-mark3ter.svg" alt="MTbots — Mark3ter" width="86%"></picture> <a href="README.fr.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-en.svg"><img src="../assets/switch-en.svg" alt="Lire en français" width="10.7%"></picture></a></p>

# Mark3ter — MTbot#3

Describe a business in one line and get a marketing pack. **Code only**: no AI, no API, no network.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-mark3ter-en.svg"><img src="../assets/flow-mark3ter-en.svg" alt="" width="100%"></picture></p>

## Get started

1. Download [**Mark3ter.zip**](https://github.com/VTLO/MTbots/raw/main/mark3ter/dist/Mark3ter.zip), extract it, double-click `Mark3ter.html`.
2. Type one line: `Name, activity à City, site.fr, 800 €/mois, CPA cible 10 €`.
3. Press **Run the pipeline**. All 64 scripts execute in your browser.
4. Open a grey card, press **Use my data**, add your texts or CSV exports, run it again.
5. **Download the pack (.zip)**: a report, one folder per result and your project file.

The script names and results are in French: Mark3ter applies Google Ads rules for the French market. The interface switches between English and French.

## Your results and demonstrations

| | Green · your data | Grey · demonstration |
|---|---|---|
| Built from | your line, your texts, your exports | the fictitious example of the script |
| In the pack | `1-vos-resultats/`, with ready-to-import files | `2-demonstrations-fictives/`, text only, marked at the top |
| Use | re-read, then use | to see what the script does |

A script turns green only when it has your material. Missing texts are never borrowed from the example business, so no rating, review or price you did not write ends up in your ads. Numbers and choices Mark3ter had to assume are listed as assumptions to check. One line is usually enough for about 8 scripts; the others ask for something only you have.

## What it covers

Audit and compliance, ad creation, keywords, budget and bidding, measurement and consent, social and programmatic, prospecting, content and SEO, automation and reporting. Five workflows run only the scripts for one job.

## Command line

```sh
cd mark3ter
node mark3ter.mjs examples/boulangerie --out out            # folder: config.json + <script-id>.csv
node mark3ter.mjs --line "Name, activity à City, 800 €/mois" --out out --workflow wf-audit
node mark3ter.mjs examples/boulangerie --out out --watch    # rebuild on every change
npm install && node tools/build.mjs                         # rebuild dist/
node --test tests/test.mjs
```

The worker and the tests need Node.js 20+ and no package. Only the build uses esbuild.

## Limits

- Deterministic code, no AI: texts follow templates and need your proofreading.
- Nothing is published, sent or connected to an ad account.
- Platform rules are dated in the source and change: check them before acting.

The scripts come from [AdsAuto_runner](https://github.com/VTLO/AdsAuto_runner) by VTLO, under **GPL-3.0**; this folder keeps that [licence](LICENSE).

© VTLO.
