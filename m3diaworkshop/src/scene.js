/* the film set: timeline, clapperboard, reels, spotlights, director's chair, multiband curves */
export function filmSet(canvas, get) {
  const g = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = 0, last = performance.now(), clap = 0, was = false;
  const rect = (x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const line = (pts, c, w = 2) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const text = (s, x, y, c, size = 12, align = 'left', w = 500) => { g.fillStyle = c; g.font = `${w} ${size}px Inter,system-ui,sans-serif`; g.textAlign = align; g.fillText(s, x, y); };
  function reel(x, y, r, a) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = '#4a4a4a'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.fillStyle = '#1c1c1c'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i * 1.2566) * r * .56, Math.sin(i * 1.2566) * r * .56, r * .24, 0, 7); g.fill(); }
    g.fillStyle = '#ff9f2e'; g.beginPath(); g.arc(0, 0, r * .14, 0, 7); g.fill(); g.restore();
  }
  function frame(now) {
    const s = get(), dt = Math.min(.05, (now - last) / 1000); last = now; if (!still) t += dt * (s.running ? 2.4 : 1);
    if (s.running !== was) { clap = 1; was = s.running; } clap = Math.max(0, clap - dt * 2);
    const d = devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight;
    if (canvas.width !== W * d || canvas.height !== H * d) { canvas.width = W * d; canvas.height = H * d; }
    g.setTransform(d, 0, 0, d, 0, 0); rect(0, 0, W, H, '#202020');
    const top = H * .36;
    for (let x = -((t * 40) % 56); x < W; x += 56) line([[x, 0], [x, top]], '#2c2c2c', 1);
    /* clips and waveform */
    for (let k = 0; k < 4; k++) {
      const w = W * .34, x = ((k * w * 1.08 - t * 40) % (w * 4.32) + w * 4.32) % (w * 4.32) - w;
      rect(x, 8, w, top - 40, '#8f8fff', 2);
      const mid = 8 + (top - 40) / 2; g.strokeStyle = '#17171d'; g.lineWidth = 2; g.beginPath();
      for (let i = 4; i < w - 4; i += 3) { const a = Math.abs(Math.sin(i * .11 + k) * Math.sin(i * .037 + k * 2)) * (top - 48) / 2 + 1; g.moveTo(x + i, mid - a); g.lineTo(x + i, mid + a); }
      g.stroke();
      rect(x + w * .2, top - 28, w * .55, 18, '#8f8fff', 2); text(['take 1', 'b-roll', 'voice-over', 'main title'][k], x + w * .2 + 6, top - 15, '#111', 11);
    }
    const head = s.running ? (s.progress >= 0 ? s.progress * W : (t * 120) % W) : W * .58;
    line([[head, 0], [head, top]], '#fff', 1.5);
    /* film strip */
    rect(0, top, W, 30, '#0e0e0e');
    for (let x = -((t * 40) % 22); x < W; x += 22) { rect(x, top + 3, 10, 5, '#ddd', 1); rect(x, top + 22, 10, 5, '#ddd', 1); }
    for (let x = -((t * 40) % 66); x < W; x += 66) rect(x, top + 10, 58, 10, '#333', 1);
    /* spotlights */
    const floor = H - 8, ly = top + 38;
    for (const [x, dir, c] of [[20, 1, '255,159,46'], [W - 20, -1, '0,212,212']]) {
      const aim = x + dir * (W * .22 + Math.sin(t * .8 + dir) * 50), gr = g.createLinearGradient(x, ly, aim, floor);
      gr.addColorStop(0, `rgba(${c},.45)`); gr.addColorStop(1, `rgba(${c},.03)`); g.fillStyle = gr; g.beginPath(); g.moveTo(x, ly); g.lineTo(aim - 55, floor); g.lineTo(aim + 55, floor); g.fill();
      rect(x - 11, ly - 7, 22, 14, '#555', 4); line([[x, ly + 7], [x, floor]], '#555', 3);
    }
    /* multiband curves on the right */
    const area = H - top - 40, bx = W * .63, bw = W * .33;
    if (W > 620) {
      rect(bx, ly, bw, area - 2, 'rgba(12,12,12,.85)', 4);
      [['#ff9f2e', .2], ['#00d4d4', .5], ['#ff2d6f', .8]].forEach(([c, at], k) => {
        const amp = .45 + (s.running ? .35 * Math.abs(Math.sin(t * 5 + k * 2)) : .12 * Math.sin(t * 1.5 + k * 2));
        line(Array.from({ length: 41 }, (_, i) => { const u = i / 40; return [bx + u * bw, ly + area - 8 - Math.exp(-(((u - at) / .2) ** 2)) * (area - 18) * amp]; }), c);
      });
    }
    /* director's chair and megaphone */
    const cx = W * .12 + 20, cy = floor;
    line([[cx - 22, cy], [cx + 16, cy - 46]], '#c9a26b', 4); line([[cx + 22, cy], [cx - 16, cy - 46]], '#c9a26b', 4);
    line([[cx - 22, cy - 46], [cx - 22, cy - 84]], '#c9a26b', 4); line([[cx + 22, cy - 46], [cx + 22, cy - 84]], '#c9a26b', 4);
    rect(cx - 27, cy - 52, 54, 9, '#b3261e', 2); rect(cx - 25, cy - 82, 50, 18, '#b3261e', 2); text('DIRECTOR', cx, cy - 69, '#fff', 9, 'center', 700);
    if (W > 620) { const mx = cx + 60; g.fillStyle = '#ff9f2e'; g.beginPath(); g.moveTo(mx, cy - 26); g.lineTo(mx + 36, cy - 44); g.lineTo(mx + 36, cy - 4); g.lineTo(mx, cy - 18); g.fill(); rect(mx - 10, cy - 28, 12, 12, '#eee', 3); }
    /* reels and clapperboard */
    const mid = W > 620 ? W * .4 : W * .62, cw = Math.min(250, W * .5), ch = Math.min(100, area - 34), x = mid - cw / 2, y = floor - ch;
    reel(x - 26, y + 8, 26, t * 2); reel(x + cw + 26, y + 8, 26, t * 2);
    rect(x, y, cw, ch, '#111', 6);
    const stick = (yy, a) => { g.save(); g.translate(x, yy); g.rotate(a); rect(0, -16, cw, 16, '#eee', 2); g.fillStyle = '#111'; for (let i = 8; i < cw - 24; i += 34) { g.beginPath(); g.moveTo(i, -16); g.lineTo(i + 16, -16); g.lineTo(i + 2, 0); g.lineTo(i - 14 + 0, 0); g.fill(); } g.restore(); };
    stick(y, 0); stick(y - 16, -(still ? .12 : clap > .5 ? (1 - clap) * .7 : clap * .7) - .02);
    text(s.name.length > 30 ? `${s.name.slice(0, 27)}…` : s.name, mid, y + 24, '#fff', 14, 'center', 700);
    text(s.facts, mid, y + 44, '#9fd', 11, 'center');
    text(s.line, mid, y + ch - 14, s.running ? '#ff9f2e' : '#bbb', 11, 'center', 600);
    g.fillStyle = s.running && (t * 3) % 2 < 1 ? '#ff2d6f' : '#444'; g.beginPath(); g.arc(x + cw - 14, y + 14, 5, 0, 7); g.fill();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
