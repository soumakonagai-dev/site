// ボタンにカーソルを合わせると、光の粒が集まって枠になる。
// 枠が出ているあいだに別のボタンへ移ったときは、集めなおさず、枠が横にすべって移動するだけ。
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SEL = '.play, .nav a, .more-btn, .chip, .pg-btn, .hdr-toggle, .ghost, .bgm-btn, .pg-dots button, .upd-btn, .upd-see, .upd-x';
  var frame = null, layer, offTimer = null, PAD = 5, R = 7;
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
  function place(box, r) { box.style.left = (r.left - PAD - 1) + 'px'; box.style.top = (r.top - PAD - 1) + 'px'; box.style.width = (r.width + PAD * 2 + 2) + 'px'; box.style.height = (r.height + PAD * 2 + 2) + 'px'; }
  function fade(p, ms, delay) { p.animate([{ opacity: .6 }, { opacity: 0 }], { duration: ms, delay: delay || 0, fill: 'forwards' }); }

  function on(el) {
    clearTimeout(offTimer); offTimer = null;
    var r = el.getBoundingClientRect(); if (!r.width) return;
    if (frame) { // 枠がすでにある：横にすべって移動するだけ
      if (frame.el === el) { frame.box.getAnimations().forEach(function (x) { x.cancel(); }); frame.box.style.opacity = 1; return; }
      frame.el = el; frame.box.getAnimations().forEach(function (x) { x.cancel(); }); frame.box.style.opacity = 1; place(frame.box, r); return;
    }
    ensure();
    var L = r.left - PAD, T = r.top - PAD, w = r.width + PAD * 2, h = r.height + PAD * 2;
    var box = document.createElement('div'); box.className = 'holo-box'; place(box, r); box.style.opacity = 0; box.innerHTML = '<b></b>';
    layer.appendChild(box);
    requestAnimationFrame(function () { box.classList.add('mv'); }); // 移動のなめらかさは、最初の配置のあとから
    var total = 2 * (w - 2 * R) + 2 * (h - 2 * R) + 2 * Math.PI * R, N = Math.max(24, Math.min(90, Math.round(total / 7))), parts = [];
    for (var i = 0; i < N; i++) {
      var p = document.createElement('span'); p.className = 'holo-bit'; layer.appendChild(p);
      var a = Math.random() * 6.283, d = 50 + Math.random() * 150, e = rperim(L, T, w, h, R, i / N);
      p.animate([
        { transform: 'translate(' + (e[0] + Math.cos(a) * d) + 'px,' + (e[1] + Math.sin(a) * d) + 'px)', opacity: 0 },
        { opacity: .6, offset: .3 },
        { transform: 'translate(' + e[0] + 'px,' + e[1] + 'px)', opacity: .6 }
      ], { duration: 200 + Math.random() * 170, delay: Math.random() * 40, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
      fade(p, 160, 440); parts.push(p);
    }
    // 粒が着きはじめるころ、同じ位置に枠の線が重なって現れる（線が出そろってから粒が消えるので、途切れない）
    box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 190, fill: 'forwards' });
    frame = { el: el, box: box, parts: parts };
    setTimeout(function () { parts.forEach(function (q) { q.remove(); }); }, 640);
  }
  function kill(now) {
    var f = frame; if (!f) return; frame = null;
    f.parts.forEach(function (q) { q.getAnimations().forEach(function (x) { x.cancel(); }); q.remove(); });
    if (now) { f.box.remove(); return; }
    f.box.getAnimations().forEach(function (x) { x.cancel(); });
    f.box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
    setTimeout(function () { f.box.remove(); }, 160);
  }
  function off() { if (!frame) return; clearTimeout(offTimer); offTimer = setTimeout(function () { kill(false); }, 140); } // すぐ次のボタンに移るなら、消さない
  document.addEventListener('pointerover', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && e.pointerType !== 'touch') on(el); });
  document.addEventListener('pointerout', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && (!e.relatedTarget || !el.contains(e.relatedTarget))) off(); });
  document.addEventListener('focusin', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && e.target.matches(':focus-visible')) on(el); });
  document.addEventListener('focusout', off);
  document.addEventListener('pointerdown', function (e) { var el = e.target.closest && e.target.closest(SEL); if (el && e.pointerType === 'touch') { on(el); setTimeout(off, 700); } });
  window.addEventListener('scroll', function () { kill(true); }, { passive: true });
  var pg = document.getElementById('pager'); if (pg) pg.addEventListener('scroll', function () { kill(true); }, { passive: true });
})();
