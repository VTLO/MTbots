// Original monogram icons drawn from strokes (no font, no image library) and written as PNG.
import { crc32 } from './zip.js';

// Letters as polylines on a 4 x 6 grid.
const G = {
  A: '06 02 20 42 46|04 44', B: '00 30 41 42 33 03|33 44 45 36 06|00 06', C: '41 30 10 01 05 16 36 45', D: '00 20 42 44 26 06 00', E: '40 00 06 46|03 33', F: '40 00 06|03 33',
  G: '41 30 10 01 05 16 36 45 43 23', H: '00 06|40 46|03 43', I: '10 30|20 26|16 36', J: '40 45 36 16 05', K: '00 06|40 04|13 46', L: '00 06 46', M: '06 00 23 40 46', N: '06 00 46 40',
  O: '10 30 41 45 36 16 05 01 10', P: '06 00 30 41 42 33 03', Q: '10 30 41 45 36 16 05 01 10|24 46', R: '06 00 30 41 42 33 03|23 46', S: '41 30 10 01 02 13 33 44 45 36 16 05',
  T: '00 40|20 26', U: '00 05 16 36 45 40', V: '00 26 40', W: '00 16 23 36 40', X: '00 46|40 06', Y: '00 23 40|23 26', Z: '00 40 06 46',
  0: '10 30 41 45 36 16 05 01 10', 1: '11 20 26|16 36', 2: '01 10 30 41 42 06 46', 3: '00 40 22 33 44 45 36 16 05', 4: '36 30 04 44', 5: '40 00 03 33 44 45 36 06',
  6: '30 10 01 05 16 36 45 44 33 03', 7: '00 40 16', 8: '10 30 41 42 33 13 02 01 10|13 04 05 16 36 45 44 33', 9: '43 13 02 01 10 30 41 45 36 16',
};

export const rgb = (hex) => { const h = /^#?([0-9a-f]{6})$/i.exec(hex || '')?.[1] || '1f4b99'; return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
export const inkOn = (bg) => (contrast(bg, [255, 255, 255]) >= contrast(bg, [16, 20, 28]) ? [255, 255, 255] : [16, 20, 28]);
export const initials = (name) => {
  const words = String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || 'A').slice(0, 1));
};

function segments(text, cx, cy, unit) {
  const out = [], width = text.length * 4 + (text.length - 1) * 1.8;
  [...text].forEach((ch, i) => {
    const x0 = cx - (width * unit) / 2 + i * 5.8 * unit, y0 = cy - 3 * unit;
    for (const line of (G[ch] || G.O).split('|')) {
      const pts = line.split(' ').map((p) => [x0 + +p[0] * unit, y0 + +p[1] * unit]);
      for (let k = 1; k < pts.length; k++) out.push([...pts[k - 1], ...pts[k]]);
    }
  });
  return out;
}

async function deflate(data) {
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
}

export async function png(w, h, alpha, pixel) {
  const ch = alpha ? 4 : 3, raw = new Uint8Array(h * (w * ch + 1));
  for (let y = 0, o = 0; y < h; y++) {
    o++;
    for (let x = 0; x < w; x++) { const p = pixel(x, y); for (let k = 0; k < ch; k++) raw[o++] = p[k]; }
  }
  const chunk = (type, data) => {
    const a = new Uint8Array(12 + data.length), v = new DataView(a.buffer);
    v.setUint32(0, data.length); a.set([...type].map((c) => c.charCodeAt(0)), 4); a.set(data, 8);
    v.setUint32(8 + data.length, crc32(a.subarray(4, 8 + data.length)));
    return a;
  };
  const ihdr = new Uint8Array(13), v = new DataView(ihdr.buffer);
  v.setUint32(0, w); v.setUint32(4, h); ihdr[8] = 8; ihdr[9] = alpha ? 6 : 2;
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', await deflate(raw)), chunk('IEND', new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

// A monogram centred at (cx, cy). bg = null gives a transparent background.
export function mark({ w, h, text, ink, bg, cx = w / 2, cy = h / 2, unit, rgba = false }) {
  const segs = segments(text, cx, cy, unit), half = unit * 0.55;
  const pad = half + 2;
  const box = segs.reduce((b, [x1, y1, x2, y2]) => [Math.min(b[0], x1, x2), Math.min(b[1], y1, y2), Math.max(b[2], x1, x2), Math.max(b[3], y1, y2)], [w, h, 0, 0]);
  return png(w, h, rgba || !bg, (x, y) => {
    let cover = 0;
    if (x >= box[0] - pad && x <= box[2] + pad && y >= box[1] - pad && y <= box[3] + pad) {
      let d = Infinity;
      for (const [x1, y1, x2, y2] of segs) {
        const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
        d = Math.min(d, Math.hypot(x - x1 - t * dx, y - y1 - t * dy));
      }
      cover = Math.max(0, Math.min(1, half - d + 0.5));
    }
    if (!bg) return [ink[0], ink[1], ink[2], Math.round(cover * 255)];
    return [0, 1, 2].map((k) => Math.round(bg[k] + (ink[k] - bg[k]) * cover)).concat(255);
  });
}
