// Media metadata: find what a picture or clip says about its author, and remove it from copies.
const ascii = (b, a, n) => String.fromCharCode(...b.subarray(a, a + n));

function jpegSegments(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  const segs = []; let p = 2;
  while (p + 4 <= b.length && b[p] === 0xff && b[p + 1] !== 0xda) {
    const len = (b[p + 2] << 8) | b[p + 3];
    if (len < 2) break;
    segs.push({ marker: b[p + 1], start: p, end: p + 2 + len });
    p += 2 + len;
  }
  return { segs, rest: p };
}

function exifInfo(t) { // t = TIFF block
  const le = t[0] === 0x49, v = new DataView(t.buffer, t.byteOffset, t.byteLength);
  const out = { gps: false, orientation: 1 };
  try {
    let p = v.getUint32(4, le); const n = v.getUint16(p, le); p += 2;
    for (let i = 0; i < n; i++, p += 12) {
      const tag = v.getUint16(p, le);
      if (tag === 0x8825) out.gps = true;
      if (tag === 0x0112) out.orientation = v.getUint16(p + 8, le);
    }
  } catch { /* truncated block */ }
  return out;
}

const PNG_META = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);
function pngChunks(b) {
  if (ascii(b, 1, 3) !== 'PNG') return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = [];
  for (let p = 8; p + 12 <= b.length;) { const len = v.getUint32(p); out.push({ type: ascii(b, p + 4, 4), start: p, end: p + 12 + len }); p += 12 + len; }
  return out;
}

export function inspectMedia(path, b) {
  const ext = path.split('.').pop().toLowerCase();
  if (ext === 'jpg' || ext === 'jpeg') {
    const j = jpegSegments(b); if (!j) return null;
    const r = { gps: false, meta: false, orientation: 1 };
    for (const s of j.segs) {
      if (s.marker === 0xe1 && ascii(b, s.start + 4, 4) === 'Exif') { const x = exifInfo(b.subarray(s.start + 10, s.end)); r.gps ||= x.gps; r.orientation = x.orientation; r.meta = true; }
      else if (s.marker === 0xe1 || s.marker === 0xed) r.meta = true;
    }
    return r;
  }
  if (ext === 'png') {
    const c = pngChunks(b); if (!c) return null;
    return { gps: false, meta: c.some((x) => PNG_META.has(x.type)) };
  }
  if (['mp4', 'mov', 'm4a', '3gp'].includes(ext)) {
    // ©xyz atom or the QuickTime location key
    for (let i = 0; i + 4 <= b.length; i++) if (b[i] === 0xa9 && b[i + 1] === 0x78 && b[i + 2] === 0x79 && b[i + 3] === 0x7a) return { gps: true, meta: true };
    for (let i = 0; i + 8 <= b.length; i++) if (b[i] === 0x6c && ascii(b, i, 8) === 'location') return { gps: true, meta: true };
    return { gps: false, meta: false };
  }
  return null;
}

const join = (parts) => { const out = new Uint8Array(parts.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of parts) { out.set(a, o); o += a.length; } return out; };

// Returns a cleaned copy, or the same bytes when nothing can safely be removed.
function endOfJpeg(b) {
  const j = jpegSegments(b);
  if (!j) return b;
  for (let i = j.rest; i + 1 < b.length; i++) {
    if (b[i] !== 0xff) continue;
    const m = b[i + 1];
    if (m === 0xd9) return b.subarray(0, i + 2);
    if (m !== 0 && m !== 0xff && (m < 0xd0 || m > 0xd7)) i += 1 + ((b[i + 2] << 8) | b[i + 3]); // a table or scan header
  }
  return b;
}

export function stripMedia(path, b) {
  if (/\.jpe?g$/i.test(path)) b = endOfJpeg(b); // drop whatever follows the picture, such as a motion-photo video
  const info = inspectMedia(path, b);
  if (!info?.meta) return b;
  const j = /\.jpe?g$/i.test(path) && jpegSegments(b);
  if (j) {
    const keep = j.segs.filter((s) => s.marker !== 0xe1 && s.marker !== 0xed).map((s) => b.subarray(s.start, s.end));
    // keep only the rotation tag, so phone pictures do not turn sideways
    const o = info.orientation;
    const exif = o > 1 && o <= 8 ? [Uint8Array.from([0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0])] : [];
    return join([b.subarray(0, 2), ...exif, ...keep, b.subarray(j.rest)]);
  }
  const c = /\.png$/i.test(path) && pngChunks(b);
  if (c) return join([b.subarray(0, 8), ...c.filter((x) => !PNG_META.has(x.type)).map((x) => b.subarray(x.start, x.end))]);
  return b;
}
