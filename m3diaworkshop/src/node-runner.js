/* native ffmpeg for the command line and the tests. Each job runs in its own folder with relative paths. */
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const presets = new URL('./presets/', import.meta.url);
export function nodeRunner(bin = process.env.FFMPEG || 'ffmpeg') {
  return {
    async job() {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'm3w-'));
      const at = (p) => path.join(root, p);
      return {
        path: (n) => n,
        add: async (f, n) => { if (f.path) await fs.copyFile(f.path, at(n)); else await fs.writeFile(at(n), f.data); return n; },
        text: async (n, s) => { await fs.writeFile(at(n), s); return n; },
        dir: async (n) => { await fs.mkdir(at(n)); return n; },
        preset: async (name) => { await fs.copyFile(new URL(`${name}.ffpreset`, presets), at(`${name}.ffpreset`)); return `${name}.ffpreset`; },
        filter: (a) => a,
        exec: (args, onLog) => new Promise((done, fail) => {
          const p = spawn(bin, ['-nostdin', ...args], { cwd: root });
          let log = '', rest = '';
          const take = (b) => { log += b; rest += b; const lines = rest.split(/\r\n|\n|\r/); rest = lines.pop(); lines.forEach(onLog); };
          p.stderr.on('data', take); p.stdout.on('data', take);
          p.on('error', (e) => fail(new Error(e.code === 'ENOENT' ? 'ffmpeg is not installed (or set FFMPEG to its path)' : e.message)));
          p.on('close', (code) => { if (rest) onLog(rest); done({ code, log }); });
        }),
        read: async (p) => new Uint8Array(await fs.readFile(at(p))),
        list: (p) => fs.readdir(at(p)),
        close: () => fs.rm(root, { recursive: true, force: true }),
      };
    },
  };
}
