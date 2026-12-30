/* Android WebView cannot download blob: links: hand them to the system "Save as" picker. */
(function () {
  var S = window.VTLOSave;
  if (!S) return;
  var blobs = new Map(), STEP = 786432;
  var make = URL.createObjectURL.bind(URL), revoke = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = function (o) { var u = make(o); if (o instanceof Blob) blobs.set(u, o); return u; };
  URL.revokeObjectURL = function (u) { blobs.delete(u); revoke(u); };
  function fromData(h) {
    var i = h.indexOf(','), meta = h.slice(5, i), body = h.slice(i + 1);
    var mime = meta.split(';')[0];
    if (!/;base64$/.test(meta)) return new Blob([decodeURIComponent(body)], { type: mime });
    var bin = atob(body), a = new Uint8Array(bin.length);
    for (var k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k);
    return new Blob([a], { type: mime });
  }
  function save(a) {
    var h = a.href, b = blobs.get(h);
    if (!b && h.indexOf('data:') === 0) b = fromData(h);
    if (!b) return false;
    var id = S.begin(a.getAttribute('download') || 'download', b.type), off = 0, r = new FileReader();
    function next() { r.readAsDataURL(b.slice(off, off + STEP)); }
    r.onload = function () {
      var s = String(r.result);
      S.chunk(id, s.slice(s.indexOf(',') + 1));
      off += STEP;
      if (off < b.size) next(); else S.end(id);
    };
    if (b.size) next(); else S.end(id);
    return true;
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[download]');
    if (a && save(a)) e.preventDefault();
  }, true);
  var click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!this.isConnected && this.hasAttribute('download') && save(this)) return;
    click.call(this);
  };
})();
