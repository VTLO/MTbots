#!/usr/bin/env node
// GateKeep3r © VTLO · MIT · the autonomous worker.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { audit, safeRelease, seal, verify, VERSION } from './src/engine.js';
import { reportHtml } from './src/report.js';
import { unzip, LIMITS } from './src/zip.js';
import { liveCheck, PROOF } from './src/live.js';
import { makeIdentity, guard, checkSeal, checkLedger, openVault, RUNBOOK } from './src/vault.js';
import { runPatrol, patrolHtml } from './src/patrol.js';
import { dayKey, windowStart, plan, isDue, ics, validTime } from './src/calendar.js';

const HELP = `GateKeep3r ${VERSION} · MTbot #6
  scan    <folder|zip> [--out dir] [--lang fr] [--watch]   audit, write report.html + report.json
  release <folder|zip> [--out dir]                         cleaned copy of the public folder (zip)
  seal    <folder|zip> [--out dir]                         fingerprint every file
  verify  <folder|zip> <seal.json>                         what changed since the seal
  chain   <folder> [--out dir]                             one audit and seal per bot output
  patrol  <folder|zip> [--out dir] [--lang fr]             one full patrol: report, seal, 30-day .ics
          [--daily HH:MM]   stay on duty, one patrol a day (Ctrl+C: off duty)
          [--scheduled]     for cron or Task Scheduler: skip if already done today
  keygen  --key seal-key.json                              create your seal key (encrypted by a passphrase)
  guard   <folder|zip> --key seal-key.json [--out dir]     sealed vault: gate, clean copy, sign, encrypt, drill, ledger
  check   <folder|zip> <certificate.json> --fingerprint F  signature, signer and files (exit 2 if not trusted)
  restore <file.gk3v> --out <empty folder>                 decrypt a vault
  ledger  --fingerprint F [--out dir]                      verify the chain of past certificates
          passphrase: asked on screen, or GK3_PASSPHRASE for scheduled use
  token   [--out dir]                                      create your ownership token
  live    <your-domain> [--out dir]                        check your own published site
Exit code: 0 ok · 2 gate closed or seal broken · 1 error`;

const argv = process.argv.slice(2), opt = {}, args = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--watch') opt.watch = true;
  else if (argv[i] === '--scheduled') opt.scheduled = true;
  else if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i];
  else args.push(argv[i]);
}
const [cmd, target, extra] = args;
const out = opt.out || 'gatekeep3r-out';
const SKIP = new Set(['node_modules', 'gatekeep3r-out', '.git']);

async function load(p) {
  if (/\.zip$/i.test(p) && fs.statSync(p).isFile()) return (await unzip(new Uint8Array(fs.readFileSync(p)))).files;
  const files = []; let total = 0;
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name), r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (!SKIP.has(e.name) && path.resolve(full) !== path.resolve(out)) walk(full, r);
        else if (e.name === '.git' && rel) files.push({ path: `${r}/HEAD`, data: new Uint8Array() });
      } else if (e.isFile()) { // links are not followed
        const size = fs.statSync(full).size;
        if (size > LIMITS.file || (total += size) > LIMITS.total) { console.error(`! skipped (too large): ${r}`); continue; }
        files.push({ path: r, data: new Uint8Array(fs.readFileSync(full)) });
      }
    }
  };
  walk(p, '');
  return files;
}
const write = (name, data) => { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, name), data); return path.join(out, name); };
const today = () => new Date().toISOString().slice(0, 10);
const line = (r, label = '') => `${label}${r.gate.toUpperCase()} ${r.score}/100 · ${r.findings.length} finding(s) in ${r.files} file(s)`;

async function scan(src, prefix = '') {
  const files = await load(src), r = audit(files);
  write(`${prefix}report.json`, JSON.stringify(r, null, 2));
  write(`${prefix}report.html`, reportHtml(r, opt.lang === 'fr' ? 'fr' : 'en'));
  return { files, r };
}

const patrolState = () => { try { return JSON.parse(fs.readFileSync(path.join(out, 'patrol.json'), 'utf8')); } catch { return { since: null, history: [], last: null }; } };

async function patrolOnce(src, trigger) {
  const state = patrolState(), files = await load(src), lang = opt.lang === 'fr' ? 'fr' : 'en';
  const rec = await runPatrol(files, { previous: state.last, trigger, source: 'disk', name: path.basename(path.resolve(src)) });
  state.since = windowStart(state.since, rec.day);
  state.history = [...state.history, { day: rec.day, at: rec.at, level: rec.level, trigger }].slice(-120);
  state.last = rec;
  write('patrol.json', JSON.stringify(state));
  write('patrol.html', patrolHtml(rec, lang));
  write('patrol-calendar.ics', ics(plan(dayKey(new Date())), opt.daily || '09:00', lang));
  console.log(`${new Date().toLocaleString()} · ${rec.level.toUpperCase()} · ${line(rec.report)} · ${path.join(out, 'patrol.html')}`);
  return rec;
}

