/* M3diaWorkshop engine: 84 runners, chained packs, report. Code only. © VTLO · GPL-3.0 */
import RECIPES from './recipes.json' with { type: 'json' };
export { RECIPES };
export const byId = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

export const applyParams = (t, v) => Object.entries(v).reduce((s, [k, x]) => s.split(`{${k}}`).join(String(x)), t);
export const defaults = (r) => Object.fromEntries(r.params.map((p) => [p.key, p.default]));
/* a double quote typed in a field would break the quoting of the command line */
export const buildCommand = (r, v) => r.steps.map((s) => `ffmpeg ${applyParams(s, Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x).replace(/"/g, '’')])))}`).join('\n');
export function parseArguments(line) {
  const out = []; let cur = '', q = null, has = false;
  for (const c of line) {
    if (q) { if (c === q) q = null; else cur += c; }
    else if (c === '"' || c === "'") { q = c; has = true; }
    else if (/\s/.test(c)) { if (cur || has) out.push(cur); cur = ''; has = false; }
    else cur += c;
  }
  if (cur || has) out.push(cur);
  return out;
}
export const ext = (n) => (/\.([A-Za-z0-9]+)$/.exec(n) || [, ''])[1].toLowerCase();
export const stem = (n) => n.replace(/\.[^.]*$/, '').replace(/[^\p{L}\p{N}._-]/gu, '_').slice(0, 60) || 'media';
export const outputName = (r, v, base) => (r.outputKind === 'FILE' ? `${base}_${r.id}.${applyParams(r.outputExt, v).replace(/[^A-Za-z0-9]/g, '') || 'mp4'}` : '');
const seconds = (t) => { const m = /(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(t); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0; };
export const logTime = (line) => { const m = /time=\s*(\d+:\d+:\d+(?:\.\d+)?)/.exec(line); return m ? seconds(m[1]) : null; };

/* what is this file? read from ffmpeg's own header dump */
export function parseProbe(log, name = '') {
  const head = log.split(/\nOutput #|\nStream mapping/)[0];
  const video = head.split('\n').find((l) => /Stream #.*Video:/.test(l) && !/attached pic/.test(l)) || '';
  const audio = head.split('\n').find((l) => /Stream #.*Audio:/.test(l)) || '';
  const duration = seconds((/Duration: ([\d:.]+)/.exec(head) || [, ''])[1]);
  const size = /, (\d{2,5})x(\d{2,5})/.exec(video);
  const still = video && !audio && (/^(png|jpe?g|webp|bmp|tiff?)$/.test(ext(name)));
  return {
    kind: still ? 'image' : video ? 'video' : audio ? 'audio' : 'unknown',
    duration, v: !!video, a: !!audio,
    vcodec: (/Video: (\w+)/.exec(video) || [, ''])[1], acodec: (/Audio: (\w+)/.exec(audio) || [, ''])[1],
    width: size ? +size[1] : 0, height: size ? +size[2] : 0,
    fps: +((/([\d.]+) fps/.exec(video) || [, 0])[1]),
    hz: +((/(\d+) Hz/.exec(audio) || [, 0])[1]),
  };
}
export async function probe(runner, file) {
  const job = await runner.job();
  try {
    const p = await job.add(file, `probe.${ext(file.name) || 'bin'}`);
    const { log } = await job.exec(['-hide_banner', '-i', p], () => {});
    return parseProbe(log, file.name);
  } finally { await job.close(); }
}

/* one runner: files in, the same ffmpeg steps every time, files out */
export async function runRecipe(runner, r, { files = {}, values = defaults(r), command, base, onLog = () => {} }) {
  const job = await runner.job();
  let log = '';
  const note = (l) => { log = (log + l + '\n').slice(-200000); onLog(l); };
  try {
    const paths = {};
    for (const input of r.inputs) {
      const list = files[input.key] || [];
      if (!list.length) throw new Error(`Missing file: ${input.label}`);
      const written = [];
      for (let i = 0; i < list.length; i++) written.push(await job.add(list[i], `in_${input.key}_${i + 1}.${ext(list[i].name) || 'bin'}`));
      if (input.multiple) paths.list = await job.text('list.txt', written.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n') + '\n');
      else paths[input.key] = written[0];
    }
    for (const g of r.generated || []) paths[g.key] = await job.text(g.fileName, applyParams(g.template, values));
    const out = outputName(r, values, base || stem(Object.values(files)[0]?.[0]?.name || r.id));
    paths.output = job.path(out ? `out.${ext(out)}` : 'out.none');
    paths.palette = job.path('palette.png');
    paths.passlog = job.path('passlog');
    if (r.outputKind === 'DIRECTORY') paths.outdir = await job.dir('frames');
    const lines = (command || buildCommand(r, values)).split('\n').map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      let args = parseArguments(line);
      if (args[0] === 'ffmpeg') args = args.slice(1);
      for (let i = 0; i < args.length - 1; i++) if (args[i] === '-vpre') { args[i] = '-fpre'; args[i + 1] = await job.preset(args[i + 1].replace(/[^A-Za-z0-9_-]/g, '')); }
      args = args.map((a) => job.filter(a).replace(/<(\w+)>/g, (_, k) => { if (!(k in paths)) throw new Error(`Missing file: <${k}>`); return paths[k]; }));
      if (job.tune) args = job.tune(args);
      note(`$ ffmpeg ${args.join(' ')}`);
      const { code } = await job.exec(args, note);
      if (code !== 0) return { ok: false, log, outputs: [], error: `ffmpeg exit code ${code}` };
    }
    const outputs = [];
    if (r.outputKind === 'FILE') {
      const data = await job.read(paths.output).catch(() => new Uint8Array());
      if (!data.length) return { ok: false, log, outputs, error: 'ffmpeg produced no output' };
      outputs.push({ name: out, data });
    } else if (r.outputKind === 'DIRECTORY') {
      for (const n of (await job.list(paths.outdir)).sort()) outputs.push({ name: `${base || r.id}_${n}`, data: await job.read(`${paths.outdir}/${n}`) });
      if (!outputs.length) return { ok: false, log, outputs, error: 'ffmpeg produced no frame' };
    }
    return { ok: true, log, outputs };
  } catch (e) {
    return { ok: false, log: `${log}ERROR: ${e.message || e}`, outputs: [], error: String(e.message || e) };
  } finally { await job.close(); }
}

/* packs: runners chained, each link using the file or the previous successful result */
const clock = (s) => [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':');
const clip = (p) => Math.max(1, Math.min(6, Math.floor(p.duration || 1)));
export const PACKS = [
  { id: 'social', kind: 'video', en: 'Social pack', fr: 'Pack réseaux', steps: [
    { run: 'vertical_blur', need: 'v' },
    { run: 'poster', need: 'v', params: (p) => ({ time: clock((p.duration || 3) / 3) }) },
    { run: 'cut_accurate', need: 'v', params: (p) => ({ start: '00:00:00', duration: String(clip(p)) }), keep: false, key: 'teaser' },
    { run: 'gif', from: 'teaser' }] },
  { id: 'youtube', kind: 'video', en: 'YouTube pack', fr: 'Pack YouTube', steps: [
    { run: 'export_youtube', need: 'va', params: () => ({ preset: 'veryfast' }) },
    { run: 'poster', need: 'v', params: (p) => ({ time: clock((p.duration || 3) / 2) }) },
    { run: 'audio_mp3', need: 'a', key: 'sound' },
    { run: 'waveform_png', from: 'sound' }] },
  { id: 'rushes', kind: 'video', en: 'Rushes pack · long takes', fr: 'Pack rushes · plans longs', steps: [
    { run: 'proxy', need: 'v' },
    { run: 'detect_scenes', need: 'v' },
    { run: 'frames', need: 'v', params: (p) => ({ fps: Math.min(1, 12 / (p.duration || 12)).toFixed(4) }) },
    { run: 'info' }] },
  { id: 'master', kind: 'video', en: 'Master pack · final cut', fr: 'Pack master · montage final', steps: [
    { run: 'export_prores', need: 'v' },
    { run: 'loudnorm', need: 'va', params: () => ({ format: 'mp4' }) },
    { run: 'poster', need: 'v', params: (p) => ({ time: clock((p.duration || 3) / 2) }) },
    { run: 'measure_loudness', need: 'a' }] },
  { id: 'delivery', kind: 'video', en: 'Delivery pack', fr: 'Pack livraison', steps: [
    { run: 'crf', need: 'va', params: () => ({ preset: 'veryfast' }) },
    { run: 'proxy', need: 'va' },
    { run: 'audio_m4a', need: 'a' }] },
  { id: 'inspect', kind: 'video', en: 'Inspection pack', fr: 'Pack contrôle', steps: [
    { run: 'info' }, { run: 'detect_bars', need: 'v' }, { run: 'detect_scenes', need: 'v' }, { run: 'measure_loudness', need: 'a' }, { run: 'detect_silence', need: 'a' }] },
  { id: 'podcast', kind: 'audio', en: 'Podcast pack', fr: 'Pack podcast', steps: [
    { run: 'voice_clean', need: 'a', params: () => ({ format: 'm4a' }), key: 'clean', keep: false },
    { run: 'loudnorm', from: 'clean', params: () => ({ lufs: '-16', format: 'm4a' }), key: 'loud' },
    { run: 'audio_mp3', from: 'loud' },
    { run: 'waveform_png', from: 'loud' }] },
  { id: 'audiocheck', kind: 'audio', en: 'Audio inspection', fr: 'Contrôle audio', steps: [
    { run: 'info' }, { run: 'measure_loudness', need: 'a' }, { run: 'detect_silence', need: 'a' }, { run: 'waveform_png', need: 'a' }] },
  { id: 'photo', kind: 'image', en: 'Photo → clip', fr: 'Photo → clip', steps: [
    { run: 'image_clip', params: () => ({ width: '1280', height: '720', duration: '3' }), key: 'clip' },
    { run: 'poster', from: 'clip', params: () => ({ time: '00:00:01' }) },
    { run: 'vertical_blur', from: 'clip', params: () => ({ width: '720', height: '1280' }) },
    { run: 'gif', from: 'clip' }] },
];
export const packsFor = (p) => PACKS.filter((k) => k.kind === p.kind);

export async function runPack(runner, pack, file, { info, onStep = () => {}, onLog, stopped = () => false } = {}) {
  info ||= await probe(runner, file);
  const base = stem(file.name), made = {}, steps = [];
  for (const [i, s] of pack.steps.entries()) {
    if (stopped()) break;
    const r = byId[s.run], row = { id: r.id, title: r.title, state: 'run', files: [] };
    steps.push(row);
    const missing = [...(s.need || '')].find((c) => !info[c]);
    const source = s.from ? made[s.from] : file;
    if (missing || !source) {
      row.state = 'skip';
      row.why = missing ? (missing === 'a' ? 'no sound track' : 'no picture') : 'the step before did not succeed';
      onStep(i, row); continue;
    }
    onStep(i, row);
    const values = { ...defaults(r), ...(s.params ? s.params(info) : {}) };
    const res = await runRecipe(runner, r, { files: Object.fromEntries(r.inputs.map((n) => [n.key, [source]])), values, base, onLog });
    row.state = res.ok ? 'ok' : 'fail';
    row.command = buildCommand(r, values);
    if (!res.ok) row.why = res.error;
    if (r.outputKind === 'REPORT') row.log = res.log.split('\n').filter((l) => !l.startsWith('frame=')).slice(-40).join('\n');
    if (res.ok && s.key) made[s.key] = res.outputs[0];
    if (res.ok && s.keep !== false) row.files = res.outputs;
    onStep(i, row);
  }
  return { base, info, pack, steps };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function report({ base, info, pack, steps }) {
  const facts = [info.kind, info.duration ? `${info.duration.toFixed(1)} s` : '', info.width ? `${info.width}×${info.height}` : '', info.vcodec, info.acodec].filter(Boolean).join(' · ');
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>M3diaWorkshop — ${esc(base)}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;margin:0;color:#1d2433}header{background:#06122e;color:#fff;padding:28px}main{padding:20px;max-width:900px;margin:auto}section{border:1px solid #e3e7ef;border-left:4px solid #d71920;border-radius:8px;padding:12px 16px;margin:12px 0}pre{background:#f4f6fa;padding:10px;overflow:auto;font-size:12px}</style>
<header><h1>${esc(pack.en)} · ${esc(base)}</h1>${esc(facts)}</header><main>${steps.map((s) => `<section><b>${{ ok: '✓', fail: '✗', skip: '—' }[s.state] || '…'} ${esc(s.title)}</b>${s.why ? ` <i>(${esc(s.why)})</i>` : ''}<div>${s.files.map((f) => `<a href="${esc(encodeURIComponent(f.name))}">${esc(f.name)}</a>`).join(' · ')}</div>${s.command ? `<pre>${esc(s.command)}</pre>` : ''}${s.log ? `<pre>${esc(s.log)}</pre>` : ''}</section>`).join('')}<p>Made with M3diaWorkshop, MTbot#5 — code only, on your machine.</p></main>`;
}
export function packFiles(res) {
  const enc = new TextEncoder();
  return [...res.steps.flatMap((s) => s.files), { name: 'report.html', data: enc.encode(report(res)) },
    { name: 'commands.txt', data: enc.encode(res.steps.filter((s) => s.command).map((s) => `# ${s.title} [${s.state}]\n${s.command}`).join('\n\n') + '\n') }];
}

/* stored zip, binary safe, no dependency */
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export function zip(files) {
  const enc = new TextEncoder(), local = [], central = [], seen = new Set();
  let off = 0;
  for (const f of files) {
    let n = f.name; for (let i = 2; seen.has(n); i++) n = f.name.replace(/(\.[^.]*)?$/, `-${i}$1`); seen.add(n);
    const name = enc.encode(n), data = f.data;
    let c = 0xffffffff; for (let i = 0; i < data.length; i++) c = CRC[(c ^ data[i]) & 255] ^ (c >>> 8); c = (c ^ 0xffffffff) >>> 0;
    const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(12, 0x21, true); lh.setUint32(14, c, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 0x21, true); ch.setUint32(16, c, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
    local.push(new Uint8Array(lh.buffer), name, data); central.push(new Uint8Array(ch.buffer), name);
    off += 30 + name.length + data.length;
  }
  const len = (l) => l.reduce((n, b) => n + b.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, len(central), true); end.setUint32(16, off, true);
  const all = [...local, ...central, new Uint8Array(end.buffer)], out = new Uint8Array(len(all));
  let p = 0; for (const b of all) { out.set(b, p); p += b.length; }
  return out;
}
