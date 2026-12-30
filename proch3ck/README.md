<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-proch3ck.webp"><img src="../assets/banner-proch3ck.svg" alt="MTbots — ProCh3ck" width="86%"></picture> <a href="README.fr.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-en.svg"><img src="../assets/switch-en.svg" alt="Lire en français" width="10.7%"></picture></a></p>

# ProCh3ck — MTbot#4

A business in, a live market check and a commercial pack out. **Code only**: no AI, no API key, no fee.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-proch3ck-en.svg"><img src="../assets/flow-proch3ck-en.svg" alt="" width="100%"></picture></p>

## Get started

1. Download [**ProCh3ck.zip**](https://github.com/VTLO/MTbots/raw/main/proch3ck/dist/ProCh3ck.zip), extract it, double-click `ProCh3ck.html`. It needs an internet connection.
2. Type one line: `Name, activity à City`. Check the activity code and pick a radius.
3. Press **Check my market**: competitors, openings by year, closest businesses.
4. Fill in **My figures** to unlock offer, pricing, activity plan and proposal.
5. **Download the pack (.zip)**: report, competitor list (CSV), raw data, project file.

## What is read, and what is not

| Read live | Never done |
|---|---|
| French business register ([Recherche d’entreprises](https://recherche-entreprises.api.gouv.fr)): active establishments of the same activity code around your city | directors’ names, e-mails or phones collected |
| City position and population ([geo.api.gouv.fr](https://geo.api.gouv.fr)) | sole traders listed by name (they are only counted) |
| Public home pages you name (command line) | pages that `robots.txt` refuses |

Both APIs are free and need no key. Only the activity code and a map point leave your computer. **France only.** An activity code is broad: check the list before calling someone a competitor. Published revenue exists for a minority of companies and covers all their sites. The chart shows businesses still open today, so it is not a count of all openings.

## Commercial suite

| Module | Method | Runs on |
|---|---|---|
| Competitive reading, opportunities and threats, 30·60·90 plan | business strategist | registry figures |
| Offer value equation | offer and lead gen strategist | your scores |
| Price floor and discounts | pricing analyst | your costs |
| Sales activity plan | pipeline analyst, outbound strategist | your targets |
| Discovery guide, objection replies | discovery coach | method, plus your proof |
| Proposal outline | proposal strategist | your texts |

A module missing your input says so and waits. It does not fill the gap with a guess. Module texts are in French.

**1.1.0**: deal qualification scored out of 16, and a follow-up schedule after a quote (`relances.ics` in the pack).

## Command line

```sh
cd proch3ck
node proch3ck.mjs "Acme, plombier à Grenoble" --radius 5 --out out
node proch3ck.mjs examples/config.json --site mysite.fr --site other.fr   # website check
node proch3ck.mjs examples/config.json --every 168                        # weekly: what is new?
npm install && node tools/build.mjs                                       # rebuild dist/
node --test tests/test.mjs
```

Node.js 22.2+, no package needed to run. A second run on the same question lists the businesses that appeared since the first.

## Credits

Public data under Licence Ouverte 2.0. Not affiliated with or certified by Google or any public body.

© VTLO — [MIT](../LICENSE).
