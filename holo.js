// ボタンにカーソルを合わせると、ホログラムのかけらが周りから集まって、ボタンを囲む
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SEL = '.play, .nav a, .more-btn, .chip, .pg-btn, .hdr-toggle, .ghost, .bgm-btn, .pg-dots button, .upd-btn, .upd-see, .upd-x';
  var cur = null, layer;
  function ensure() { if (layer) return; layer = document.createElement('div'); layer.className = 'holo-layer'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer); }
  // 角が丸い長方形（中心線）を一周した位置。t は 0〜1
  function rperim(L, T, w, h, R, t) {
    var sx = w - 2 * R, sy = h - 2 * R, arc = Math.PI * R / 2, total = 2 * sx + 2 * sy + 4 * arc, d = t * total;
    if (d < sx) return [L + R + d, T]; d -= sx;
    if (d < arc) { var a = d / R; return [L + w - R + Math.sin(a) * R, T + R - Math.cos(a) * R]; } d -= arc;
    if (d < sy) return [L + w, T + R + d]; d -= sy;
    if (d < arc) { var a2 = d / R; return [L + w - R + Math.cos(a2) * R, T + h - R + Math.sin(a2) * R]; } d -= arc;
    if (d < sx) return [L + w - R - d, T + h]; d -= sx;
    if (d < arc) { var a3 = d / R; return [L + R - Math.sin(a3) * R, T + h - R + Math.cos(a3) * R]; } d -= arc;
    if (d < sy) return [L, T + h - R - d]; d -= sy;
    var a4 = d / R; return [L + R - Math.cos(a4) * R, T + R - Math.sin(a4) * R];
  }
  function fade(q, ms, delay) { q.p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, delay: delay || 0, fill: 'forwards' }); }
  function on(el) {
    if (cur && cur.el === el) return; off();
    ensure();
    var r = el.getBoundingClientRect(); if (!r.width) return;
    // 囲みの線（中心線）は、ボタンの外がわ 5px。粒もこの線の上にならぶ
    var L = r.left - 5, T = r.top - 5, w = r.width + 10, h = r.height + 10, R = 7;
    var box = document.createElement('div'); box.className = 'holo-box';
    box.style.cssText = 'left:' + (L - 1) + 'px;top:' + (T - 1) + 'px;width:' + (w + 2) + 'px;height:' + (h + 2) + 'px';
    box.innerHTML = '<b></b>'; box.style.opacity = 0;
    layer.appendChild(box);
    var total = 2 * (w - 2 * R) + 2 * (h - 2 * R) + 2 * Math.PI * R, N = Math.max(40, Math.min(260, Math.round(total / 3.6))), parts = [];
    for (var i = 0; i < N; i++) {
      var p = document.createElement('span'); p.className = 'holo-bit'; layer.appendChild(p);
      var a = Math.random() * 6.283, d = 60 + Math.random() * 220, e = rperim(L, T, w, h, R, i / N);
      var sx = e[0] + Math.cos(a) * d, sy = e[1] + Math.sin(a) * d;
      p.animate([
        { transform: 'translate(' + sx + 'px,' + sy + 'px)', opacity: 0 },
        { opacity: 1, offset: .3 },
        { transform: 'translate(' + e[0] + 'px,' + e[1] + 'px)', opacity: 1 }
      ], { duration: 200 + Math.random() * 170, delay: Math.random() * 40, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
      parts.push({ p: p });
    }
    // 粒が着きはじめるころから、同じ位置に線が重なって現れる。線が出そろってから粒が消えるので、途切れずにつながる
    box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 190, fill: 'forwards' });
    cur = { el: el, box: box, parts: parts };
    parts.forEach(function (q) { fade(q, 160, 440); });
    setTimeout(function () { if (cur && cur.box === box) parts.forEach(function (q) { q.p.remove(); }); }, 640);
  }
  function off() {
    if (!cur) return; var c = cur; cur = null;
    c.box.getAnimations().forEach(function (x) { x.cancel(); }); c.box.animate([{ opacity: +getComputedStyle(c.box).opacity || 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
    c.parts.forEach(function (q) { q.p.getAnimations().forEach(function (x) { x.cancel(); }); q.p.remove(); });
    setTimeout(function () { c.box.remove(); }, 160);
  }
  document.addEventListener('pointerover', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && e.pointerType !== 'touch') on(el); });
  document.addEventListener('pointerout', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && (!e.relatedTarget || !el.contains(e.relatedTarget))) off(); });
  document.addEventListener('focusin', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && e.target.matches(':focus-visible')) on(el); });
  document.addEventListener('focusout', off);
  document.addEventListener('pointerdown', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && e.pointerType === 'touch') { on(el); setTimeout(off, 700); } });
  window.addEventListener('scroll', off, { passive: true });
  var pg = document.getElementById('pager'); if (pg) pg.addEventListener('scroll', off, { passive: true });
})();
