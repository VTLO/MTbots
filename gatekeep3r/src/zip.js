// Minimal zip reader (stored + deflate) and writer (stored). No dependency.
const enc = new TextEncoder(), dec = new TextDecoder();
export const LIMITS = { files: 5000, file: 64 * 1024 * 1024, total: 256 * 1024 * 1024 };

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

export function safePath(p) {
  const parts = String(p).replace(/\\/g, '/').split('/').filter((s) => s && s !== '.');
  return parts.includes('..') || !parts.length ? null : parts.join('/');
}

async function inflate(data, max) {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const chunks = []; let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > max) { await reader.cancel(); throw new Error('zip entry too large'); }
    chunks.push(value);
  }
  const out = new Uint8Array(n); let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

export async function unzip(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let end = buf.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip file');
  const count = v.getUint16(end + 10, true);
  if (count > LIMITS.files) throw new Error('too many files in zip');
  let p = v.getUint32(end + 16, true), total = 0;
  const files = [], skipped = [];
  for (let i = 0; i < count; i++) {
    const flags = v.getUint16(p + 8, true), method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true), extra = v.getUint16(p + 30, true), comment = v.getUint16(p + 32, true), local = v.getUint32(p + 42, true);
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extra + comment;
    if (name.endsWith('/')) continue;
    const path = safePath(name);
    if (!path || flags & 1 || (method !== 0 && method !== 8)) { skipped.push(name); continue; }
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const raw = buf.subarray(start, start + size);
    const data = method ? await inflate(raw, LIMITS.file) : raw;
    total += data.length;
    if (total > LIMITS.total) throw new Error('zip content too large');
    files.push({ path, data });
  }
  return { files, skipped };
}

export function zip(entries) {
  const locals = [], central = []; let offset = 0;
  for (const e of entries) {
    const name = enc.encode(e.path), data = typeof e.data === 'string' ? enc.encode(e.data) : e.data, crc = crc32(data);
    const head = (sig, len) => { const a = new Uint8Array(len); new DataView(a.buffer).setUint32(0, sig, true); return a; };
    const l = head(0x04034b50, 30 + name.length), lv = new DataView(l.buffer);
    lv.setUint16(4, 20, true); lv.setUint16(6, 0x800, true); lv.setUint16(12, 33, true);
    lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true); lv.setUint16(26, name.length, true); l.set(name, 30);
    const c = head(0x02014b50, 46 + name.length), cv = new DataView(c.buffer);
    cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x800, true); cv.setUint16(14, 33, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true); c.set(name, 46);
    locals.push(l, data); central.push(c); offset += l.length + data.length;
  }
  const size = central.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, central.length, true); ev.setUint16(10, central.length, true); ev.setUint32(12, size, true); ev.setUint32(16, offset, true);
  const all = [...locals, ...central, end];
  const out = new Uint8Array(all.reduce((n, a) => n + a.length, 0)); let o = 0;
  for (const a of all) { out.set(a, o); o += a.length; }
  return out;
}
