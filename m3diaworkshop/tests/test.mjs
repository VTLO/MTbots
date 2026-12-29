// Runs every one of the 84 runners for real with the installed ffmpeg, on media generated here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RECIPES, byId, defaults, packsFor, probe, runRecipe, runPack, packFiles, zip, parseArguments } from '../src/engine.js';
import { nodeRunner } from '../src/node-runner.js';
import { media, setup } from './media.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'm3w-test-'));
const run = (...a) => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', ...a], { cwd: dir });
media(run);
const file = (n) => ({ name: n, path: path.join(dir, n) });
const runner = nodeRunner();

test('84 runners are present', () => { assert.equal(RECIPES.length, 84); assert.equal(new Set(RECIPES.map((r) => r.id)).size, 84); });
test('arguments split like a shell', () => assert.deepEqual(parseArguments(`-vf "a b='c'" -y`), ['-vf', "a b='c'", '-y']));

for (const r of RECIPES.filter((r) => r.outputKind !== 'NONE')) {
  test(`runner ${r.id}`, async () => {
    const { files, values } = setup(r, defaults(r), file);
    const res = await runRecipe(runner, r, { files, values });
    assert.ok(res.ok, `${res.error}\n${res.log.split('\n').slice(-6).join('\n')}`);
    if (r.outputKind !== 'REPORT') assert.ok(res.outputs[0].data.length > 100);
  });
}
test('runner rtmp builds its stream command (no server here, so it is sent to a file)', async () => {
  const r = byId.rtmp, res = await runRecipe(runner, r, { files: { input: [file('v.mp4')] }, values: { ...defaults(r), url: path.join(dir, 'stream.flv') } });
  assert.ok(res.ok, res.log);
  assert.ok(fs.statSync(path.join(dir, 'stream.flv')).size > 1000);
});
for (const name of ['v.mp4', 'a.m4a', 'pic.png']) {
  test(`every pack that fits ${name}`, async () => {
    const info = await probe(runner, file(name)), packs = packsFor(info);
    assert.ok(packs.length);
    for (const p of packs) {
      const res = await runPack(runner, p, file(name), { info });
      assert.deepEqual(res.steps.filter((s) => s.state !== 'ok').map((s) => `${s.id}: ${s.why}`), [], p.id);
      assert.ok(zip(packFiles(res)).length > 500);
    }
  });
}
test('a video without sound skips the sound steps and says why', async () => {
  run('-i', 'v.mp4', '-an', '-c', 'copy', 'mute.mp4');
  const res = await runPack(runner, packsFor({ kind: 'video' }).find((p) => p.id === 'inspect'), file('mute.mp4'));
  assert.equal(res.steps.filter((s) => s.why === 'no sound track').length, 2);
});
