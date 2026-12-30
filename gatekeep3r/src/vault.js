// The sealed vault: gate → clean copy → fingerprint → sign → encrypt → restore drill → ledger.
// Fail closed: the first step that fails stops the run and nothing is called sealed.
import { audit, safeRelease, seal, VERSION } from './engine.js';
import { zip, unzip } from './zip.js';

export const STEPS = [['gate', 'Gate', 'Porte'], ['clean', 'Clean copy', 'Copie propre'], ['print', 'Fingerprint', 'Empreintes'], ['sign', 'Signature', 'Signature'], ['encrypt', 'Encryption', 'Chiffrement'], ['drill', 'Restore drill', 'Essai de restauration'], ['ledger', 'Ledger', 'Registre']];
export const MIN_PASS = 12, ROUNDS = 600000;

const enc = new TextEncoder(), dec = new TextDecoder(), MAGIC = enc.encode('GK3V1\n');
const EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
const b64 = (u) => { let s = ''; for (const x of new Uint8Array(u)) s += String.fromCharCode(x); return btoa(s); };
const un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = async (data) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map((x) => x.toString(16).padStart(2, '0')).join('');
// Same bytes to sign and to verify, whatever the key order in the file.
export const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v));

async function passKey(pass, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function lock(data, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: MAGIC }, await passKey(pass, salt), data));
  return { salt, iv, body };
}
const unlock = async (salt, iv, body, pass) => {
  try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: MAGIC }, await passKey(pass, salt), body)); }
  catch { throw new Error('wrong passphrase, or the file was altered'); }
};

export const fingerprint = async (jwk) => (await hex(enc.encode(canon({ crv: jwk.crv, kty: jwk.kty, x: jwk.x, y: jwk.y })))).slice(0, 32).toUpperCase().match(/.{4}/g).join('-');
export const sameMark = (a, b) => String(a || '').replace(/[^0-9a-f]/gi, '').toUpperCase() === String(b || '').replace(/[^0-9a-f]/gi, '').toUpperCase();

export async function makeIdentity(pass) {
  if (!pass || pass.length < MIN_PASS) throw new Error(`passphrase too short: at least ${MIN_PASS} characters`);
  const pair = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']);
  const pub = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const { salt, iv, body } = await lock(new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey)), pass);
  return { gatekeep3r: VERSION, kind: 'identity', public: { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y }, fingerprint: await fingerprint(pub), salt: b64(salt), iv: b64(iv), locked: b64(body) };
}
async function signer(identity, pass) {
  if (identity?.kind !== 'identity') throw new Error('not a GateKeep3r key file');
  const pkcs8 = await unlock(un64(identity.salt), un64(identity.iv), un64(identity.locked), pass);
  return crypto.subtle.importKey('pkcs8', pkcs8, EC, false, ['sign']);
}

async function signatureOk(cert) {
  try {
    const key = await crypto.subtle.importKey('jwk', cert.public, EC, false, ['verify']);
    return await crypto.subtle.verify(SIG, key, un64(cert.signature), enc.encode(canon(cert.body)));
  } catch { return false; }
}
export const certHash = (cert) => hex(enc.encode(canon({ body: cert.body, signature: cert.signature })));

export async function openVault(bytes, pass) {
  if (bytes.length < 50 || !MAGIC.every((x, i) => bytes[i] === x)) throw new Error('not a GateKeep3r vault');
  const plain = await unlock(bytes.subarray(6, 22), bytes.subarray(22, 34), bytes.subarray(34), pass);
  return (await unzip(plain)).files;
}

