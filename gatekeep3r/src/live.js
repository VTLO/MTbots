// Live check of YOUR OWN site (Node only). Refuses until the site proves it is yours.
// Read-only GET requests on a short fixed list of paths: no guessing, no forms, no attack input.
import tls from 'node:tls';

export const PROOF = '/.well-known/gatekeep3r.txt';
const PATHS = [['/.env', /^[A-Z_][A-Z0-9_]*=/m], ['/.git/HEAD', /^ref: refs\//], ['/wibi.config.json', /^\s*\{/], ['/.htpasswd', /^[\w.-]+:\$?[\w$./]{10,}/m]];

export function hostOf(input) {
  const u = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  if (u.username || u.password || u.port || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname) || /^[\d.]+$/.test(u.hostname)) throw new Error('give a plain public domain name, such as example.com');
  return u.hostname.toLowerCase();
}

const get = (url, fetcher) => fetcher(url, { redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'GateKeep3r-owner-check' } });

export async function proveOwnership(host, token, fetcher = fetch) {
  const r = await get(`https://${host}${PROOF}`, fetcher);
  return r.status === 200 && (await r.text()).trim() === token;
}

const certDays = (host) => new Promise((resolve) => {
  const s = tls.connect({ host, port: 443, servername: host, timeout: 10000 }, () => { const c = s.getPeerCertificate(); s.end(); resolve(Math.floor((new Date(c.valid_to) - Date.now()) / 864e5)); });
  s.on('error', () => resolve(null)); s.on('timeout', () => { s.destroy(); resolve(null); });
});

export async function liveCheck(input, token, { fetcher = fetch, cert = certDays } = {}) {
  const host = hostOf(input);
  if (!token || !(await proveOwnership(host, token, fetcher))) throw new Error(`ownership not proven: publish your token at https://${host}${PROOF}`);
  const out = [];
  const add = (severity, title, proof = '') => out.push({ severity, title, proof });
  const home = await get(`https://${host}/`, fetcher);
  for (const [h, sev] of [['strict-transport-security', 'medium'], ['content-security-policy', 'medium'], ['x-content-type-options', 'low'], ['referrer-policy', 'low']]) if (!home.headers.get(h)) add(sev, 'Header missing', h);
  const plain = await get(`http://${host}/`, fetcher).catch(() => null);
  if (plain && !(plain.status >= 300 && plain.status < 400 && /^https:/i.test(plain.headers.get('location') || ''))) add('high', 'http does not redirect to https');
  for (const [path, sign] of PATHS) {
    const r = await get(`https://${host}${path}`, fetcher);
    if (r.status === 200 && sign.test((await r.text()).slice(0, 4000))) add('critical', 'Private file readable online', path);
  }
  const days = await cert(host);
  if (days !== null && days < 21) add(days < 0 ? 'critical' : 'high', 'Certificate expires soon', `${days} days`);
  return { host, findings: out };
}
