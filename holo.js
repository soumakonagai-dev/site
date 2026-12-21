// ボタンにカーソルを合わせると、ホログラムのかけらが周りから集まって、ボタンを囲む
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SEL = '.play, .nav a, .more-btn, .chip, .pg-btn, .hdr-toggle, .ghost, .bgm-btn, .pg-dots button, .upd-btn, .upd-see, .upd-x';
  var cur = null, layer;
  function ensure() { if (layer) return; layer = document.createElement('div'); layer.className = 'holo-layer'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer); }
  function perim(r, t) { // 0..1 でボタンのふちを一周した位置
    var w = r.width, h = r.height, p = (w + h) * 2, d = t * p;
    if (d < w) return [r.left + d, r.top]; d -= w;
    if (d < h) return [r.right, r.top + d]; d -= h;
    if (d < w) return [r.right - d, r.bottom]; d -= w;
    return [r.left, r.bottom - d];
  }
  function fade(q, ms) { q.p.animate([{ opacity: .9 }, { opacity: 0 }], { duration: ms, fill: 'forwards' }); }
  function on(el) {
    if (cur && cur.el === el) return; off();
    ensure();
    var r = el.getBoundingClientRect(); if (!r.width) return;
    var box = document.createElement('div'); box.className = 'holo-box';
    box.style.cssText = 'left:' + (r.left - 6) + 'px;top:' + (r.top - 6) + 'px;width:' + (r.width + 12) + 'px;height:' + (r.height + 12) + 'px';
    box.innerHTML = '<b></b>';
    layer.appendChild(box);
    var parts = [], N = 40;
    for (var i = 0; i < N; i++) {
      var p = document.createElement('span'); p.className = 'holo-bit'; layer.appendChild(p);
      var a = Math.random() * 6.283, d = 90 + Math.random() * 240, t = i / N, e = perim({ left: r.left - 6, right: r.right + 6, top: r.top - 6, bottom: r.bottom + 6, width: r.width + 12, height: r.height + 12 }, t);
      var sx = e[0] + Math.cos(a) * d, sy = e[1] + Math.sin(a) * d, sz = 3 + Math.random() * 3;
      p.style.width = sz + 'px'; p.style.height = sz + 'px'; p.style.marginLeft = p.style.marginTop = (-sz / 2) + 'px';
      var an = p.animate([
        { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(1.4)', opacity: 0 },
        { opacity: 1, offset: .35 },
        { transform: 'translate(' + e[0] + 'px,' + e[1] + 'px) scale(1)', opacity: .9 }
      ], { duration: 520 + Math.random() * 380, delay: Math.random() * 160, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
      parts.push({ p: p, an: an, ex: e[0], ey: e[1] });
    }
    cur = { el: el, box: box, parts: parts };
    // かけらが着いたら、ふちに沿ってゆっくり流れる
    setTimeout(function () { if (cur && cur.box === box) { box.classList.add('lock'); parts.forEach(function (q) { fade(q, 350); }); } }, 1000);
  }
  function off() {
    if (!cur) return; var c = cur; cur = null;
    c.box.classList.add('out'); c.parts.forEach(function (q) { fade(q, 200); });
    setTimeout(function () { c.box.remove(); c.parts.forEach(function (q) { q.p.remove(); }); }, 260);
  }
  document.addEventListener('pointerover', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && e.pointerType !== 'touch') on(el); });
  document.addEventListener('pointerout', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && (!e.relatedTarget || !el.contains(e.relatedTarget))) off(); });
  document.addEventListener('focusin', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && e.target.matches(':focus-visible')) on(el); });
  document.addEventListener('focusout', off);
  document.addEventListener('pointerdown', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && e.pointerType === 'touch') { on(el); setTimeout(off, 700); } });
  window.addEventListener('scroll', off, { passive: true });
  var pg = document.getElementById('pager'); if (pg) pg.addEventListener('scroll', off, { passive: true });
})();