export async function guard(files, { identity, pass, previous = null, now = new Date(), skipped = 0 }) {
  const stages = [], done = (id) => stages.push({ id, ok: true });
  let at = 'gate';
  const fail = (why) => ({ sealed: false, stages: [...stages, { id: at, ok: false, why }], why });
  try {
    if (!files.length) return fail('nothing to seal');
    if (skipped) return fail(`${skipped} file(s) could not be read: a partial set is not sealed`);
    const date = now.toISOString().slice(0, 10);
    const report = audit(files, { today: date }), release = safeRelease(files, report);
    if (release.blocked) return fail('critical or high findings in what would go online');
    if (!release.files.length) return fail('the clean copy is empty');
    done('gate');
    at = 'clean'; const releaseZip = release.zip(); done('clean');
    at = 'print';
    const originals = (await seal(files, date)).files, published = (await seal(release.files, date)).files;
    done('print');
    at = 'sign';
    const key = await signer(identity, pass);
    if (previous && !(await signatureOk(previous))) return fail('the previous certificate has a bad signature');
    if (previous && !sameMark(await fingerprint(previous.public), identity.fingerprint)) return fail('the previous certificate was signed by another key');
    at = 'encrypt';
    const { salt, iv, body: locked } = await lock(zip(files), pass);
    const vault = new Uint8Array(34 + locked.length);
    vault.set(MAGIC); vault.set(salt, 6); vault.set(iv, 22); vault.set(locked, 34);
    const body = { gatekeep3r: VERSION, at: now.toISOString(), n: previous ? previous.body.n + 1 : 1, previous: previous ? await certHash(previous) : null, score: report.score, left: release.left, files: originals, release: published, vault: await hex(vault) };
    const certificate = { body, public: identity.public, signature: b64(await crypto.subtle.sign(SIG, key, enc.encode(canon(body)))) };
    if (!(await signatureOk(certificate))) { at = 'sign'; return fail('the signature does not verify with the public key of this key file'); }
    done('sign'); done('encrypt');
    at = 'drill';
    const back = (await seal(await openVault(vault, pass), date)).files;
    if (canon(back) !== canon(originals)) return fail('the vault does not give back the same files');
    done('drill'); done('ledger');
    return { sealed: true, stages, certificate, vault, release: releaseZip, fingerprint: await fingerprint(identity.public) };
  } catch (e) { return fail(e.message); }
}

// Trusted only when the signature holds, the signer is the one you expect and no file moved.
export async function checkSeal(files, cert, expected = '') {
  const signature = await signatureOk(cert);
  const mark = signature ? await fingerprint(cert.public) : null;
  const signedBy = !signature ? 'invalid' : !expected ? 'unconfirmed' : sameMark(mark, expected) ? 'expected' : 'other';
  const diff = async (old = {}) => {
    const now = (await seal(files, '')).files, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const changed = Object.keys(now).filter((p) => has(old, p) && old[p] !== now[p]), added = Object.keys(now).filter((p) => !has(old, p)), removed = Object.keys(old).filter((p) => !has(now, p));
    return { changed, added, removed, intact: !changed.length && !added.length && !removed.length };
  };
  // The same certificate covers the originals and the published copy.
  let changes = await diff(cert.body?.files), set = 'originals';
  if (!changes.intact) { const r = await diff(cert.body?.release); if (r.intact) { changes = r; set = 'release'; } }
  return { signature, signedBy, fingerprint: mark, set, changes, trusted: signature && signedBy === 'expected' && changes.intact };
}

export async function checkLedger(certs, expected) {
  for (let i = 0; i < certs.length; i++) {
    const c = certs[i];
    if (!(await signatureOk(c)) || !sameMark(await fingerprint(c.public), expected)) return { ok: false, at: i + 1 };
    if (c.body.n !== i + 1 || c.body.previous !== (i ? await certHash(certs[i - 1]) : null)) return { ok: false, at: i + 1 };
  }
  return { ok: true, length: certs.length };
}

export const RUNBOOK = {
  en: ['Stop publishing from this copy and take it offline if it is live.', 'Keep it aside as evidence: do not edit or delete it.', 'List what changed, then restore the last sealed vault into an empty folder.', 'Replace every password, key and token those files could reach.', 'If personal data may have leaked, assess the GDPR notification (CNIL: 72 hours).', 'Fix the way in, run a new patrol, then seal again.'],
  fr: ['Ne publiez plus depuis cette copie, et retirez-la si elle est en ligne.', 'Gardez-la de côté comme preuve : ni modification ni suppression.', 'Relevez ce qui a changé, puis restaurez le dernier coffre scellé dans un dossier vide.', 'Remplacez tous les mots de passe, clés et jetons que ces fichiers pouvaient atteindre.', 'Si des données personnelles ont pu fuiter, évaluez la notification RGPD (CNIL : 72 heures).', 'Corrigez la porte d’entrée, lancez une patrouille, puis scellez à nouveau.'],
};
