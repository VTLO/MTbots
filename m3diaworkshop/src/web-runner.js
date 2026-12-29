/* browser ffmpeg. Files stay in this page's memory. */
import workerSource from './worker.js' with { type: 'text' };
import { parseArguments } from './engine.js';

const asset = (id) => document.getElementById(id).textContent.trim();
const bytes = (b64) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const gunzip = async (u) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());

export function webRunner() {
  let worker = null, ready = null, parts = null, seq = 0, jobs = 0, logger = () => {};
  const waiting = new Map();
  const call = (op, args, transfer) => new Promise((ok, fail) => { const id = ++seq; waiting.set(id, { ok, fail }); worker.postMessage({ id, op, args }, transfer || []); });
  async function start() {
    parts ||= [new TextDecoder().decode(await gunzip(bytes(asset('core-js')))), await gunzip(bytes(asset('core-wasm')))];
    const core = parts[0], wasm = parts[1].slice().buffer;
    const url = URL.createObjectURL(new Blob([core, '\n', workerSource], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = ({ data }) => {
      if ('log' in data) return logger(data.log);
      const w = waiting.get(data.id); waiting.delete(data.id);
      if (w) data.error ? w.fail(new Error(data.error)) : w.ok(data.out);
    };
    worker.onerror = (e) => { for (const w of waiting.values()) w.fail(new Error(e.message || 'the engine stopped (file too large for the browser?)')); waiting.clear(); ready = null; };
    await call('init', { wasm }, [wasm]);
    await call('mkdir', { path: '/fonts' });
    await call('write', { path: '/fonts/DejaVuSans.ttf', data: bytes(asset('font')) });
  }
  return {
    load: () => (ready ||= start().catch((e) => { ready = null; throw e; })),
    cancel() {
      if (!worker) return;
      worker.terminate(); worker = null; ready = null;
      for (const w of waiting.values()) w.fail(new Error('cancelled'));
      waiting.clear();
    },
    async job() {
      await this.load();
      const root = `/job${++jobs}`;
      await call('mkdir', { path: root });
      const put = async (name, data) => { await call('write', { path: `${root}/${name}`, data }); return `${root}/${name}`; };
      return {
        path: (n) => `${root}/${n}`,
        add: async (f, n) => put(n, f.data ? f.data.slice() : new Uint8Array(await f.blob.arrayBuffer())),
        text: (n, s) => put(n, new TextEncoder().encode(s)),
        dir: async (n) => { await call('mkdir', { path: `${root}/${n}` }); return `${root}/${n}`; },
        preset: (name) => put(`${name}.ffpreset`, new TextEncoder().encode(JSON.parse(asset('presets'))[name] || '')),
        /* libass has no system fonts here: point it at the bundled one */
        filter: (a) => a.replace(/subtitles=<(\w+)>(:force_style='([^']*)')?/g, (_, k, s, rules) => `subtitles=<${k}>:fontsdir=/fonts:force_style='FontName=DejaVu Sans${rules ? `,${rules}` : ''}'`),
        /* the WebAssembly engine crashes with libopus at its default effort, and with VP9 whatever the setting */
        tune: (args) => {
          if (args.includes('libvpx-vp9')) throw new Error('VP9 crashes the browser engine: use the command line version, or VP8 (libvpx)');
          /* a series of JPEG files crashes it too: here the frames are written as PNG */
          return args.flatMap((a) => (a === 'libopus' ? [a, '-compression_level', '0'] : [a.replace(/(%\d*d)\.jpe?g$/, '$1.png').replace('scale=8000:-2', 'scale=2000:-2')]));
        },
        exec: async (args, onLog) => {
          let log = '';
          logger = (l) => { if (l === 'Aborted()') return; log += `${l}\n`; onLog(l); };
          const code = await call('exec', { args });
          return { code, log };
        },
        read: (p) => call('read', { path: p }),
        list: (p) => call('list', { path: p }),
        /* a long-lived wasm engine ends up crashing: every job gets a fresh one */
        close: async () => { worker?.terminate(); worker = null; ready = null; },
      };
    },
  };
}
