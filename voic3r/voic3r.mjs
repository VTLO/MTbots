#!/usr/bin/env node
// Voic3r command line: natural voices read a text; dictation writes one; cloning your own voice is optional.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { load } from './tools/load.mjs';

const HELP = `Voic3r — MTbot#2

  node voic3r.mjs setup [--dictation]                     download the natural voices (401 MB), once
  node voic3r.mjs say   --text "Any sentence" --lang fr --voice F1 --out out.wav [--speed 1.05] [--steps 8]
  node voic3r.mjs say   --file script.txt --lang en --voice M2 --out out.wav
  node voic3r.mjs dictate --in me.wav --lang fr            speech to text (after setup --dictation)

Optional, a voice of your own (code cloning, French and English):
  node voic3r.mjs clone --list takes/list.txt --lang fr --voice me.voic3r --consent     (one "file.wav|words" per line)
  node voic3r.mjs clone --ref me.wav --ref-text "what I say in me.wav" --lang fr --voice me.voic3r --consent
  node voic3r.mjs say   --my me.voic3r --text "Any sentence" --out out.wav [--pitch 0] [--expression 1] [--mode auto|record|synth]

--consent confirms that the voice is yours, or that its owner agreed.`;

try {
  const { values: o, positionals } = parseArgs({ allowPositionals: true, options: {
    file: { type: 'string' }, my: { type: 'string' }, in: { type: 'string' }, dictation: { type: 'boolean' }, steps: { type: 'string', default: '8' },
    ref: { type: 'string', multiple: true }, 'ref-text': { type: 'string', multiple: true }, lang: { type: 'string', default: 'fr' },
    voice: { type: 'string' }, text: { type: 'string' }, out: { type: 'string', default: 'out.wav' }, consent: { type: 'boolean' }, list: { type: 'string' }, mode: { type: 'string', default: 'auto' },
    speed: { type: 'string' }, pitch: { type: 'string', default: '0' }, expression: { type: 'string', default: '1' } } });
  const V = load(), cmd = positionals[0];
  if (cmd === 'clone' && (o.ref || o.list) && o.voice) {
    if (o.list) for (const line of fs.readFileSync(o.list, 'utf8').split(/\r?\n/)) {
      const i = line.indexOf('|'); if (i < 1) continue;
      (o.ref ||= []).push(path.resolve(path.dirname(o.list), line.slice(0, i).trim())); (o['ref-text'] ||= []).push(line.slice(i + 1).trim());
    }
    if (!o.ref) throw new Error('the list holds no "file.wav|words" line');
    if (!o.consent) throw new Error('add --consent: confirm this is your voice, or that its owner agreed');
    if ((o['ref-text'] || []).length !== o.ref.length) throw new Error('give one --ref-text for each --ref');
    if (!['fr', 'en'].includes(o.lang)) throw new Error('--lang is fr or en');
    const clips = o.ref.map((f, i) => { const w = V.dsp.readWav(fs.readFileSync(f)); return { samples: w.samples, sr: w.sr, text: o['ref-text'][i], lang: o.lang }; });
    const profile = V.clone(clips, { progress: (s, m) => console.log(`[${s.padEnd(6)}] ${m}`) });
    fs.writeFileSync(o.voice, V.save(profile));
    console.log(`voice saved: ${o.voice}\nsounds still missing: ${V.missing(profile).join(' ') || 'none'}`);
  } else if (cmd === 'setup') {
    const N = await import('./tools/neural.mjs');
    for (const pack of o.dictation ? ['voices', 'dictation'] : ['voices']) { await N.install(pack, line => console.log(line)); console.log(`${pack}: ready`); }
    console.log('Using the voices means accepting their OpenRAIL-M use rules: https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE');
  } else if (cmd === 'say' && o.my && (o.text || o.file)) {
    const r = V.speak(V.load(fs.readFileSync(o.my, 'utf8')), o.text ?? fs.readFileSync(o.file, 'utf8'), { speed: +o.speed || 1, pitch: +o.pitch || 0, expression: Number.isFinite(+o.expression) ? +o.expression : 1, mode: o.mode });
    fs.writeFileSync(o.out, V.dsp.wav(r.samples));
    const pc = v => `${Math.round(v * 100)} %`;
    console.log(`${o.out}: ${(r.samples.length / r.sr).toFixed(1)} s, method ${r.mode} — from your recordings ${pc(r.coverage.exact + r.coverage.borrowed)} (same context ${pc(r.coverage.exact)}), synthetic ${pc(r.coverage.synthetic)}`);
  } else if (cmd === 'say' && (o.text || o.file)) {
    const N = await import('./tools/neural.mjs');
    const r = await N.speak(o.text ?? fs.readFileSync(o.file, 'utf8'), { lang: o.lang, voice: o.voice || 'F1', speed: +o.speed || 1.05, steps: +o.steps || 8 });
    fs.writeFileSync(o.out, N.TTS.wav(r.samples, r.sr));
    console.log(`${o.out}: ${(r.samples.length / r.sr).toFixed(1)} s, natural voice ${o.voice || 'F1'} (${o.lang}). Machine-generated audio: say so when you publish it.`);
  } else if (cmd === 'dictate' && o.in) {
    const N = await import('./tools/neural.mjs'), w = V.dsp.readWav(fs.readFileSync(o.in));
    console.log(await N.transcribe(w.samples, w.sr, o.lang));
  } else console.log(HELP);
} catch (e) {
  console.error(`error: ${e.message}`);
  process.exitCode = 1;
}
