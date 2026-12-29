// Short generated media, and the files and values each runner is tested with.
import fs from 'node:fs';
export function media(run) {
  const v = (n, color) => run('-f', 'lavfi', '-i', `testsrc2=s=320x240:r=25:d=3${color ? `,hue=h=${color}` : ''}`, '-f', 'lavfi', '-i', 'sine=f=440:d=3', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ac', '2', '-shortest', n);
  v('v.mp4'); v('w.mp4', 120);
  run('-f', 'lavfi', '-i', 'sine=f=330:d=3', '-c:a', 'aac', '-ac', '2', 'a.m4a');
  run('-f', 'lavfi', '-i', 'testsrc2=s=160x120:d=1', '-frames:v', '1', 'pic.png');
}
export const SRT = '1\n00:00:00,500 --> 00:00:02,000\nM3diaWorkshop\n';
export const CUBE = 'LUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1\n';
export function setup(r, values, file, make = (name, text) => { const f = file(name); fs.writeFileSync(f.path, text); return f; }) {
  const files = {};
  for (const i of r.inputs) {
    files[i.key] = i.key === 'subs' ? [make('s.srt', SRT)] : i.key === 'lut' ? [make('l.cube', CUBE)] : i.multiple ? [file('v.mp4'), file('v.mp4')]
      : i.mime.startsWith('image') ? [file('pic.png')] : i.mime.startsWith('audio') ? [file('a.m4a')]
      : [file(['second', 'fg', 'third', 'broll', 'pip'].includes(i.key) ? 'w.mp4' : 'v.mp4')];
  }
  const small = { start: r.id.startsWith('cut') ? '00:00:00' : values.start, duration: r.id.startsWith('cut') ? '00:00:01' : '2', time: '00:00:01', from: '1', to: '2', offset: '1.5', at: '0.5', end: '2', outstart: '2', width: '320', height: '240', w: '160', h: '120', x: '20', y: '20', size: '320x240', hold: '1', dur: '1', min: '0.5', wh: '60' };
  const v = { ...values };
  for (const k of Object.keys(v)) if (k in small && !['title_text', 'lower_third', 'meme'].includes(r.id)) v[k] = small[k];
  if (r.id === 'delogo' || r.id.includes('region') || r.id === 'pixelate') Object.assign(v, { x: '20', y: '20', w: '100', h: '80' });
  if (r.id === 'webm_vpre') v.preset = 'libvpx-360p';
  return { files, values: v };
}
