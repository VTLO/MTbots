#!/usr/bin/env node
// Voic3r command line: clone a voice from reference audio, then speak any text. Offline, no AI.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { load } from './tools/load.mjs';

const HELP = `Voic3r — MTbot#2

  node voic3r.mjs clone --ref me.wav --ref-text "what I say in me.wav" [--ref b.wav --ref-text "…"] --lang fr --voice me.voic3r --consent
  node voic3r.mjs clone --list takes/list.txt --lang fr --voice me.voic3r --consent     (one "file.wav|words" per line)
  node voic3r.mjs say   --voice me.voic3r --text "Any sentence" --out out.wav [--speed 1] [--pitch 0] [--expression 1] [--mode auto|record|synth]

--consent confirms that the voice is yours, or that its owner agreed.`;

try {
  const { values: o, positionals } = parseArgs({ allowPositionals: true, options: {
    ref: { type: 'string', multiple: true }, 'ref-text': { type: 'string', multiple: true }, lang: { type: 'string', default: 'fr' },
    voice: { type: 'string' }, text: { type: 'string' }, out: { type: 'string', default: 'out.wav' }, consent: { type: 'boolean' }, list: { type: 'string' }, mode: { type: 'string', default: 'auto' },
    speed: { type: 'string', default: '1' }, pitch: { type: 'string', default: '0' }, expression: { type: 'string', default: '1' } } });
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
  } else if (cmd === 'say' && o.voice && o.text) {
    const r = V.speak(V.load(fs.readFileSync(o.voice, 'utf8')), o.text, { speed: +o.speed || 1, pitch: +o.pitch || 0, expression: Number.isFinite(+o.expression) ? +o.expression : 1, mode: o.mode });
    fs.writeFileSync(o.out, V.dsp.wav(r.samples));
    const pc = v => `${Math.round(v * 100)} %`;
    console.log(`${o.out}: ${(r.samples.length / r.sr).toFixed(1)} s, method ${r.mode} — from your recordings ${pc(r.coverage.exact + r.coverage.borrowed)} (same context ${pc(r.coverage.exact)}), synthetic ${pc(r.coverage.synthetic)}`);
  } else console.log(HELP);
} catch (e) {
  console.error(`error: ${e.message}`);
  process.exitCode = 1;
}
