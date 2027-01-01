import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { BOTS, SOON } from '../src/bots.js';
import { markdown } from '../tools/markdown.mjs';

const at = (p) => new URL(`../${p}`, import.meta.url);
const html = fs.readFileSync(at('dist/MTBots_Teamwork.html'), 'utf8');
const block = (id) => { const a = html.indexOf(`id="${id}">`); assert.ok(a > 0, `missing ${id}`); return html.slice(a + id.length + 5, html.indexOf('</script>', a)); };

test('the line-up is in PreTrained order, three seats still empty', () => {
  assert.deepEqual(BOTS.map((b) => b.n), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(SOON, [8, 9, 10]);
});

test('each bot inside the hub is exactly the bot as currently built (rebuild the hub after a bot changes)', () => {
  for (const b of BOTS) {
    const inside = zlib.gunzipSync(Buffer.from(block(`bot-${b.id}`), 'base64'));
    assert.ok(inside.equals(fs.readFileSync(at(`../${b.dir}/dist/${b.name}.html`))), `${b.name} is out of date`);
  }
});

test('each bot has its art and an EN and FR guide', () => {
  for (const b of BOTS) {
    assert.ok(block(`art-${b.id}`).includes('<svg'));
    for (const lang of ['en', 'fr']) assert.ok(block(`guide-${b.id}-${lang}`).includes('<h'), `${b.name} ${lang}`);
  }
});

test('the page needs nothing from outside', () => {
  const shell = html.slice(0, html.indexOf('<script type="image/svg+xml"'));
  assert.ok(!/<(script|link|img)[^>]+(src|href)="https?:/.test(shell));
});

test('guides: Markdown is converted and never injects markup', () => {
  const out = markdown('## T\n\n- a **b** `<x>`\n\n| h |\n|---|\n| c |\n\n<script>bad()</script>\n[l](file.md)', 'wibi');
  assert.match(out, /<h2>T<\/h2>/);
  assert.match(out, /<li>a <b>b<\/b> <code>&lt;x&gt;<\/code><\/li>/);
  assert.match(out, /<td>c<\/td>/);
  assert.match(out, /MTbots\/tree\/main\/wibi\/file\.md/);
  assert.ok(!out.includes('<script'));
});
