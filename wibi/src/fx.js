/* WiBi motion library for generated sites — scroll effects after VTLoBibl3 / ToolkitW3B1 · © VTLO · MIT.
 * Progressive enhancement: without this file, or with reduced motion, the page is complete and still. */
(function () {
'use strict';
var d = document, RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
if (RM) return;
var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
var sm = function (x) { return x * x * (3 - 2 * x); };
var rnd = function (i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
var GRID = { puzzle:[6,4], explode:[7,4], blinds:[10,1], shutter:[1,2], concertina:[6,1], slices:[1,6] };
var MOVE = {
  puzzle:function (t, i, k) { var q = 1 - sm(clamp((k - rnd(i + 3) * .4) / .6)); t.style.transform = 'translate3d(' + (rnd(i) - .5) * 500 * q + 'px,' + (rnd(i + 99) - .5) * 340 * q + 'px,0) rotate(' + (rnd(i + 7) - .5) * 200 * q + 'deg)'; t.style.opacity = 1 - q; },
  explode:function (t, i, k, c, r, C, R) { var q = 1 - k, x = (c - (C - 1) / 2) / C, y = (r - (R - 1) / 2) / R; t.style.transform = 'translate3d(' + x * q * 420 + 'px,' + y * q * 320 + 'px,' + (rnd(i) - .2) * q * 260 + 'px) rotate(' + (rnd(i + 5) - .5) * q * 70 + 'deg)'; t.style.opacity = 1 - .9 * q; },
  blinds:function (t, i, k, c, r, C) { var z = sm(clamp((k - i / C * .5) / .5)); t.style.transform = 'rotateY(' + (1 - z) * 90 + 'deg)'; t.style.opacity = .1 + .9 * z; },
  shutter:function (t, i, k) { var q = (1 - k) * (i ? 1 : -1); t.style.transform = 'translateY(' + q * 60 + '%) rotateX(' + -q * 50 + 'deg)'; },
  concertina:function (t, i, k) { var q = 1 - k; t.style.transform = 'rotateY(' + (i % 2 ? 1 : -1) * q * 80 + 'deg)'; t.style.filter = 'brightness(' + (1 - q * .6) + ')'; },
  slices:function (t, i, k) { var q = 1 - sm(clamp((k - i * .06) / .65)); t.style.transform = 'translateX(' + (i % 2 ? 1 : -1) * q * 110 + '%)'; t.style.opacity = 1 - q * .8; }
};
var scenes = [];
/* Cut a picture into tiles that re-assemble as it scrolls into view. */
function scene(box) {
  var img = box.querySelector('img'), kind = box.getAttribute('data-fx'), g = GRID[kind];
  if (!img || !g) return;
  var s = { box:box, img:img, kind:kind, tiles:[], done:false, best:0 };
  var build = function () {
    var W = box.clientWidth, H = img.clientHeight, nw = img.naturalWidth || W, nh = img.naturalHeight || H;
    if (!W || !H) return;
    var k = Math.max(W / nw, H / nh), bw = nw * k, bh = nh * k, layer = d.createElement('div');
    layer.className = 'fx-layer'; layer.setAttribute('aria-hidden', 'true'); layer.style.height = H + 'px';
    for (var r = 0; r < g[1]; r++) for (var c = 0; c < g[0]; c++) {
      var t = d.createElement('i'), st = t.style;
      st.left = c * 100 / g[0] + '%'; st.top = r * 100 / g[1] + '%'; st.width = 'calc(' + 100 / g[0] + '% + 1px)'; st.height = 'calc(' + 100 / g[1] + '% + 1px)';
      st.backgroundImage = 'url("' + img.src + '")'; st.backgroundSize = bw + 'px ' + bh + 'px';
      st.backgroundPosition = ((W - bw) / 2 - c * W / g[0]) + 'px ' + ((H - bh) / 2 - r * H / g[1]) + 'px';
      layer.appendChild(t); s.tiles.push({ el:t, c:c, r:r });
    }
    box.appendChild(layer); s.layer = layer; img.style.visibility = 'hidden'; scenes.push(s); tick();
  };
  if (img.complete && img.naturalWidth) build(); else { img.loading = 'eager'; img.addEventListener('load', build, { once:true }); }
}
var queued = false;
function tick() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
function frame() {
  queued = false; var vh = innerHeight, max = d.documentElement.scrollHeight - vh;
  scenes.forEach(function (s) {
    if (s.done) return;
    var top = s.box.getBoundingClientRect().top;
    /* Near the end of the page an element may never travel far enough: finish it. */
    s.best = Math.max(s.best, scrollY >= max - 2 ? 1 : clamp((vh - top) / (vh * .65)));
    var g = GRID[s.kind];
    s.tiles.forEach(function (t, i) { MOVE[s.kind](t.el, i, s.best, t.c, t.r, g[0], g[1]); });
    if (s.best >= 1) { s.done = true; s.img.style.visibility = ''; s.layer.remove(); }
  });
  var bar = d.querySelector('.fx-progress'); if (bar) bar.style.transform = 'scaleX(' + clamp(scrollY / (max || 1)) + ')';
  d.querySelectorAll('[data-parallax]').forEach(function (e) { e.style.transform = 'translate3d(0,' + scrollY * +e.getAttribute('data-parallax') + 'px,0)'; });
}
d.querySelectorAll('[data-fx]').forEach(scene);
if ('IntersectionObserver' in window) {
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('fx-in'); io.unobserve(e.target); } }); }, { threshold:.1 });
  d.querySelectorAll('[data-in]').forEach(function (n, i) { n.classList.add('fx-wait'); n.style.transitionDelay = (i % 4) * 90 + 'ms'; io.observe(n); });
}
/* Pointer tilt on cards. */
if (matchMedia('(pointer: fine)').matches) d.querySelectorAll('[data-tilt]').forEach(function (e) {
  e.addEventListener('pointermove', function (ev) { var r = e.getBoundingClientRect(); e.style.transform = 'perspective(700px) rotateY(' + ((ev.clientX - r.left) / r.width - .5) * 10 + 'deg) rotateX(' + (.5 - (ev.clientY - r.top) / r.height) * 10 + 'deg)'; });
  e.addEventListener('pointerleave', function () { e.style.transform = ''; });
});
var bar = d.createElement('div'); bar.className = 'fx-progress'; d.body.appendChild(bar);
addEventListener('scroll', tick, { passive:true }); addEventListener('resize', tick); tick();
})();
