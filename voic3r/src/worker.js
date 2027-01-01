/* Voic3r — runs the engine off the page so the interface stays alive. © VTLO · MIT. */
let voice = null;
const V = self.Voic3r;
async function dictionary(b64) {
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  V.setDictionary(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
let ready = Promise.resolve();
self.onmessage = async ({ data:m }) => {
  if (m.cmd === 'dict') { ready = dictionary(m.data).catch(() => {}); return; }
  try {
    await ready;
    const summary = () => ({ lang:voice.lang, f0:voice.f0, spread:voice.spread, rate:voice.rate, seconds:V.seconds(voice), missing:V.missing(voice), min:V.MIN_RECORD });
    let out = {};
    if (m.cmd === 'clone') { voice = V.clone(m.clips, { progress:(stage, message) => self.postMessage({ id:m.id, stage, message }) }); out = summary(); }
    else if (m.cmd === 'load') { voice = V.load(m.json); out = summary(); }
    else if (m.cmd === 'save') out = { json:V.save(voice) };
    else if (m.cmd === 'speak' && m.preview) {           // built-in synthetic voice, no recordings
      const r = V.speak(null, m.text, { lang:m.lang });
      out = { wav:V.dsp.wav(r.samples), seconds:r.samples.length / r.sr };
    } else if (m.cmd === 'speak') {
      if (!voice) throw new Error('no voice yet');
      const r = V.speak(voice, m.text, m.opts);
      out = { wav:V.dsp.wav(r.samples), coverage:r.coverage, mode:r.mode, seconds:r.samples.length / r.sr, samples:r.samples };
    }
    self.postMessage({ id:m.id, done:true, out });
  } catch (e) { self.postMessage({ id:m.id, error:e.message }); }
};
