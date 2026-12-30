/* Generated from gatekeep3r/src by tools/vendor-gate.mjs. Do not edit. © VTLO */
var WiBiGate = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // ../gatekeep3r/src/engine.js
  var engine_exports = {};
  __export(engine_exports, {
    HEADERS: () => HEADERS,
    VERSION: () => VERSION,
    audit: () => audit,
    detectBots: () => detectBots,
    mask: () => mask,
    publicRoot: () => publicRoot,
    safeRelease: () => safeRelease,
    seal: () => seal,
    verdict: () => verdict,
    verify: () => verify
  });

  // ../gatekeep3r/src/rules.js
  var SEVERITY = ["critical", "high", "medium", "low", "info"];
  var STATIONS = [
    ["secrets", "Keys & passwords", "Clés et mots de passe"],
    ["private", "Personal data", "Données personnelles"],
    ["web", "Web hardening", "Durcissement web"],
    ["code", "Code safety", "Sûreté du code"],
    ["supply", "Supply chain", "Chaîne logicielle"],
    ["media", "Media metadata", "Métadonnées médias"]
  ];
  var RULES = {
    "key-private": ["critical", "secrets", "Private key in a file", "Remove it, then create a new key: treat this one as leaked.", "Clé privée dans un fichier", "Retirez-la puis générez-en une nouvelle : considérez celle-ci comme divulguée."],
    "key-cloud": ["critical", "secrets", "Service access key in a file", "Revoke the key at the provider, then keep the new one outside the files you publish.", "Clé d’accès à un service dans un fichier", "Révoquez la clé chez le fournisseur et gardez la nouvelle hors des fichiers publiés."],
    "key-url": ["high", "secrets", "Password written inside an address", "Remove the user:password part and change that password.", "Mot de passe écrit dans une adresse", "Retirez la partie utilisateur:motdepasse et changez ce mot de passe."],
    "key-assign": ["high", "secrets", "Value that looks like a password or token", "If it is real, move it out of the files and change it.", "Valeur ressemblant à un mot de passe ou un jeton", "Si elle est réelle, sortez-la des fichiers et changez-la."],
    "key-jwt": ["medium", "secrets", "Session token in a file", "Delete it and end the session it belongs to.", "Jeton de session dans un fichier", "Supprimez-le et fermez la session correspondante."],
    "file-private": ["critical", "private", "Private file inside what goes online", "Keep it on your computer: the safe release leaves it out.", "Fichier privé dans ce qui part en ligne", "Gardez-le sur votre ordinateur : la version sûre l’écarte."],
    "file-home": ["info", "private", "Private file, outside the public folder", "Fine as long as only the public folder is uploaded.", "Fichier privé, hors du dossier public", "Sans risque tant que seul le dossier public est mis en ligne."],
    "pii-bank": ["critical", "private", "Bank account or card number", "Remove it from anything you publish or send.", "Numéro de compte ou de carte bancaire", "Retirez-le de tout ce que vous publiez ou envoyez."],
    "pii-list": ["high", "private", "List of e-mail addresses or phone numbers", "Do not publish contact lists; keep them encrypted and only as long as needed.", "Liste d’adresses e-mail ou de téléphones", "Ne publiez pas de liste de contacts ; chiffrez-la et ne la gardez que le temps nécessaire."],
    "web-http": ["high", "web", "Resource or form over unsecured http", "Use https.", "Ressource ou formulaire en http non sécurisé", "Utilisez https."],
    "web-pwget": ["high", "web", "Password form sent in the address", 'Use method="post" over https.', "Formulaire à mot de passe envoyé dans l’adresse", 'Utilisez method="post" en https.'],
    "web-sri": ["medium", "web", "Outside script or style without integrity check", "Host the file yourself, or add an integrity attribute.", "Script ou style externe sans contrôle d’intégrité", "Hébergez le fichier vous-même ou ajoutez un attribut integrity."],
    "web-form": ["low", "web", "Form sends data to another site", "Check that you trust it and name it in your privacy page.", "Formulaire envoyant des données vers un autre site", "Vérifiez ce prestataire et citez-le dans votre page de confidentialité."],
    "web-csp": ["medium", "web", "No Content-Security-Policy", "Add a policy (header or meta tag) and test the pages.", "Aucune Content-Security-Policy", "Ajoutez une politique (en-tête ou balise meta) et testez les pages."],
    "web-headers": ["medium", "web", "Protective response headers missing", "Set them at your host; the safe release adds a _headers file.", "En-têtes de protection manquants", "Réglez-les chez votre hébergeur ; la version sûre ajoute un fichier _headers."],
    "web-cors": ["medium", "web", "Any website may read these responses", "Replace the * origin with your own address.", "Tout site peut lire ces réponses", "Remplacez l’origine * par votre propre adresse."],
    "web-sectxt": ["low", "web", "No valid security.txt", "Add /.well-known/security.txt with a Contact and a future Expires date.", "Pas de security.txt valide", "Ajoutez /.well-known/security.txt avec Contact et une date Expires future."],
    "code-eval": ["medium", "code", "Text is executed as code", "Replace eval or new Function with plain code.", "Du texte est exécuté comme du code", "Remplacez eval ou new Function par du code classique."],
    "code-html": ["low", "code", "Variable content written as HTML", "Use textContent, or escape the value first.", "Contenu variable écrit en HTML", "Utilisez textContent ou échappez la valeur."],
    "code-origin": ["medium", "code", "Messages accepted from any window", "Check event.origin in the message handler.", "Messages acceptés de toute fenêtre", "Vérifiez event.origin dans le gestionnaire."],
    "code-token": ["medium", "code", "Token kept in browser storage", "Prefer an HttpOnly cookie set by the server.", "Jeton gardé dans le stockage du navigateur", "Préférez un cookie HttpOnly posé par le serveur."],
    "code-sql": ["high", "code", "Database query built by joining text", "Use parameterised queries.", "Requête de base de données construite par concaténation", "Utilisez des requêtes paramétrées."],
    "code-shell": ["high", "code", "System command built from variable text", "Use execFile or spawn with a list of arguments.", "Commande système construite avec du texte variable", "Utilisez execFile ou spawn avec une liste d’arguments."],
    "code-map": ["low", "code", "Source map published", "Do not upload .map files.", "Source map publiée", "Ne mettez pas les fichiers .map en ligne."],
    "sup-unpinned": ["medium", "supply", "Package version not fixed", "Set a version range and commit a lock file.", "Version de paquet non fixée", "Fixez une plage de versions et versionnez le fichier de verrouillage."],
    "sup-lock": ["low", "supply", "No lock file", "Commit the lock file so every install is identical.", "Pas de fichier de verrouillage", "Versionnez-le pour des installations identiques."],
    "sup-hook": ["medium", "supply", "Script runs automatically at install", "Read it, and remove it if it is not needed.", "Script lancé automatiquement à l’installation", "Relisez-le et retirez-le s’il est inutile."],
    "sup-action": ["low", "supply", "CI action not pinned to a commit", "Pin third-party actions to a full commit hash.", "Action CI non épinglée à un commit", "Épinglez les actions tierces à un hash complet."],
    "sup-ci": ["high", "supply", "Risky CI setting", "Avoid pull_request_target, write-all and piping downloads into a shell.", "Réglage CI risqué", "Évitez pull_request_target, write-all et les téléchargements envoyés au shell."],
    "med-gps": ["high", "media", "Picture or clip carries a location", "Publish the cleaned copy; turn location off in the camera.", "Photo ou vidéo contenant une localisation", "Publiez la copie nettoyée ; désactivez la localisation de l’appareil photo."],
    "med-meta": ["low", "media", "Picture carries hidden details", "The safe release removes them from the copy.", "Image contenant des détails cachés", "La version sûre les retire de la copie."]
  };

  // ../gatekeep3r/src/meta.js
  var ascii = (b, a, n) => String.fromCharCode(...b.subarray(a, a + n));
  function jpegSegments(b) {
    if (b[0] !== 255 || b[1] !== 216) return null;
    const segs = [];
    let p = 2;
    while (p + 4 <= b.length && b[p] === 255 && b[p + 1] !== 218) {
      const len = b[p + 2] << 8 | b[p + 3];
      if (len < 2) break;
      segs.push({ marker: b[p + 1], start: p, end: p + 2 + len });
      p += 2 + len;
    }
    return { segs, rest: p };
  }
  function exifInfo(t) {
    const le = t[0] === 73, v = new DataView(t.buffer, t.byteOffset, t.byteLength);
    const out = { gps: false, orientation: 1 };
    try {
      let p = v.getUint32(4, le);
      const n = v.getUint16(p, le);
      p += 2;
      for (let i = 0; i < n; i++, p += 12) {
        const tag = v.getUint16(p, le);
        if (tag === 34853) out.gps = true;
        if (tag === 274) out.orientation = v.getUint16(p + 8, le);
      }
    } catch {
    }
    return out;
  }
  var PNG_META = /* @__PURE__ */ new Set(["tEXt", "zTXt", "iTXt", "eXIf", "tIME"]);
  function pngChunks(b) {
    if (ascii(b, 1, 3) !== "PNG") return null;
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = [];
    for (let p = 8; p + 12 <= b.length; ) {
      const len = v.getUint32(p);
      out.push({ type: ascii(b, p + 4, 4), start: p, end: p + 12 + len });
      p += 12 + len;
    }
    return out;
  }
  function inspectMedia(path, b) {
    const ext = path.split(".").pop().toLowerCase();
    if (ext === "jpg" || ext === "jpeg") {
      const j = jpegSegments(b);
      if (!j) return null;
      const r = { gps: false, meta: false, orientation: 1 };
      for (const s of j.segs) {
        if (s.marker === 225 && ascii(b, s.start + 4, 4) === "Exif") {
          const x = exifInfo(b.subarray(s.start + 10, s.end));
          r.gps || (r.gps = x.gps);
          r.orientation = x.orientation;
          r.meta = true;
        } else if (s.marker === 225 || s.marker === 237) r.meta = true;
      }
      return r;
    }
    if (ext === "png") {
      const c = pngChunks(b);
      if (!c) return null;
      return { gps: false, meta: c.some((x) => PNG_META.has(x.type)) };
    }
    if (["mp4", "mov", "m4a", "3gp"].includes(ext)) {
      for (let i = 0; i + 4 <= b.length; i++) if (b[i] === 169 && b[i + 1] === 120 && b[i + 2] === 121 && b[i + 3] === 122) return { gps: true, meta: true };
      for (let i = 0; i + 8 <= b.length; i++) if (b[i] === 108 && ascii(b, i, 8) === "location") return { gps: true, meta: true };
      return { gps: false, meta: false };
    }
    return null;
  }
  var join = (parts) => {
    const out = new Uint8Array(parts.reduce((n, a) => n + a.length, 0));
    let o = 0;
    for (const a of parts) {
      out.set(a, o);
      o += a.length;
    }
    return out;
  };
  function endOfJpeg(b) {
    const j = jpegSegments(b);
    if (!j) return b;
    for (let i = j.rest; i + 1 < b.length; i++) {
      if (b[i] !== 255) continue;
      const m = b[i + 1];
      if (m === 217) return b.subarray(0, i + 2);
      if (m !== 0 && m !== 255 && (m < 208 || m > 215)) i += 1 + (b[i + 2] << 8 | b[i + 3]);
    }
    return b;
  }
  function stripMedia(path, b) {
    if (/\.jpe?g$/i.test(path)) b = endOfJpeg(b);
    const info = inspectMedia(path, b);
    if (!info?.meta) return b;
    const j = /\.jpe?g$/i.test(path) && jpegSegments(b);
    if (j) {
      const keep = j.segs.filter((s) => s.marker !== 225 && s.marker !== 237).map((s) => b.subarray(s.start, s.end));
      const o = info.orientation;
      const exif = o > 1 && o <= 8 ? [Uint8Array.from([255, 225, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0])] : [];
      return join([b.subarray(0, 2), ...exif, ...keep, b.subarray(j.rest)]);
    }
    const c = /\.png$/i.test(path) && pngChunks(b);
    if (c) return join([b.subarray(0, 8), ...c.filter((x) => !PNG_META.has(x.type)).map((x) => b.subarray(x.start, x.end))]);
    return b;
  }

  // ../gatekeep3r/src/zip.js
  var enc = new TextEncoder();
  var dec = new TextDecoder();
  var LIMITS = { files: 5e3, file: 64 * 1024 * 1024, total: 256 * 1024 * 1024 };
  var CRC = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 3988292384 ^ n >>> 1 : n >>> 1;
    return n >>> 0;
  });
  function crc32(b) {
    let c = 4294967295;
    for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8;
    return (c ^ 4294967295) >>> 0;
  }
  function zip(entries) {
    const locals = [], central = [];
    let offset = 0;
    for (const e of entries) {
      const name = enc.encode(e.path), data = typeof e.data === "string" ? enc.encode(e.data) : e.data, crc = crc32(data);
      const head = (sig, len) => {
        const a = new Uint8Array(len);
        new DataView(a.buffer).setUint32(0, sig, true);
        return a;
      };
      const l = head(67324752, 30 + name.length), lv = new DataView(l.buffer);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 2048, true);
      lv.setUint16(12, 33, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, name.length, true);
      l.set(name, 30);
      const c = head(33639248, 46 + name.length), cv = new DataView(c.buffer);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 2048, true);
      cv.setUint16(14, 33, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint32(42, offset, true);
      c.set(name, 46);
      locals.push(l, data);
      central.push(c);
      offset += l.length + data.length;
    }
    const size = central.reduce((n, c) => n + c.length, 0);
    const end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 101010256, true);
    ev.setUint16(8, central.length, true);
    ev.setUint16(10, central.length, true);
    ev.setUint32(12, size, true);
    ev.setUint32(16, offset, true);
    const all = [...locals, ...central, end];
    const out = new Uint8Array(all.reduce((n, a) => n + a.length, 0));
    let o = 0;
    for (const a of all) {
      out.set(a, o);
      o += a.length;
    }
    return out;
  }

  // ../gatekeep3r/src/engine.js
  var VERSION = "1.2.0";
  var dec2 = new TextDecoder();
  var TEXT = /\.(html?|css|m?js|cjs|jsx|tsx?|json|ya?ml|toml|ini|cfg|conf|txt|md|csv|tsv|xml|svg|env|sh|ps1|bat|cmd|py|php|rb|sql|map|pem|key|webmanifest|properties)$/i;
  var PRIVATE = /(^|\/)(\.env(\.(?!example|sample)[\w-]+)?|\.git\/.*|\.npmrc|\.htpasswd|id_(rsa|ed25519|ecdsa)|wibi\.config\.json|gatekeep3r\.token|[^/]+\.(voic3r|pem|key|p12|pfx|kdbx|sql|sqlite|db|bak|old))$|(^|\/)[^/]*(proch3ck|mark3ter)[^/]*(projet|project)[^/]*\.json$/i;
  var MAX_TEXT = 4 * 1024 * 1024;
  var base = (p) => p.slice(p.lastIndexOf("/") + 1);
  var mask = (s) => s.length <= 8 ? "••••" : `${s.slice(0, 4)}••••${s.slice(-2)}`;
  var BOTS = [
    ["WiBi", /(^|\/)(wibi\.config\.json|REPORT\.html|START-HERE\.html)$/],
    ["Voic3r", /\.voic3r$|(^|\/)voic3r[^/]*\.wav$/i],
    ["Mark3ter", /(^|\/)[12]-(vos-resultats|demonstrations-fictives)\//],
    ["ProCh3ck", /proch3ck/i],
    ["M3diaWorkshop", /m3diaworkshop/i]
  ];
  var detectBots = (files) => BOTS.filter(([, re]) => files.some((f) => re.test(f.path))).map(([n]) => n);
  function publicRoot(files) {
    const hit = files.map((f) => f.path).filter((p) => /(^|\/)(site|public|dist|_site)\/index\.html$/.test(p)).sort((a, b) => a.length - b.length)[0];
    return hit ? hit.slice(0, -"index.html".length) : "";
  }
  var luhn = (d) => {
    let s = 0;
    for (let i = 0; i < d.length; i++) {
      let n = +d[d.length - 1 - i];
      if (i % 2) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      s += n;
    }
    return s % 10 === 0;
  };
  var iban = (s) => {
    const t = s.replace(/\s/g, "");
    if (t.length < 15 || t.length > 34) return false;
    const r = t.slice(4) + t.slice(0, 4);
    let m = 0;
    for (const c of r) for (const d of String(parseInt(c, 36))) m = (m * 10 + +d) % 97;
    return m === 1;
  };
  var SECRETS = [
    ["key-private", /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----/g],
    ["key-cloud", /\b(?:AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,}|[sr]k_live_[0-9A-Za-z]{20,}|xox[abprs]-[0-9A-Za-z-]{20,}|sk-(?:ant-|proj-)[A-Za-z0-9_-]{24,}|hf_[A-Za-z0-9]{34}|SG\.[\w-]{22}\.[\w-]{43})(?![A-Za-z0-9_-])/g],
    ["key-url", /\b(?:https?|ftp|postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp|smtps?):\/\/[^\s/:@"'<>]{1,64}:([^\s/@"'<>${}]{3,128})@/g],
    ["key-assign", /(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret|motdepasse)["']?\s*[:=]\s*["']([^"'\s<>{}$]{8,128})["']/gi],
    ["key-jwt", /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g]
  ];
  var PLACEHOLDER = /^(x+|\*+|\.+|•+|changeme|example|exemple|password|your[_-].*|votre[_-].*|todo|test(ing)?1?2?3?)$/i;
  var lineOf = (t, i) => {
    let n = 1;
    for (let p = t.indexOf("\n"); p !== -1 && p < i; p = t.indexOf("\n", p + 1)) n++;
    return n;
  };
  function audit(files, opts = {}) {
    const today = opts.today || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const root = opts.root ?? publicRoot(files);
    const findings = [], seen = /* @__PURE__ */ new Map();
    const add = (rule, file, line = 0, proof = "") => {
      const key = `${rule}|${file}`;
      const n = seen.get(key) || 0;
      seen.set(key, n + 1);
      if (n >= 3) return;
      const [severity, station] = RULES[rule];
      findings.push({ rule, severity, station, file, line, proof, public: file === "" || file.startsWith(root) });
    };
    let unread = 0;
    const pages = [];
    let headers = "", secTxt = null;
    for (const f of files) {
      const p = f.path, isPublic = p.startsWith(root), rel = isPublic ? p.slice(root.length) : p;
      if (PRIVATE.test(p)) add(isPublic ? "file-private" : "file-home", p);
      const media = inspectMedia(p, f.data);
      if (media?.gps) add(isPublic ? "med-gps" : "file-home", p);
      else if (media?.meta && isPublic) add("med-meta", p);
      if (!(TEXT.test(p) || /(^|\/)(_headers|_redirects|\.htpasswd|\.npmrc|\.env[\w.-]*|id_\w+|Dockerfile)$/.test(p))) continue;
      if (f.data.length > MAX_TEXT) {
        unread++;
        continue;
      }
      const text = dec2.decode(f.data);
      for (const [rule, re] of SECRETS) {
        re.lastIndex = 0;
        let m;
        while (m = re.exec(text)) {
          const value = m[1] || m[0];
          if ((rule === "key-assign" || rule === "key-url") && (PLACEHOLDER.test(value) || /^[a-z_-]+$|^[A-Z_]+$|^[#./]/.test(value))) continue;
          add(rule, p, lineOf(text, m.index), rule === "key-private" ? "PEM" : mask(value));
        }
      }
      for (const m of text.matchAll(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g)) if (iban(m[0])) add("pii-bank", p, lineOf(text, m.index), mask(m[0]));
      for (const m of text.matchAll(/(?<![\w.-])(?:4\d{3}|5[1-5]\d{2}|3[47]\d{2})(?:[ -]?\d){9,12}(?![\w.-])/g)) {
        const d = m[0].replace(/\D/g, "");
        if ((d.length === 15 || d.length === 16) && luhn(d)) add("pii-bank", p, lineOf(text, m.index), mask(d));
      }
      if (/\.(csv|tsv|json|txt|xml|sql)$/i.test(p) && !/(^|\/)(LICENSE|NOTICE|AUTHORS)[^/]*$/i.test(p)) {
        const mails = new Set(text.match(/[\w.+-]{1,64}@[\w-]+(?:\.[\w-]+)+/g) || []), tels = new Set(text.match(/(?<!\d)(?:\+33 ?|0)[1-9](?:[ .-]?\d{2}){4}(?!\d)/g) || []);
        if (mails.size >= 5 || tels.size >= 5) add("pii-list", p, 0, `${mails.size} @ · ${tels.size} ☎`);
      }
      if (/\.html?$/i.test(p)) {
        pages.push({ p, isPublic, csp: /<meta[^>]+http-equiv=["']?content-security-policy/i.test(text) });
        for (const m of text.matchAll(/<(script|link|img|iframe|form|audio|video|source)\b[^>]*>/gi)) {
          const tag = m[0], name = m[1].toLowerCase(), url = /\s(?:src|href|action)\s*=\s*["']?\s*((?:https?:)?\/\/[^"'\s>]+)/i.exec(tag)?.[1];
          if (!url || name === "link" && !/rel\s*=\s*["']?(stylesheet|preload|modulepreload)/i.test(tag)) continue;
          if (/^http:\/\//i.test(url)) add("web-http", p, lineOf(text, m.index), url.slice(0, 80));
          if ((name === "script" || name === "link") && !/\sintegrity\s*=/i.test(tag)) add("web-sri", p, lineOf(text, m.index), url.slice(0, 80));
          if (name === "form") add("web-form", p, lineOf(text, m.index), url.slice(0, 80));
        }
        for (const m of text.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)) if (/type\s*=\s*["']?password/i.test(m[2]) && !/method\s*=\s*["']?post/i.test(m[1])) add("web-pwget", p, lineOf(text, m.index));
      }
      if (/\.(m?js|cjs|jsx|tsx?|html?|php|py)$/i.test(p) && !/(^|\/)(vendor|node_modules)\//.test(p)) {
        const hit = (rule, re) => {
          const m = re.exec(text);
          if (m) add(rule, p, lineOf(text, m.index));
        };
        hit("code-eval", /(?<![\w.$])eval\s*\(|new Function\s*\(/);
        hit("code-html", /\.(?:inner|outer)HTML\s*\+?=(?!\s*(?:"[^"\n]*"\s*;|'[^'\n]*'\s*;|`[^`$]*`))|document\.write\s*\(/);
        if (/addEventListener\(\s*["']message["']/.test(text) && !/\.origin\b/.test(text)) add("code-origin", p);
        hit("code-token", /(?:local|session)Storage\.setItem\(\s*["'`][^"'`]*(?:token|jwt|secret|password)/i);
        hit("code-sql", /["'`]\s*(?:SELECT|INSERT|UPDATE|DELETE)\b[^"'`\n]{0,160}\b(?:FROM|INTO|SET|WHERE)\b[^"'`\n]{0,160}(?:\$\{|["'`]\s*\+\s*[A-Za-z_])/);
        hit("code-shell", /(?<![.\w])(?:exec|execSync)\s*\(\s*(?:`[^`]*\$\{|[^)\n]{0,80}["']\s*\+)|os\.system\s*\(\s*f["']|shell\s*=\s*True/);
      }
      if (/\.map$/i.test(p) && isPublic && /"sources"\s*:/.test(text)) add("code-map", p);
      if (base(p) === "package.json") {
        try {
          const j = JSON.parse(text), deps = { ...j.dependencies, ...j.devDependencies };
          for (const [n, v] of Object.entries(deps)) if (/^(\*|latest|)$|^(git\+|git:|https?:)/.test(v)) add("sup-unpinned", p, 0, `${n}@${v || "*"}`.slice(0, 80));
          if (j.scripts?.preinstall || j.scripts?.postinstall || j.scripts?.install) add("sup-hook", p);
          const dir = p.slice(0, -"package.json".length);
          if (Object.keys(deps).length && !files.some((x) => ["package-lock.json", "pnpm-lock.yaml", "yarn.lock"].some((l) => x.path === dir + l))) add("sup-lock", p);
        } catch {
        }
      }
      if (/(^|\/)\.github\/workflows\/[^/]+\.ya?ml$/.test(p)) {
        for (const m of text.matchAll(/uses:\s*(?!actions\/|github\/|\.\/)([\w.-]+\/[\w./-]+)@(?![0-9a-f]{40}\b)\S+/g)) add("sup-action", p, lineOf(text, m.index), m[1]);
        const risky = /pull_request_target|write-all|(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+)?(?:ba)?sh\b/.exec(text);
        if (risky) add("sup-ci", p, lineOf(text, risky.index));
      }
      if (rel === "_headers" || isPublic && /(^|\/)(netlify\.toml|vercel\.json|\.htaccess)$/.test(p)) headers += `
${text}`;
      if (rel === ".well-known/security.txt") secTxt = text;
    }
    const site = pages.filter((x) => x.isPublic);
    const isSite = site.some((x) => x.p === `${root}index.html`);
    if (isSite) {
      if (!/content-security-policy\s*[:"']/i.test(headers) && site.some((x) => !x.csp)) add("web-csp", "");
      const missing = ["X-Content-Type-Options", "Referrer-Policy", "Strict-Transport-Security"].filter((h) => !new RegExp(h, "i").test(headers));
      if (!/frame-ancestors|X-Frame-Options/i.test(headers)) missing.push("X-Frame-Options");
      if (missing.length) add("web-headers", "", 0, missing.join(", "));
      const exp = secTxt && /^Expires:\s*(\S+)/im.exec(secTxt)?.[1];
      if (!secTxt || !/^Contact:/im.test(secTxt) || !exp || exp.slice(0, 10) < today) add("web-sectxt", "");
    }
    if (/Access-Control-Allow-Origin["']?\s*[:,]?\s*["']?\*/i.test(headers)) add("web-cors", "");
    findings.sort((a, b) => SEVERITY.indexOf(a.severity) - SEVERITY.indexOf(b.severity) || a.file.localeCompare(b.file) || a.line - b.line);
    return { version: VERSION, date: today, root, bots: detectBots(files), files: files.length, unread, findings, ...verdict(findings) };
  }
  var WEIGHT = { critical: 30, high: 12, medium: 5, low: 2, info: 0 };
  function verdict(findings) {
    const counts = Object.fromEntries(SEVERITY.map((s) => [s, findings.filter((f) => f.severity === s).length]));
    const score = Math.max(0, 100 - findings.reduce((n, f) => n + WEIGHT[f.severity], 0));
    const gate = counts.critical || counts.high ? "closed" : counts.medium ? "caution" : "open";
    const stations = Object.fromEntries(STATIONS.map(([id]) => [id, SEVERITY.find((s) => s !== "info" && findings.some((f) => f.station === id && f.severity === s)) || "clear"]));
    return { counts, score, gate, stations };
  }
  var HEADERS = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000
  Content-Security-Policy-Report-Only: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'
`;
  function safeRelease(files, report) {
    const root = report.root, out = [], left = [];
    for (const f of files) {
      if (!f.path.startsWith(root)) continue;
      const path = f.path.slice(root.length);
      if (PRIVATE.test(f.path) || /\.map$/i.test(path)) {
        left.push(path);
        continue;
      }
      out.push({ path, data: stripMedia(path, f.data) });
    }
    if (out.some((f) => f.path === "index.html") && !out.some((f) => f.path === "_headers")) out.push({ path: "_headers", data: new TextEncoder().encode(HEADERS) });
    const after = audit(out, { root: "", today: report.date });
    return { files: out, left, after, blocked: after.gate === "closed", zip: () => zip(out) };
  }
  async function seal(files, date) {
    const entries = [];
    for (const f of [...files].sort((a, b) => a.path < b.path ? -1 : 1)) {
      const h = new Uint8Array(await crypto.subtle.digest("SHA-256", f.data));
      entries.push([f.path, [...h].map((x) => x.toString(16).padStart(2, "0")).join("")]);
    }
    return { gatekeep3r: VERSION, date, algorithm: "SHA-256", files: Object.fromEntries(entries) };
  }
  async function verify(files, manifest) {
    const now = (await seal(files, manifest.date)).files, old = manifest.files || {};
    const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const changed = Object.keys(now).filter((p) => has(old, p) && old[p] !== now[p]);
    const added = Object.keys(now).filter((p) => !has(old, p));
    const removed = Object.keys(old).filter((p) => !has(now, p));
    return { changed, added, removed, intact: !changed.length && !added.length && !removed.length };
  }
  return __toCommonJS(engine_exports);
})();
