/* ffmpeg.wasm core in a worker made from a Blob, so the page works from a double-click. createFFmpegCore is prepended at run time. */
let core;
const post = (m, t) => self.postMessage(m, t || []);
self.onmessage = async ({ data: { id, op, args } }) => {
  try {
    let out;
    if (op === 'init') {
      core = await self.createFFmpegCore({ wasmBinary: args.wasm, mainScriptUrlOrBlob: 'core.js#' + btoa('{"wasmURL":"core.wasm","workerURL":"core.worker.js"}') });
      core.setLogger(({ message }) => post({ log: message }));
    } else if (op === 'exec') { core.setTimeout(-1); core.exec(...args.args); out = core.ret; core.reset(); }
    else if (op === 'write') core.FS.writeFile(args.path, args.data);
    else if (op === 'read') out = core.FS.readFile(args.path);
    else if (op === 'mkdir') core.FS.mkdir(args.path);
    else if (op === 'list') out = core.FS.readdir(args.path).filter((n) => n !== '.' && n !== '..');
    else if (op === 'rm') {
      const rm = (p) => { if (core.FS.isDir(core.FS.stat(p).mode)) { for (const n of core.FS.readdir(p)) if (n !== '.' && n !== '..') rm(`${p}/${n}`); core.FS.rmdir(p); } else core.FS.unlink(p); };
      rm(args.path);
    }
    post({ id, out });
  } catch (e) { post({ id, error: String(e && e.message || e) }); }
};
