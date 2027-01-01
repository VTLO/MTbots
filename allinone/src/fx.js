// Canvas effects: warp star field with nebula, block bursts, and the launch sequence.
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const HUES = ['#2fd6ff', '#ff3dd0', '#3dff8f', '#ffb81c', '#ff3b4e', '#ffffff'];

export function sky(canvas) {
  const g = canvas.getContext('2d');
  let w, h, stars, paused = false, boost = 0, bits = [], px = 0, py = 0, raf = 0, last = 0;
  const star = () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), c: HUES[(Math.random() * HUES.length) | 0] });
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight; canvas.width = w * d; canvas.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
    stars = Array.from({ length: Math.min(340, (w * h) / 3200) | 0 }, star);
    if (still()) draw(0);
  };
  function draw(t) {
    g.clearRect(0, 0, w, h);
    for (const [fx, fy, c, r] of [[0.16, 0.22, '47,214,255', 0.6], [0.86, 0.38, '255,61,208', 0.55], [0.5, 0.96, '255,59,78', 0.5]]) {
      const x = w * fx + Math.sin(t / 5000 + fx * 9) * 60, y = h * fy + Math.cos(t / 6000 + fy * 7) * 50, R = Math.max(w, h) * r;
      const n = g.createRadialGradient(x, y, 0, x, y, R); n.addColorStop(0, `rgba(${c},.13)`); n.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = n; g.fillRect(0, 0, w, h);
    }
    const speed = 0.0011 + boost; boost *= 0.94;
    for (const s of stars) {
      const oz = s.z; s.z -= speed;
      if (s.z <= 0.03) Object.assign(s, star(), { z: 1 });
      const X = w / 2 + (s.x / s.z) * w * 0.3 + px * (1 - s.z), Y = h / 2 + (s.y / s.z) * h * 0.3 + py * (1 - s.z);
      g.strokeStyle = s.c; g.globalAlpha = Math.min(1, (1 - s.z) * 1.1); g.lineWidth = (1 - s.z) * 2.2;
      g.beginPath(); g.moveTo(w / 2 + (s.x / Math.min(1, oz)) * w * 0.3 + px * (1 - s.z), h / 2 + (s.y / Math.min(1, oz)) * h * 0.3 + py * (1 - s.z)); g.lineTo(X + 0.6, Y + 0.6); g.stroke();
    }
    bits = bits.filter((b) => b.life > 0);
    for (const b of bits) {
      b.x += b.vx; b.y += b.vy; b.vy += 0.09; b.life -= 0.012; b.r += b.vr;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.globalAlpha = Math.max(0, b.life); g.fillStyle = b.c; g.shadowColor = b.c; g.shadowBlur = 10; g.fillRect(-b.s / 2, -b.s / 2, b.s, b.s); g.restore();
    }
    g.globalAlpha = 1;
  }
  const loop = (t) => { raf = requestAnimationFrame(loop); if (paused || document.hidden || t - last < 30) return; last = t; draw(t); };
  addEventListener('resize', size);
  addEventListener('pointermove', (e) => { px = (e.clientX - w / 2) * -0.06; py = (e.clientY - h / 2) * -0.06; }, { passive: true });
  size();
  if (!still()) raf = requestAnimationFrame(loop);
  return {
    pause(v) { paused = v; if (v) g.clearRect(0, 0, w, h); },
    warp() { boost = 0.05; },
    burst(x, y, color, n = 70) {
      if (still()) return;
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 7; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, s: 3 + Math.random() * 7, r: 0, vr: Math.random() * 0.3 - 0.15, life: 1, c: color || HUES[i % HUES.length] }); }
    },
  };
}

/* A red galaxy spins up, explodes into thousands of blinking blocks, then the MTbots banner bumps into place. */
export function intro(root, done) {
  if (still()) { root.hidden = true; return done(); }
  const canvas = root.querySelector('canvas'), g = canvas.getContext('2d'), slam = root.querySelector('.slam');
  root.hidden = false; root.classList.remove('off'); slam.classList.remove('on');
  const w = (canvas.width = innerWidth), h = (canvas.height = innerHeight), cx = w / 2, cy = h / 2, R = Math.max(w, h);
  const blocks = Array.from({ length: Math.min(3200, (w * h) / 200) | 0 }, (_, i) => {
    const arm = i % 4, d = Math.pow(Math.random(), 0.6), a = arm * 1.5708 + d * 5 + Math.random() * 0.5;
    return { a, d: d * R * 0.34, v: 0.35 + Math.random() * 1.5, s: 1.5 + Math.random() * 4.5, p: Math.random() * 9, c: Math.random() < 0.8 ? `hsl(${(345 + Math.random() * 30) % 360} 100% ${50 + Math.random() * 25}%)` : HUES[i % HUES.length] };
  });
  let t0 = 0, raf = 0, ended = false, slammed = false;
  const end = () => { if (ended) return; ended = true; cancelAnimationFrame(raf); root.classList.add('off'); setTimeout(() => { root.hidden = true; }, 500); done(); };
  function frame(t) {
    t0 ||= t;
    const s = (t - t0) / 1000;
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(2,2,8,.34)'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    const core = s < 1.6 ? (s / 1.6) * R * 0.34 : R * (0.34 + (s - 1.6) * 0.5), n = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, core));
    n.addColorStop(0, `rgba(255,230,230,${s < 1.6 ? 0.5 : Math.max(0, 0.9 - (s - 1.6))})`); n.addColorStop(0.25, `rgba(255,40,70,${Math.max(0.05, 0.34 - (s - 1.6) * 0.15)})`); n.addColorStop(1, 'rgba(120,0,60,0)');
    g.fillStyle = n; g.fillRect(0, 0, w, h);
    const boom = Math.max(0, s - 1.6);
    for (const b of blocks) {
      const spin = b.a + s * (1.4 - boom * 0.3), d = boom ? b.d + (1 - Math.exp(-boom * 2.4)) * R * 0.55 * b.v : b.d * Math.min(1, s / 1.2);
      if (boom && Math.sin(t / 70 + b.p * 7) < -0.4) continue;
      g.globalAlpha = Math.max(0, 1 - Math.max(0, s - 3) * 0.6);
      g.fillStyle = b.c; g.fillRect(cx + Math.cos(spin) * d, cy + Math.sin(spin) * d * (boom ? 0.9 : 0.55), b.s, b.s);
    }
    g.globalAlpha = 1;
    if (s > 1.75 && !slammed) { slammed = true; slam.classList.add('on'); navigator.vibrate?.(40); }
    if (s > 4.6) return end();
    raf = requestAnimationFrame(frame);
  }
  root.onclick = end;
  raf = requestAnimationFrame(frame);
}
