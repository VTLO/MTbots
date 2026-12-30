/* WiBi engine — MTbot#1 "Website Build3r" [PreTrained#1] · © VTLO · MIT
 * Deterministic: config in → static website pack out. No AI, no network, no dependency.
 * Runs unchanged in a browser and in Node 18+. */
(function (root) {
'use strict';
const VERSION = '1.2.0';

/* ---------------------------------------------------------------- catalogue */
const THEMES = {
  neon:    { bg:'#07080c', bg2:'#0f1119', tx:'#f3f5f9', mut:'#9aa1b0', line:'#232736', accent:'#2fd6ff', font:'sans',  r:'8px',  dark:true },
  studio:  { bg:'#ffffff', bg2:'#f4f5f7', tx:'#14161a', mut:'#5a606b', line:'#e2e4e9', accent:'#3553d1', font:'sans',  r:'10px', dark:false },
  atelier: { bg:'#fbf7f1', bg2:'#f2eadf', tx:'#2a211b', mut:'#6f6258', line:'#e4d8c8', accent:'#9c4a2a', font:'serif', r:'3px',  dark:false },
  nature:  { bg:'#f5f8f3', bg2:'#e9f0e4', tx:'#182319', mut:'#55655a', line:'#d6e1d0', accent:'#2f6b3c', font:'round', r:'16px', dark:false },
  noir:    { bg:'#000000', bg2:'#0c0c0c', tx:'#ffffff', mut:'#a0a0a0', line:'#262626', accent:'#ff3b41', font:'condensed', r:'0px', dark:true }
};
const FONTS = {
  sans: 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif',
  serif: '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif',
  round: 'ui-rounded,"Segoe UI",Nunito,Quicksand,system-ui,sans-serif',
  condensed: '"Roboto Condensed","Arial Narrow","Helvetica Neue",Arial,sans-serif'
};
/* Host identity is legally required in French "mentions légales": prefilled, user-editable, to be checked. */
const HOSTS = {
  cloudflare: { label:'Cloudflare Pages', name:'Cloudflare, Inc.', address:'101 Townsend Street, San Francisco, CA 94107, USA', phone:'+1 650 319 8930', url:'https://www.cloudflare.com' },
  netlify:    { label:'Netlify', name:'Netlify, Inc.', address:'512 2nd Street, Suite 200, San Francisco, CA 94107, USA', phone:'+1 415 691 1573', url:'https://www.netlify.com' },
  github:     { label:'GitHub Pages', name:'GitHub, Inc.', address:'88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA', phone:'+1 877 448 4820', url:'https://github.com' },
  other:      { label:'Other / Autre', name:'', address:'', phone:'', url:'' }
};
const TYPES = ['showcase', 'local', 'portfolio', 'artist'];
const STATUS = ['micro', 'company', 'association', 'personal'];

const SITE_I18N = {
  fr: { home:'Accueil', about:'À propos', contact:'Contact', legal:'Mentions légales', privacy:'Confidentialité',
    sections:{ showcase:'Nos services', local:'Notre carte', portfolio:'Réalisations', artist:'Dates & projets' },
    gallery:'Galerie', hours:'Horaires', cta:'Nous contacter', address:'Adresse', phone:'Téléphone', email:'E-mail', map:'Voir sur la carte',
    name:'Votre nom', message:'Votre message', send:'Envoyer', skip:'Aller au contenu', menu:'Menu',
    mailnote:'Ce bouton ouvre votre messagerie : rien n’est enregistré par ce site.',
    netnote:'Votre message est transmis par le service de formulaires de l’hébergeur (Netlify).',
    nf:'Page introuvable', back:'Retour à l’accueil', follow:'Suivez-nous' },
  en: { home:'Home', about:'About', contact:'Contact', legal:'Legal notice', privacy:'Privacy',
    sections:{ showcase:'Our services', local:'Our menu', portfolio:'Selected work', artist:'Dates & projects' },
    gallery:'Gallery', hours:'Opening hours', cta:'Get in touch', address:'Address', phone:'Phone', email:'Email', map:'View on map',
    name:'Your name', message:'Your message', send:'Send', skip:'Skip to content', menu:'Menu',
    mailnote:'This button opens your mail app: nothing is stored by this website.',
    netnote:'Your message is delivered by the host’s form service (Netlify).',
    nf:'Page not found', back:'Back to home', follow:'Follow us' }
};

/* ---------------------------------------------------------------- helpers */
const str = v => String(v == null ? '' : v).trim();
const esc = v => str(v).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const paras = v => str(v).split(/\n\s*\n/).filter(Boolean).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('\n');
const lines = v => str(v).split('\n').map(str).filter(Boolean);
const slug = v => str(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'website';
const httpUrl = v => { try { const u = new URL(str(v)); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (e) { return ''; } };
const enc = new TextEncoder();
const bytes = v => typeof v === 'string' ? enc.encode(v) : v;

const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const hex = a => '#' + a.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
const lum = h => { const [r, g, b] = rgb(h).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
/* Push the accent toward black or white until it is readable (WCAG AA 4.5:1) on both backgrounds. */
function readable(accent, t) {
  const ok = c => Math.min(contrast(c, t.bg), contrast(c, t.bg2)) >= 4.5;
  let c = accent;
  for (let i = 1; i <= 20 && !ok(c); i++) c = hex(rgb(accent).map(x => x + ((t.dark ? 255 : 0) - x) * i / 20));
  return c;
}
const onColor = c => contrast(c, '#ffffff') >= contrast(c, '#000000') ? '#ffffff' : '#000000';

/* ---------------------------------------------------------------- config */
function normalize(input) {
  const c = Object.assign({}, input || {});
  c.type = TYPES.includes(c.type) ? c.type : 'showcase';
  c.siteLang = c.siteLang === 'en' ? 'en' : 'fr';
  c.theme = THEMES[c.theme] ? c.theme : 'neon';
  c.status = STATUS.includes(c.status) ? c.status : 'micro';
  c.host = HOSTS[c.host] ? c.host : 'cloudflare';
  const tpl = root.WiBiTemplates && root.WiBiTemplates.get(str(c.template));
  c.template = tpl ? tpl.id : 'classic';
  c.motion = c.motion === 'off' ? 'off' : 'on';
  c.accent = /^#[0-9a-f]{6}$/i.test(str(c.accent)) ? str(c.accent).toLowerCase() : (tpl && tpl.accent) || THEMES[c.theme].accent;
  c.form = c.form === 'netlify' && c.host === 'netlify' ? 'netlify' : 'mailto';
  c.url = httpUrl(c.url).replace(/\/+$/, '');
  c.images = Array.isArray(c.images) ? c.images.filter(i => i && i.data && i.name).slice(0, 12) : [];
  return c;
}

/* Returns [{field, code}] — empty when the build may start. */
function validate(input) {
  const c = normalize(input), out = [];
  const need = f => { if (!str(c[f])) out.push({ field:f, code:'required' }); };
  ['name', 'tagline', 'about', 'services', 'email', 'phone'].forEach(need);
  if (c.status !== 'personal') { need('owner'); need('address'); need('city'); }
  else need('owner');
  if (c.status === 'micro' || c.status === 'company') {
    need('siren');
    const s = str(c.siren).replace(/\s/g, '');
    if (s && !/^(\d{9}|\d{14})$/.test(s)) out.push({ field:'siren', code:'siren' });
  }
  if (c.status === 'company') { need('legalForm'); need('capital'); need('rcs'); }
  if (c.host === 'other') { need('hostName'); need('hostAddress'); need('hostPhone'); }
  if (str(c.email) && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(str(c.email))) out.push({ field:'email', code:'email' });
  if (str(c.phone) && str(c.phone).replace(/\D/g, '').length < 6) out.push({ field:'phone', code:'phone' });
  if (str(input && input.url) && !c.url) out.push({ field:'url', code:'url' });
  lines(c.socials).forEach(l => { if (!httpUrl(l)) out.push({ field:'socials', code:'url' }); });
  return out;
}

function warnings(c) {
  const w = [], commercial = c.status === 'micro' || c.status === 'company';
  if (c.host === 'github' && commercial) w.push({ code:'gh-commercial', fr:'GitHub Pages n’est pas prévu pour héberger gratuitement une activité commerciale : préférez Cloudflare Pages ou Netlify.', en:'GitHub Pages is not meant as free hosting for a business: prefer Cloudflare Pages or Netlify.' });
  if (!c.url) w.push({ code:'no-url', fr:'Aucune adresse web saisie : sitemap, URL canoniques et image de partage sont omis. Reconstruisez une fois l’adresse connue.', en:'No web address given: sitemap, canonical URLs and share image are omitted. Rebuild once you know it.' });
  if (c.host !== 'other') w.push({ code:'host-check', fr:'Vérifiez les coordonnées de l’hébergeur dans les mentions légales : elles peuvent changer.', en:'Check the host contact details in the legal notice: they can change.' });
  w.push({ code:'legal-check', fr:'Les textes légaux sont des modèles : relisez-les (activité réglementée, TVA, CGV si vente).', en:'Legal texts are templates: review them (regulated activity, VAT, sales terms if you sell).' });
  if (str(c.hostName) && c.host !== 'other') w.push({ code:'host-override', fr:'Les champs d’hébergeur saisis remplacent les valeurs par défaut.', en:'Your host fields replace the defaults.' });
  return w;
}

/* ---------------------------------------------------------------- binary: CRC, PNG, ZIP, EXIF */
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc32(d) { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
async function deflate(d, format) {
  const s = new Blob([d]).stream().pipeThrough(new CompressionStream(format));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
function concat(parts) { const o = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; }
const u16 = v => new Uint8Array([v & 255, v >> 8 & 255]);
const u32 = v => new Uint8Array([v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24 & 255]);
const be32 = v => new Uint8Array([v >>> 24 & 255, v >> 16 & 255, v >> 8 & 255, v & 255]);

/* Brand mark: accent field with a white/black nabla, drawn pixel by pixel (no canvas needed). */
async function png(w, h, accent, bg) {
  const A = rgb(accent), B = rgb(bg), F = rgb(onColor(accent)), raw = new Uint8Array(h * (w * 3 + 1));
  const s = Math.min(w, h), cx = w / 2, top = h / 2 - s * .22, bot = h / 2 + s * .26, half = s * .27, full = w !== h;
  const inTri = (x, y, k) => y >= top + k && y <= bot - k * 2 && Math.abs(x - cx) <= (half - k * 1.6) * (bot - y - k * 2) / (bot - top - k * 2);
  for (let y = 0, i = 0; y < h; y++) {
    raw[i++] = 0;
    for (let x = 0; x < w; x++) {
      let col = A;
      if (full) { const g = Math.max(0, 1 - Math.hypot(x - cx, y - h / 2) / (h * .9)); col = B.map((v, k) => v + (A[k] - v) * g * .55); if (inTri(x, y, 0)) col = A; if (inTri(x, y, s * .035)) col = B; }
      else if (inTri(x, y, 0) && !inTri(x, y, s * .06)) col = F;
      raw[i++] = col[0]; raw[i++] = col[1]; raw[i++] = col[2];
    }
  }
  const chunk = (type, data) => { const td = concat([enc.encode(type), data]); return concat([be32(data.length), td, be32(crc32(td))]); };
  return concat([new Uint8Array([137,80,78,71,13,10,26,10]), chunk('IHDR', concat([be32(w), be32(h), new Uint8Array([8,2,0,0,0])])), chunk('IDAT', await deflate(raw, 'deflate')), chunk('IEND', new Uint8Array(0))]);
}

async function zip(files) {
  const now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1,
    date = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
  const local = [], central = []; let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.path), data = bytes(f.data), crc = crc32(data);
    let body = await deflate(data, 'deflate-raw'), method = 8;
    if (body.length >= data.length) { body = data; method = 0; }
    const mode = /\.sh$/.test(f.path) ? 0o100755 : 0o100644;
    const common = [u16(20), u16(0x800), u16(method), u16(time), u16(date), u32(crc), u32(body.length), u32(data.length), u16(name.length), u16(0)];
    const head = concat([u32(0x04034b50), ...common, name]);
    central.push(concat([u32(0x02014b50), u16(0x0314), ...common, u16(0), u16(0), u16(0), u32((mode << 16) >>> 0), u32(offset), name]));
    local.push(head, body); offset += head.length + body.length;
  }
  const cd = concat(central);
  return concat([...local, cd, u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cd.length), u32(offset), u16(0)]);
}

/* Photo metadata (camera, GPS, XMP, comments, appended video) is removed from JPEG, PNG and WebP.
   Only the rotation value is written back. A file that cannot be parsed returns null: it is not published. */
const ascii = (d, a, n) => String.fromCharCode(...d.subarray(a, a + n));
function orientationOf(t) {
  try {
    const v = new DataView(t.buffer, t.byteOffset, t.byteLength), le = v.getUint16(0) === 0x4949;
    let p = v.getUint32(4, le); const n = v.getUint16(p, le); p += 2;
    for (let k = 0; k < n; k++, p += 12) if (v.getUint16(p, le) === 0x0112) { const o = v.getUint16(p + 8, le); return o > 1 && o <= 8 ? o : 0; }
  } catch (e) { /* unreadable metadata is dropped */ }
  return 0;
}
const tiff = o => new Uint8Array([77,77,0,42,0,0,0,8,0,1,1,18,0,3,0,0,0,1,0,o,0,0,0,0,0,0]);

function cleanJpeg(d) {
  const kept = []; let i = 2, o = 0, scan = false;
  while (i + 1 < d.length) {
    if (scan && (d[i] !== 0xff || d[i + 1] === 0 || (d[i + 1] >= 0xd0 && d[i + 1] <= 0xd7))) { // picture data
      let j = i + 1; while (j + 1 < d.length && !(d[j] === 0xff && d[j + 1] !== 0 && (d[j + 1] < 0xd0 || d[j + 1] > 0xd7))) j++;
      kept.push(d.subarray(i, j)); i = j; continue;
    }
    if (d[i] !== 0xff) return null;
    const m = d[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0xd9) { // end of picture: whatever follows is left behind
      const head = o ? concat([new Uint8Array([0xff,0xe1,0,34,69,120,105,102,0,0]), tiff(o)]) : new Uint8Array(0);
      return concat([new Uint8Array([0xff,0xd8]), head, ...kept, new Uint8Array([0xff,0xd9])]);
    }
    const len = (d[i + 2] << 8 | d[i + 3]) + 2;
    if (len < 4 || i + len > d.length) return null;
    const seg = d.subarray(i, i + len);
    if (m === 0xe1) { if (ascii(seg, 4, 4) === 'Exif') o = o || orientationOf(seg.subarray(10)); }
    else if (!(m === 0xed || m === 0xfe || (m === 0xe2 && ascii(seg, 4, 3) === 'MPF'))) kept.push(seg);
    if (m === 0xda) scan = true;
    i += len;
  }
  return null;
}
function cleanPng(d) {
  const kept = [d.subarray(0, 8)], v = new DataView(d.buffer, d.byteOffset, d.byteLength);
  for (let i = 8; i + 12 <= d.length;) {
    const n = v.getUint32(i) + 12, type = ascii(d, i + 4, 4);
    if (i + n > d.length) return null;
    if (type === 'eXIf') { const o = orientationOf(d.subarray(i + 8, i + n - 4)); if (o) { const body = concat([enc.encode('eXIf'), tiff(o)]); kept.push(concat([be32(26), body, be32(crc32(body))])); } }
    else if (!['tEXt', 'zTXt', 'iTXt', 'tIME'].includes(type)) kept.push(d.subarray(i, i + n));
    i += n;
    if (type === 'IEND') return concat(kept);
  }
  return null;
}
function cleanWebp(d) {
  const v = new DataView(d.buffer, d.byteOffset, d.byteLength);
  if (d.length < 20 || ascii(d, 8, 4) !== 'WEBP') return null;
  const end = v.getUint32(4, true) + 8, chunks = []; let o = 0;
  if (end > d.length) return null;
  for (let i = 12; i + 8 <= end;) {
    const size = v.getUint32(i + 4, true), n = 8 + size + (size & 1), type = ascii(d, i, 4);
    if (i + 8 + size > end) return null;
    if (type === 'EXIF') { const t = d.subarray(i + 8, i + 8 + size); o = orientationOf(ascii(t, 0, 4) === 'Exif' ? t.subarray(6) : t); }
    else if (type !== 'XMP ') chunks.push({ type, data:d.slice(i, Math.min(i + n, d.length)) });
    i += n;
  }
  const head = chunks.find(c => c.type === 'VP8X');
  if (head) { head.data[8] &= ~0x0c; if (o) { head.data[8] |= 0x08; chunks.push({ type:'EXIF', data:concat([enc.encode('EXIF'), u32(26), tiff(o)]) }); } }
  const body = concat([enc.encode('WEBP'), ...chunks.map(c => c.data)]);
  return concat([enc.encode('RIFF'), u32(body.length), body]);
}
function cleanPhoto(d, ext) {
  if (ext === 'jpg') return d[0] === 0xff && d[1] === 0xd8 ? cleanJpeg(d) : null;
  return ext === 'png' ? cleanPng(d) : ext === 'webp' ? cleanWebp(d) : d;
}

root.WiBiCore = { VERSION, THEMES, FONTS, HOSTS, TYPES, STATUS, SITE_I18N, str, esc, paras, lines, slug, httpUrl, bytes,
  contrast, readable, onColor, normalize, validate, warnings, crc32, png, zip, cleanPhoto };
})(typeof globalThis !== 'undefined' ? globalThis : this);
