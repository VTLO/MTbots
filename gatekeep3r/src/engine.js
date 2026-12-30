// GateKeep3r engine: same files in, same verdict out. Runs in the browser and in Node, never uses the network.
import { RULES, SEVERITY, STATIONS } from './rules.js';
import { inspectMedia, stripMedia } from './meta.js';
import { zip } from './zip.js';

export const VERSION = '1.2.0';
const dec = new TextDecoder();
const TEXT = /\.(html?|css|m?js|cjs|jsx|tsx?|json|ya?ml|toml|ini|cfg|conf|txt|md|csv|tsv|xml|svg|env|sh|ps1|bat|cmd|py|php|rb|sql|map|pem|key|webmanifest|properties)$/i;
const PRIVATE = /(^|\/)(\.env(\.(?!example|sample)[\w-]+)?|\.git\/.*|\.npmrc|\.htpasswd|id_(rsa|ed25519|ecdsa)|wibi\.config\.json|gatekeep3r\.token|[^/]+\.(voic3r|pem|key|p12|pfx|kdbx|sql|sqlite|db|bak|old))$|(^|\/)[^/]*(proch3ck|mark3ter)[^/]*(projet|project)[^/]*\.json$/i;
const MAX_TEXT = 4 * 1024 * 1024;

const base = (p) => p.slice(p.lastIndexOf('/') + 1);
export const mask = (s) => (s.length <= 8 ? '••••' : `${s.slice(0, 4)}••••${s.slice(-2)}`);