function passphrase(question) {
  if (process.env.GK3_PASSPHRASE) return Promise.resolve(process.env.GK3_PASSPHRASE);
  if (!process.stdin.isTTY) throw new Error('no terminal: set GK3_PASSPHRASE');
  return new Promise((resolve) => {
    const input = process.stdin; let value = '';
    process.stdout.write(`${question}: `);
    input.setRawMode(true); input.resume(); input.setEncoding('utf8');
    const onData = (chunk) => {
      for (const c of chunk) {
        if (c === '\r' || c === '\n') { input.setRawMode(false); input.pause(); input.off('data', onData); process.stdout.write('\n'); return resolve(value); }
        if (c === '\u0003') { input.setRawMode(false); process.exit(130); }
        value = c === '\u007f' || c === '\b' ? value.slice(0, -1) : value + c;
      }
    };
    input.on('data', onData);
  });
}
// Anything the walk cannot read counts: a partial set is never sealed.
function unreadable(p) {
  if (!fs.statSync(p).isDirectory()) return 0;
  let n = 0, total = 0;
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { if (!SKIP.has(e.name) && path.resolve(full) !== path.resolve(out)) walk(full, true); }
      else if (!e.isFile()) n++;
      else { const size = fs.statSync(full).size; if (size > LIMITS.file || (total += size) > LIMITS.total) n++; }
    }
  };
  walk(p, '');
  return n;
}
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const ledgerFile = () => path.join(out, 'ledger.jsonl');
const readLedger = () => (fs.existsSync(ledgerFile()) ? fs.readFileSync(ledgerFile(), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

async function vaultCommand() {
  if (cmd === 'keygen') {
    if (!opt.key) throw new Error('give --key <file>');
    if (fs.existsSync(opt.key)) throw new Error(`${opt.key} exists: not overwritten`);
    const pass = await passphrase('New passphrase (12+ characters)');
    if (!process.env.GK3_PASSPHRASE && pass !== (await passphrase('Repeat it'))) throw new Error('the two passphrases differ');
    const id = await makeIdentity(pass);
    fs.writeFileSync(opt.key, JSON.stringify(id, null, 2), { mode: 0o600, flag: 'wx' });
    console.log(`Seal key: ${opt.key}\nFingerprint: ${id.fingerprint}\nNote the fingerprint somewhere else. Without the passphrase the vault cannot be opened.`);
    return 0;
  }
  if (cmd === 'guard') {
    if (!opt.key) throw new Error('give --key <file> (create it with keygen)');
    const files = await load(target), ledger = readLedger();
    const r = await guard(files, { identity: readJson(opt.key), pass: await passphrase('Passphrase'), previous: ledger.at(-1) || null, skipped: unreadable(target) });
    for (const s of r.stages) console.log(`${s.ok ? 'ok  ' : 'FAIL'} ${s.id}${s.why ? ` · ${s.why}` : ''}`);
    if (!r.sealed) { console.log('NOT SEALED'); return 2; }
    const base = `seal-${String(r.certificate.body.n).padStart(4, '0')}`;
    write(`${base}.certificate.json`, JSON.stringify(r.certificate, null, 1));
    write(`${base}.gk3v`, r.vault);
    write(`${base}-release.zip`, r.release);
    fs.appendFileSync(ledgerFile(), `${JSON.stringify(r.certificate)}\n`);
    console.log(`SEALED · ${r.fingerprint} · ${path.join(out, base)}.*`);
    return 0;
  }
  if (cmd === 'check') {
    if (!args[2]) throw new Error('give the files and the certificate');
    const r = await checkSeal(await load(target), readJson(args[2]), opt.fingerprint);
    console.log(`signature ${r.signature ? 'valid' : 'INVALID'} · signer ${r.signedBy} · files ${r.changes.intact ? `intact (${r.set})` : 'CHANGED'}`);
    for (const k of ['changed', 'added', 'removed']) for (const p of r.changes[k]) console.log(`  ${k}: ${p}`);
    if (r.trusted) return 0;
    console.log(`NOT TRUSTED\n${RUNBOOK[opt.lang === 'fr' ? 'fr' : 'en'].map((x, i) => `  ${i + 1}. ${x}`).join('\n')}`);
    return 2;
  }
  if (cmd === 'restore') {
    if (!opt.out) throw new Error('give --out <empty folder>');
    if (fs.existsSync(out) && fs.readdirSync(out).length) throw new Error(`${out} is not empty`);
    const files = await openVault(new Uint8Array(fs.readFileSync(target)), await passphrase('Passphrase'));
    for (const f of files) { const to = path.join(out, f.path); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, f.data, { flag: 'wx' }); }
    console.log(`Restored ${files.length} file(s) into ${out}`);
    return 0;
  }
  const certs = readLedger();
  if (!certs.length || !opt.fingerprint) throw new Error('need a ledger in --out and --fingerprint');
  const r = await checkLedger(certs, opt.fingerprint);
  console.log(r.ok ? `Ledger intact: ${r.length} seal(s).` : `Ledger BROKEN at seal ${r.at}.`);
  return r.ok ? 0 : 2;
}

async function main() {
  if (cmd === 'token') {
    const file = path.join(out, 'gatekeep3r.token');
    if (!fs.existsSync(file)) write('gatekeep3r.token', `${randomBytes(24).toString('hex')}\n`);
    console.log(`Token: ${fs.readFileSync(file, 'utf8').trim()}\nPublish it, alone, at https://your-domain${PROOF}`);
    return 0;
  }
  if (cmd === 'keygen' || cmd === 'ledger') return vaultCommand();
  if (!target) { console.log(HELP); return cmd ? 1 : 0; }
  if (cmd === 'guard' || cmd === 'check' || cmd === 'restore') return vaultCommand();
  if (cmd === 'live') {
    const file = path.join(out, 'gatekeep3r.token');
    const r = await liveCheck(target, fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : '');
    for (const f of r.findings) console.log(`${f.severity.padEnd(8)} ${f.title} ${f.proof}`);
    write('live.json', JSON.stringify(r, null, 2));
    console.log(`${r.host}: ${r.findings.length} finding(s)`);
    return r.findings.some((f) => f.severity === 'critical' || f.severity === 'high') ? 2 : 0;
  }
  if (cmd === 'patrol') {
    if (opt.daily !== undefined) {
      if (!validTime(opt.daily)) throw new Error('give the time as HH:MM, for example --daily 09:00');
      console.log(`On duty: one patrol a day at ${opt.daily}. Ctrl+C to go off duty.`);
      let running = false;
      const tick = async () => {
        if (running || !isDue(new Date(), opt.daily, patrolState().history)) return;
        running = true;
        try { await patrolOnce(target, 'schedule'); } catch (e) { console.error(`GateKeep3r: ${e.message}`); } finally { running = false; }
      };
      await tick(); setInterval(tick, 30000);
      return null;
    }
    if (opt.scheduled && patrolState().history.some((h) => h.day === dayKey(new Date()))) { console.log('Already patrolled today.'); return 0; }
    const rec = await patrolOnce(target, opt.scheduled ? 'schedule' : 'command');
    return rec.level === 'danger' || rec.level === 'alert' ? 2 : 0;
  }
  if (cmd === 'scan') {
    const { r } = await scan(target);
    console.log(line(r));
    if (opt.watch) {
      let timer;
      fs.watch(target, { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(() => scan(target).then((x) => console.log(line(x.r))).catch((e) => console.error(e.message)), 500); });
      return null;
    }
    return r.gate === 'closed' ? 2 : 0;
  }
  if (cmd === 'release') {
    const { files, r } = await scan(target), rel = safeRelease(files, r);
    if (rel.blocked) { console.log(line(rel.after, 'Release refused: ')); return 2; }
    console.log(`${write('safe-release.zip', rel.zip())} · ${rel.files.length} file(s), ${rel.left.length} left out · ${line(rel.after)}`);
    return 0;
  }
  if (cmd === 'seal') { console.log(write('seal.json', JSON.stringify(await seal(await load(target), today()), null, 2))); return 0; }
  if (cmd === 'verify') {
    const v = await verify(await load(target), JSON.parse(fs.readFileSync(extra, 'utf8')));
    for (const k of ['changed', 'added', 'removed']) for (const p of v[k]) console.log(`${k.padEnd(8)} ${p}`);
    console.log(v.intact ? 'Seal intact' : 'Seal broken');
    return v.intact ? 0 : 2;
  }
  if (cmd === 'chain') {
    let worst = 0; const links = [];
    for (const e of fs.readdirSync(target, { withFileTypes: true })) {
      if (!(e.isDirectory() ? !SKIP.has(e.name) : /\.zip$/i.test(e.name))) continue;
      const { files, r } = await scan(path.join(target, e.name), `${e.name}.`);
      write(`${e.name}.seal.json`, JSON.stringify(await seal(files, today()), null, 2));
      links.push({ link: e.name, bots: r.bots, gate: r.gate, score: r.score });
      console.log(line(r, `${e.name}: `));
      if (r.gate === 'closed') worst = 2;
    }
    write('chain.json', JSON.stringify({ date: today(), links }, null, 2));
    return links.length ? worst : 1;
  }
  console.log(HELP); return 1;
}
main().then((code) => { if (code !== null) process.exitCode = code; }).catch((e) => { console.error(`GateKeep3r: ${e.message}`); process.exitCode = 1; });
