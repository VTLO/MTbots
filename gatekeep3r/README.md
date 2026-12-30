<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/banner-gatekeep3r.webp"><img src="../assets/banner-gatekeep3r.svg" alt="MTbots — GateKeep3r" width="86%"></picture> <a href="README.fr.md"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/switch-en.svg"><img src="../assets/switch-en.svg" alt="Lire en français" width="10.7%"></picture></a></p>

# GateKeep3r — MTbot#6

The guardian of your data and of what the other bots build: nothing goes online before it says so. **Code only**: no AI, no API key, no fee, offline.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-gatekeep3r-en.svg"><img src="../assets/flow-gatekeep3r-en.svg" alt="Drop it, six posts, safe release, seal" width="100%"></picture></p>

<p align="center"><img src="../assets/gatekeep3r.jpg" alt="GateKeep3r" width="70%"></p>

## Get started

1. Download [**GateKeep3r.zip**](https://github.com/VTLO/MTbots/raw/main/gatekeep3r/dist/GateKeep3r.zip), extract it, double-click `GateKeep3r.html`.
2. Drop the zip or folder you are about to publish (or **Try the demo**).
3. Fix what is red, then take the **Safe release** and **Seal** it.

## The six posts

| Post | What it looks for |
|---|---|
| Keys & passwords | private keys, service keys, tokens, passwords written in files (always masked) |
| Personal data | private files in the public folder, e-mail or phone lists, IBAN and card numbers |
| Web hardening | http, forms, outside scripts without integrity, CSP, headers, `security.txt` |
| Code safety | `eval`, variable HTML, messages without origin check, stored tokens, joined queries and commands |
| Supply chain | unfixed versions, install scripts, risky CI settings |
| Media metadata | GPS position and hidden details in pictures and clips |

The safe release is a **copy**: private files left out, JPEG and PNG metadata removed, a `_headers` file added. It is refused while a critical or high finding remains. A location inside a video is reported, not removed.

## Sealed vault

Seven steps, and the run stops at the first failure: nothing is called sealed unless all pass.

<p align="center"><picture><source media="(max-width: 767px), (max-height: 500px) and (pointer: coarse)" srcset="../assets/static/flow-gatekeep3r-vault-en.svg"><img src="../assets/flow-gatekeep3r-vault-en.svg" alt="Gate, clean copy, fingerprint, signature, encryption, restore drill, ledger" width="60%"></picture></p>

- **Signed** with your own key (ECDSA P-256). The private part is encrypted by your passphrase.
- **Encrypted** backup of your files (AES-256-GCM, PBKDF2-SHA-256, 600,000 rounds), opened once to prove it gives the same files back.
- **Checked** against the fingerprint you noted: a certificate re-signed by someone else is refused.
- **Chained**: each certificate points to the previous one.

In the page, open **Sealed vault**. On the command line:

```sh
node gatekeep3r.mjs keygen --key ../seal-key.json
node gatekeep3r.mjs guard ../my-site --key ../seal-key.json --out ../vault
node gatekeep3r.mjs check ../my-site ../vault/seal-0001.certificate.json --fingerprint XXXX-...
node gatekeep3r.mjs restore ../vault/seal-0001.gk3v --out ../restored
node gatekeep3r.mjs ledger --out ../vault --fingerprint XXXX-...
```

What it does not do: it detects tampering, it does not prevent it. A lost passphrase means a lost vault. Keep the key file, the fingerprint and the vault in separate places. The certificate lists file names in clear. `.git` and `node_modules` are not in the vault. Removing the latest seals from a ledger is not detected. No independent security audit has been done.

## AgentsOnDuty: patrols

- **Switch On**: a full patrol starts (audit, comparison with the previous seal, safe release rehearsal, new seal, report). **Off** stops the daily patrols.
- **Daily**: one patrol a day at the hour you set, with a 30-day overview where you can skip days. **Add to my calendar** exports an `.ics` file for your agenda.
- **Report**: three gyro lamps and four degrees (Dangerous, High alert, Watch, Secured), the suspects, then what was checked post by post. All green when nothing is above low.

The page only patrols while it is open. In desktop Chrome or Edge you can choose a folder, read again at each patrol; elsewhere it patrols the copy you loaded, which a reload discards. For patrols without the page:

```sh
node gatekeep3r.mjs patrol ../my-site --out guard --daily 09:00   # stays on duty, Ctrl+C to stop
node gatekeep3r.mjs patrol ../my-site --out guard --scheduled     # for cron or Task Scheduler
```

Example cron line: `0 9 * * * cd /path/to/gatekeep3r && node gatekeep3r.mjs patrol /path/to/site --out /path/to/guard --scheduled`

## Command line

```sh
cd gatekeep3r
node gatekeep3r.mjs scan ../my-site --out report      # add --watch to keep guard
node gatekeep3r.mjs release ../my-site --out ready
node gatekeep3r.mjs seal ready/safe-release.zip --out seals
node gatekeep3r.mjs verify ready/safe-release.zip seals/seal.json
node gatekeep3r.mjs chain ../bot-packs --out chain    # one audit and seal per pack
node gatekeep3r.mjs token                             # then publish the token on your site
node gatekeep3r.mjs live your-domain.com
node --test tests/test.mjs
```

Node.js 22.2+, no package needed to run. Exit code 2 when the gate is closed.

**Live check**: for your own site only. It refuses until your token is published on the domain, then does a few read-only requests.

## Limits

- Pattern checks: false alarms and misses are possible.
- Text files above 4 MB are not read (the report says so).
- This is not a penetration test, a certification or legal advice.
- A seal proves a file is unchanged only if you keep the seal somewhere else.