const BOTS = [
  ['WiBi', /(^|\/)(wibi\.config\.json|REPORT\.html|START-HERE\.html)$/],
  ['Voic3r', /\.voic3r$|(^|\/)voic3r[^/]*\.wav$/i],
  ['Mark3ter', /(^|\/)[12]-(vos-resultats|demonstrations-fictives)\//],
  ['ProCh3ck', /proch3ck/i],
  ['M3diaWorkshop', /m3diaworkshop/i],
];
export const detectBots = (files) => BOTS.filter(([, re]) => files.some((f) => re.test(f.path))).map(([n]) => n);

// The folder that goes online: a "site" folder holding index.html, else everything.
export function publicRoot(files) {
  const hit = files.map((f) => f.path).filter((p) => /(^|\/)(site|public|dist|_site)\/index\.html$/.test(p)).sort((a, b) => a.length - b.length)[0];
  return hit ? hit.slice(0, -'index.html'.length) : '';
}

const luhn = (d) => { let s = 0; for (let i = 0; i < d.length; i++) { let n = +d[d.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } s += n; } return s % 10 === 0; };
const iban = (s) => { const t = s.replace(/\s/g, ''); if (t.length < 15 || t.length > 34) return false; const r = t.slice(4) + t.slice(0, 4); let m = 0; for (const c of r) for (const d of String(parseInt(c, 36))) m = (m * 10 + +d) % 97; return m === 1; };

const SECRETS = [
  ['key-private', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----/g],
  ['key-cloud', /\b(?:AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,}|[sr]k_live_[0-9A-Za-z]{20,}|xox[abprs]-[0-9A-Za-z-]{20,}|sk-(?:ant-|proj-)[A-Za-z0-9_-]{24,}|hf_[A-Za-z0-9]{34}|SG\.[\w-]{22}\.[\w-]{43})(?![A-Za-z0-9_-])/g],
  ['key-url', /\b(?:https?|ftp|postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp|smtps?):\/\/[^\s/:@"'<>]{1,64}:([^\s/@"'<>${}]{3,128})@/g],
  ['key-assign', /(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret|motdepasse)["']?\s*[:=]\s*["']([^"'\s<>{}$]{8,128})["']/gi],
  ['key-jwt', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g],
];
const PLACEHOLDER = /^(x+|\*+|\.+|•+|changeme|example|exemple|password|your[_-].*|votre[_-].*|todo|test(ing)?1?2?3?)$/i;
const lineOf = (t, i) => { let n = 1; for (let p = t.indexOf('\n'); p !== -1 && p < i; p = t.indexOf('\n', p + 1)) n++; return n; };

export function audit(files, opts = {}) {
  const today = opts.today || new Date().toISOString().slice(0, 10);
  const root = opts.root ?? publicRoot(files);
  const findings = [], seen = new Map();
  const add = (rule, file, line = 0, proof = '') => {
    const key = `${rule}|${file}`; const n = seen.get(key) || 0; seen.set(key, n + 1);
    if (n >= 3) return;
    const [severity, station] = RULES[rule];
    findings.push({ rule, severity, station, file, line, proof, public: file === '' || file.startsWith(root) });
  };
  let unread = 0;
  const pages = [];
  let headers = '', secTxt = null;

  for (const f of files) {
    const p = f.path, isPublic = p.startsWith(root), rel = isPublic ? p.slice(root.length) : p;
    if (PRIVATE.test(p)) add(isPublic ? 'file-private' : 'file-home', p);
    const media = inspectMedia(p, f.data);
    if (media?.gps) add(isPublic ? 'med-gps' : 'file-home', p); else if (media?.meta && isPublic) add('med-meta', p);
    if (!(TEXT.test(p) || /(^|\/)(_headers|_redirects|\.htpasswd|\.npmrc|\.env[\w.-]*|id_\w+|Dockerfile)$/.test(p))) continue;
    if (f.data.length > MAX_TEXT) { unread++; continue; }
    const text = dec.decode(f.data);

    for (const [rule, re] of SECRETS) {
      re.lastIndex = 0; let m;
      while ((m = re.exec(text))) {
        const value = m[1] || m[0];
        if ((rule === 'key-assign' || rule === 'key-url') && (PLACEHOLDER.test(value) || /^[a-z_-]+$|^[A-Z_]+$|^[#./]/.test(value))) continue;
        add(rule, p, lineOf(text, m.index), rule === 'key-private' ? 'PEM' : mask(value));
      }
    }
    for (const m of text.matchAll(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g)) if (iban(m[0])) add('pii-bank', p, lineOf(text, m.index), mask(m[0]));
    for (const m of text.matchAll(/(?<![\w.-])(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2})(?:[ -]?\d){9,12}(?![\w.-])/g)) { const d = m[0].replace(/\D/g, ''); if ((d.length === 15 || d.length === 16) && luhn(d)) add('pii-bank', p, lineOf(text, m.index), mask(d)); }
    if (/\.(csv|tsv|json|txt|xml|sql)$/i.test(p) && !/(^|\/)(LICENSE|NOTICE|AUTHORS)[^/]*$/i.test(p)) {
      const mails = new Set(text.match(/[\w.+-]{1,64}@[\w-]+(?:\.[\w-]+)+/g) || []), tels = new Set(text.match(/(?<!\d)(?:\+33 ?|0)[1-9](?:[ .-]?\d{2}){4}(?!\d)/g) || []);
      if (mails.size >= 5 || tels.size >= 5) add('pii-list', p, 0, `${mails.size} @ · ${tels.size} ☎`);
    }

    if (/\.html?$/i.test(p)) {
      pages.push({ p, isPublic, csp: /<meta[^>]+http-equiv=["']?content-security-policy/i.test(text) });
      for (const m of text.matchAll(/<(script|link|img|iframe|form|audio|video|source)\b[^>]*>/gi)) {
        const tag = m[0], name = m[1].toLowerCase(), url = /\s(?:src|href|action)\s*=\s*["']?\s*((?:https?:)?\/\/[^"'\s>]+)/i.exec(tag)?.[1];
        if (!url || (name === 'link' && !/rel\s*=\s*["']?(stylesheet|preload|modulepreload)/i.test(tag))) continue;
        if (/^http:\/\//i.test(url)) add('web-http', p, lineOf(text, m.index), url.slice(0, 80));
        if ((name === 'script' || name === 'link') && !/\sintegrity\s*=/i.test(tag)) add('web-sri', p, lineOf(text, m.index), url.slice(0, 80));
        if (name === 'form') add('web-form', p, lineOf(text, m.index), url.slice(0, 80));
      }
      for (const m of text.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)) if (/type\s*=\s*["']?password/i.test(m[2]) && !/method\s*=\s*["']?post/i.test(m[1])) add('web-pwget', p, lineOf(text, m.index));
    }
    if (/\.(m?js|cjs|jsx|tsx?|html?|php|py)$/i.test(p) && !/(^|\/)(vendor|node_modules)\//.test(p)) {
      const hit = (rule, re) => { const m = re.exec(text); if (m) add(rule, p, lineOf(text, m.index)); };
      hit('code-eval', /(?<![\w.$])eval\s*\(|new Function\s*\(/);
      hit('code-html', /\.(?:inner|outer)HTML\s*\+?=(?!\s*(?:"[^"\n]*"\s*;|'[^'\n]*'\s*;|`[^`$]*`))|document\.write\s*\(/);
      if (/addEventListener\(\s*["']message["']/.test(text) && !/\.origin\b/.test(text)) add('code-origin', p);
      hit('code-token', /(?:local|session)Storage\.setItem\(\s*["'`][^"'`]*(?:token|jwt|secret|password)/i);
      hit('code-sql', /["'`]\s*(?:SELECT|INSERT|UPDATE|DELETE)\b[^"'`\n]{0,160}\b(?:FROM|INTO|SET|WHERE)\b[^"'`\n]{0,160}(?:\$\{|["'`]\s*\+\s*[A-Za-z_])/);
      hit('code-shell', /(?<![.\w])(?:exec|execSync)\s*\(\s*(?:`[^`]*\$\{|[^)\n]{0,80}["']\s*\+)|os\.system\s*\(\s*f["']|shell\s*=\s*True/);
    }
    if (/\.map$/i.test(p) && isPublic && /"sources"\s*:/.test(text)) add('code-map', p);
    if (base(p) === 'package.json') {
      try {
        const j = JSON.parse(text), deps = { ...j.dependencies, ...j.devDependencies };
        for (const [n, v] of Object.entries(deps)) if (/^(\*|latest|)$|^(git\+|git:|https?:)/.test(v)) add('sup-unpinned', p, 0, `${n}@${v || '*'}`.slice(0, 80));
        if (j.scripts?.preinstall || j.scripts?.postinstall || j.scripts?.install) add('sup-hook', p);
        const dir = p.slice(0, -'package.json'.length);
        if (Object.keys(deps).length && !files.some((x) => ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock'].some((l) => x.path === dir + l))) add('sup-lock', p);
      } catch { /* not valid JSON */ }
    }
    if (/(^|\/)\.github\/workflows\/[^/]+\.ya?ml$/.test(p)) {
      for (const m of text.matchAll(/uses:\s*(?!actions\/|github\/|\.\/)([\w.-]+\/[\w./-]+)@(?![0-9a-f]{40}\b)\S+/g)) add('sup-action', p, lineOf(text, m.index), m[1]);
      const risky = /pull_request_target|write-all|(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+)?(?:ba)?sh\b/.exec(text);
      if (risky) add('sup-ci', p, lineOf(text, risky.index));
    }
    if (rel === '_headers' || (isPublic && /(^|\/)(netlify\.toml|vercel\.json|\.htaccess)$/.test(p))) headers += `\n${text}`;
    if (rel === '.well-known/security.txt') secTxt = text;
  }

  const site = pages.filter((x) => x.isPublic);
  const isSite = site.some((x) => x.p === `${root}index.html`);
  if (isSite) {
    if (!/content-security-policy\s*[:"']/i.test(headers) && site.some((x) => !x.csp)) add('web-csp', '');
    const missing = ['X-Content-Type-Options', 'Referrer-Policy', 'Strict-Transport-Security'].filter((h) => !new RegExp(h, 'i').test(headers));
    if (!/frame-ancestors|X-Frame-Options/i.test(headers)) missing.push('X-Frame-Options');
    if (missing.length) add('web-headers', '', 0, missing.join(', '));
    const exp = secTxt && /^Expires:\s*(\S+)/im.exec(secTxt)?.[1];
    if (!secTxt || !/^Contact:/im.test(secTxt) || !exp || exp.slice(0, 10) < today) add('web-sectxt', '');
  }
  if (/Access-Control-Allow-Origin["']?\s*[:,]?\s*["']?\*/i.test(headers)) add('web-cors', '');

  findings.sort((a, b) => SEVERITY.indexOf(a.severity) - SEVERITY.indexOf(b.severity) || a.file.localeCompare(b.file) || a.line - b.line);
  return { version: VERSION, date: today, root, bots: detectBots(files), files: files.length, unread, findings, ...verdict(findings) };
}

const WEIGHT = { critical: 30, high: 12, medium: 5, low: 2, info: 0 };
export function verdict(findings) {
  const counts = Object.fromEntries(SEVERITY.map((s) => [s, findings.filter((f) => f.severity === s).length]));
  const score = Math.max(0, 100 - findings.reduce((n, f) => n + WEIGHT[f.severity], 0));
  const gate = counts.critical || counts.high ? 'closed' : counts.medium ? 'caution' : 'open';
  const stations = Object.fromEntries(STATIONS.map(([id]) => [id, SEVERITY.find((s) => s !== 'info' && findings.some((f) => f.station === id && f.severity === s)) || 'clear']));
  return { counts, score, gate, stations };
}

export const HEADERS = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000
  Content-Security-Policy-Report-Only: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'
`;

// A cleaned copy of the public folder. Originals are never modified.
export function safeRelease(files, report) {
  const root = report.root, out = [], left = [];
  for (const f of files) {
    if (!f.path.startsWith(root)) continue;
    const path = f.path.slice(root.length);
    if (PRIVATE.test(f.path) || /\.map$/i.test(path)) { left.push(path); continue; }
    out.push({ path, data: stripMedia(path, f.data) });
  }
  if (out.some((f) => f.path === 'index.html') && !out.some((f) => f.path === '_headers')) out.push({ path: '_headers', data: new TextEncoder().encode(HEADERS) });
  const after = audit(out, { root: '', today: report.date });
  return { files: out, left, after, blocked: after.gate === 'closed', zip: () => zip(out) };
}

export async function seal(files, date) {
  const entries = [];
  for (const f of [...files].sort((a, b) => (a.path < b.path ? -1 : 1))) {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', f.data));
    entries.push([f.path, [...h].map((x) => x.toString(16).padStart(2, '0')).join('')]);
  }
  return { gatekeep3r: VERSION, date, algorithm: 'SHA-256', files: Object.fromEntries(entries) };
}

export async function verify(files, manifest) {
  const now = (await seal(files, manifest.date)).files, old = manifest.files || {};
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const changed = Object.keys(now).filter((p) => has(old, p) && old[p] !== now[p]);
  const added = Object.keys(now).filter((p) => !has(old, p));
  const removed = Object.keys(old).filter((p) => !has(now, p));
  return { changed, added, removed, intact: !changed.length && !added.length && !removed.length };
}
