// The sealed vault on screen. The private key file and the passphrase are never stored by the page.
import { STEPS, RUNBOOK, makeIdentity, guard, checkSeal, openVault } from './vault.js';
import { zip } from './zip.js';

const T = {
  en: { title: 'Sealed vault', intro: 'Gate, clean copy, signature, encrypted backup, restore drill. It stops at the first failure.', pass: 'Passphrase (12 characters or more)', make: 'Create my seal key', load: 'Load my seal key', seal: 'Seal my assets', check: 'Check a certificate', restore: 'Restore a vault', mark: 'Expected fingerprint', nokey: 'Load or create your seal key first.', nofiles: 'Load files above first.', made: 'Key file saved. Note the fingerprint somewhere else, and keep the passphrase: without it the vault cannot be opened.', working: 'Working… key derivation takes a few seconds.', sealed: 'SEALED', not: 'NOT SEALED', ok: 'Seal holds: expected signer, nothing changed.', unconfirmed: 'Signature valid, but give the expected fingerprint to confirm who signed.', other: 'Signed by another key than expected.', invalid: 'Bad signature: the certificate was altered.', moved: 'Files differ from the certificate', todo: 'What to do now', restored: 'Vault opened: files saved as a zip.', dl: { cert: 'Certificate', vault: 'Encrypted vault', release: 'Clean copy (.zip)' } },
  fr: { title: 'Coffre scellé', intro: 'Porte, copie propre, signature, sauvegarde chiffrée, essai de restauration. Arrêt au premier échec.', pass: 'Phrase secrète (12 caractères ou plus)', make: 'Créer ma clé de sceau', load: 'Charger ma clé de sceau', seal: 'Sceller mes actifs', check: 'Vérifier un certificat', restore: 'Restaurer un coffre', mark: 'Empreinte attendue', nokey: 'Chargez ou créez d’abord votre clé de sceau.', nofiles: 'Chargez d’abord des fichiers ci-dessus.', made: 'Fichier de clé enregistré. Notez l’empreinte ailleurs et gardez la phrase secrète : sans elle, le coffre ne s’ouvre pas.', working: 'En cours… la dérivation de clé prend quelques secondes.', sealed: 'SCELLÉ', not: 'NON SCELLÉ', ok: 'Sceau intact : signataire attendu, rien n’a changé.', unconfirmed: 'Signature valide, mais indiquez l’empreinte attendue pour confirmer le signataire.', other: 'Signé par une autre clé que celle attendue.', invalid: 'Signature invalide : le certificat a été modifié.', moved: 'Les fichiers diffèrent du certificat', todo: 'Que faire maintenant', restored: 'Coffre ouvert : fichiers enregistrés en zip.', dl: { cert: 'Certificat', vault: 'Coffre chiffré', release: 'Copie propre (.zip)' } },
};
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const read = async (input) => new Uint8Array(await input.files[0].arrayBuffer());
const json = async (input) => JSON.parse(new TextDecoder().decode(await read(input)));
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* memory only */ } };

let lang = 'en', current = null, identity = null, busy = false, previous = get('gk3-last-cert');

function download(name, data, type = 'application/octet-stream') {
  const a = el('a', { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const say = (text, tone = '') => { $('v-msg').textContent = text; $('v-msg').className = tone; };

function steps(stages = []) {
  $('v-steps').replaceChildren(...STEPS.map(([id, en, fr], i) => {
    const s = stages.find((x) => x.id === id);
    const li = el('li', { className: s ? (s.ok ? 'ok' : 'ko') : '' }, el('i'), el('span', { textContent: lang === 'fr' ? fr : en }));
    li.style.setProperty('--n', i);
    return li;
  }));
}
function runbook(show) { $('v-run').replaceChildren(...(show ? [el('h3', { textContent: T[lang].todo }), el('ol', {}, ...RUNBOOK[lang].map((x) => el('li', { textContent: x })))] : [])); }

async function work(fn) {
  if (busy) return;
  busy = true; say(T[lang].working); runbook(false); $('v-get').replaceChildren();
  try { await fn(); } catch (e) { say(e.message, 'ko'); } finally { busy = false; }
}

export function setVaultLang(l) {
  lang = l;
  const t = T[l];
  for (const n of document.querySelectorAll('[data-v]')) n.textContent = t[n.dataset.v];
  steps(); runbook(false); say(''); $('v-get').replaceChildren();
}
export function setVaultFiles(files, name, skipped) { current = { files, name, skipped }; steps(); say(''); runbook(false); $('v-get').replaceChildren(); }

export function initVault(l) {
  setVaultLang(l);
  $('v-mark').value = get('gk3-mark') || '';
  const pin = (mark) => { $('v-mark').value = mark; put('gk3-mark', mark); };
  $('v-mark').onchange = () => put('gk3-mark', $('v-mark').value.trim());
  $('v-make').onclick = () => work(async () => {
    identity = await makeIdentity($('v-pass').value);
    previous = null; pin(identity.fingerprint);
    download('gatekeep3r-seal-key.json', JSON.stringify(identity, null, 2), 'application/json');
    say(`${T[lang].made} ${identity.fingerprint}`, 'ok');
  });
  const pick = (button, input, fn) => { $(button).onclick = () => $(input).click(); $(input).onchange = (e) => { if (e.target.files.length) work(() => fn(e.target)).then(() => { e.target.value = ''; }); }; };
  pick('v-load', 'v-key', async (input) => {
    const k = await json(input);
    if (k.kind !== 'identity') throw new Error(T[lang].nokey);
    identity = k; say(k.fingerprint, 'ok');
  });
  $('v-seal').onclick = () => work(async () => {
    const t = T[lang];
    if (!current) throw new Error(t.nofiles);
    if (!identity) throw new Error(t.nokey);
    const prev = previous && previous.public?.x === identity.public.x ? previous : null;
    const r = await guard(current.files, { identity, pass: $('v-pass').value, previous: prev, skipped: current.skipped });
    steps(r.stages);
    if (!r.sealed) { say(`${t.not} · ${r.why}`, 'ko'); return; }
    previous = r.certificate; put('gk3-last-cert', previous); $('v-pass').value = '';
    const base = `gatekeep3r-${r.certificate.body.at.slice(0, 10)}-${r.certificate.body.n}`;
    const out = [['cert', `${base}.certificate.json`, JSON.stringify(r.certificate, null, 1)], ['vault', `${base}.gk3v`, r.vault], ['release', `${base}-release.zip`, r.release]];
    $('v-get').replaceChildren(...out.map(([k, name, data]) => el('button', { type: 'button', textContent: `⬇ ${t.dl[k]}`, onclick: () => download(name, data) })));
    say(`${t.sealed} · ${r.fingerprint}`, 'ok');
  });
  pick('v-check', 'v-cert', async (input) => {
    const t = T[lang];
    if (!current) throw new Error(t.nofiles);
    const r = await checkSeal(current.files, await json(input), $('v-mark').value.trim());
    const c = r.changes;
    const moved = c.intact ? '' : ` ${t.moved}: ${[...c.changed, ...c.added, ...c.removed].slice(0, 12).join(', ')}`;
    say(`${r.trusted ? t.ok : r.signedBy === 'expected' ? '' : t[r.signedBy]}${moved}`, r.trusted ? 'ok' : 'ko');
    runbook(!r.trusted && r.signedBy !== 'unconfirmed');
  });
  pick('v-restore', 'v-vault', async (input) => {
    const files = await openVault(await read(input), $('v-pass').value);
    download('gatekeep3r-restored.zip', zip(files), 'application/zip');
    $('v-pass').value = ''; say(T[lang].restored, 'ok');
  });
}
