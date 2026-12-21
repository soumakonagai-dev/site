// index.html のゲーム一覧を読みこんで、1本ずつのページにして、左右にめくれるようにする
(function () {
  // 専用の背景を描いてあるゲーム（images/bg/<名前>.jpg）。ほかはゲーム画面をぼかして使う
  var REAL = ['mizutsukai', 'usotsuki-dungeon', 'battle-blast', 'kagenuke', 'sodate-battle', 'slime-shop', 'horror-drone', 'pico', 'danmaku-rogue', 'mamori-garden', 'tsugihagi', 'ishi-migaki', 'nature-box', 'rusuban', 'mahjong'];
  var pager = document.getElementById('pager'), ui = document.getElementById('pagerUi');
  fetch('./', { cache: 'no-cache' }).then(function (r) { return r.text(); }).then(function (html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var games = [].slice.call(doc.querySelectorAll('#games .game'));
    pager.textContent = '';
    games.forEach(function (g, i) {
      var link = g.querySelector('.play'), img = g.querySelector('.game-media img');
      var slug = link.getAttribute('data-slug') || (link.getAttribute('href').match(/games\/([^/]+)\//) || link.getAttribute('href').match(/#([\w-]+)$/) || [])[1];
      var s = document.createElement('section'); s.className = 'slide'; s.id = slug; s.setAttribute('style', g.getAttribute('style'));
      s.setAttribute('aria-label', g.querySelector('.game-title').textContent);
      var bg = document.createElement('div'); bg.className = 'slide-bg'; bg.setAttribute('aria-hidden', 'true');
      var im = document.createElement('i'); var real = REAL.indexOf(slug) >= 0;
      im.style.backgroundImage = 'url(' + (real ? 'images/bg/' + slug + '.jpg' : img.getAttribute('src')) + ')'; if (real) bg.className += ' real'; bg.appendChild(im);
      var inner = document.createElement('div'); inner.className = 'slide-inner';
      var shot = document.createElement('div'); shot.className = 'slide-shot';
      var pic = document.createElement('img'); pic.src = img.getAttribute('src'); pic.alt = ''; pic.width = 960; pic.height = 600; if (i > 1) pic.loading = 'lazy'; shot.appendChild(pic);
      var body = document.createElement('div');
      var no = document.createElement('p'); no.className = 'slide-no'; no.textContent = 'No.' + String(i + 1).padStart(2, '0') + ' / ' + games.length;
      body.appendChild(no);
      var b = g.querySelector('.game-body');
      [].slice.call(b.children).forEach(function (c) {
        if (c.classList.contains('game-actions')) return;
        body.appendChild(c.cloneNode(true));
      });
      var vd = body.querySelector('.video'); if (vd) vd.dataset.title = g.querySelector('.game-title').textContent + ' 解説動画';
      var pl = document.createElement('a'); pl.className = 'play'; pl.href = 'games/' + slug + '/'; pl.textContent = '▶ あそぶ';
      body.appendChild(pl);
      if (window.SGL) SGL.mount(body, slug, g.querySelector('.game-title').textContent);
      inner.appendChild(shot); inner.appendChild(body);
      s.appendChild(bg); s.appendChild(inner); pager.appendChild(s);
    });
    // 動画の埋め込み・折りたたみは site.js がやる（スライドができたあとに読みこむ）
    var sc = document.createElement('script'); sc.src = 'site.js'; document.body.appendChild(sc);
    setup(games.length);
  }).catch(function () {
    pager.innerHTML = '<p class="pager-loading">読みこめませんでした。<a href="./#games" style="color:var(--brand)">トップのゲーム一覧</a>から選んでください。</p>';
  });

  function setup(n) {
    var slides = [].slice.call(pager.querySelectorAll('.slide')), cur = 0;
    var prev = document.getElementById('pgPrev'), next = document.getElementById('pgNext'), cnt = document.getElementById('pgCount'), dots = document.getElementById('pgDots');
    slides.forEach(function (s, i) {
      var d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', s.getAttribute('aria-label') + ' へ');
      d.onclick = function () { go(i); }; dots.appendChild(d);
    });
    function go(i) { i = Math.max(0, Math.min(n - 1, i)); pager.scrollTo({ left: i * pager.clientWidth }); }
    function show(i) {
      cur = i; cnt.textContent = slides[i].getAttribute('aria-label');
      prev.disabled = i === 0; next.disabled = i === n - 1;
      [].forEach.call(dots.children, function (d, k) { d.setAttribute('aria-current', k === i); });
      if (history.replaceState) history.replaceState(null, '', '#' + slides[i].id);
    }
    // めくるとき、いまのゲームは奥へ遠ざかり、次のゲームは奥から手前へ近づいてくる
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0;
    function fx() {
      raf = 0; var W = pager.clientWidth, x = pager.scrollLeft;
      slides.forEach(function (s, i) {
        var q = (i * W - x) / W, a = Math.abs(q), st = s.style;
        if (a < .001) { st.transform = ''; st.opacity = ''; st.visibility = ''; return; }
        if (a >= 1) { st.visibility = 'hidden'; return; }
        st.visibility = '';
        st.transform = 'translateX(' + (-q * W * .5) + 'px) translateZ(' + (-a * 420) + 'px) rotateY(' + (q * -10) + 'deg)';
        st.opacity = String(Math.max(0, 1 - a * 1.1));
      });
    }
    function sched() { if (!still && !raf) raf = requestAnimationFrame(fx); }
    pager.addEventListener('scroll', function () { var i = Math.round(pager.scrollLeft / pager.clientWidth); if (i !== cur) show(i); sched(); }, { passive: true });
    // 「あそぶ」を押したら、背景の奥へ吸いこまれるように進んでから、ゲームが始まる
    var going = false;
    pager.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.play'); if (!a || going || still) return;
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !/games\/[^/]+\//.test(a.getAttribute('href') || '')) return;
      var sl = a.closest('.slide'), bg = sl && sl.querySelector('.slide-bg'), inner = sl && sl.querySelector('.slide-inner'); if (!bg || !inner) return;
      e.preventDefault(); going = true; var href = a.href, D = 650, ez = 'cubic-bezier(.5,0,.9,.5)';
      var fl = document.createElement('div'); fl.className = 'dive-flash'; document.body.appendChild(fl);
      pager.style.overflow = 'hidden'; sl.style.overflow = 'hidden';
      bg.animate([{ transform: 'scale(1)' }, { transform: 'scale(2.6)' }], { duration: D, easing: ez, fill: 'forwards' });
      inner.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.7)', opacity: 0 }], { duration: D * .75, easing: 'ease-in', fill: 'forwards' });
      fl.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: D, fill: 'forwards' });
      setTimeout(function () { location.href = href; }, D);
      setTimeout(function () { going = false; fl.remove(); pager.style.overflow = ''; sl.style.overflow = ''; bg.getAnimations().forEach(function (x) { x.cancel(); }); inner.getAnimations().forEach(function (x) { x.cancel(); }); }, D + 2500); // 戻ってきたときのため
    });
    prev.onclick = function () { go(cur - 1); }; next.onclick = function () { go(cur + 1); };
    document.addEventListener('keydown', function (e) {
      if (/INPUT|TEXTAREA|SELECT|VIDEO/.test(document.activeElement.tagName)) return;
      if (e.key === 'ArrowLeft') go(cur - 1); else if (e.key === 'ArrowRight') go(cur + 1);
    });
    window.addEventListener('resize', function () { pager.style.scrollBehavior = 'auto'; pager.scrollLeft = cur * pager.clientWidth; pager.style.scrollBehavior = ''; sched(); });
    ui.hidden = false;
    var start = Math.max(0, slides.findIndex(function (s) { return '#' + s.id === location.hash; }));
    pager.style.scrollBehavior = 'auto'; pager.scrollLeft = start * pager.clientWidth; pager.style.scrollBehavior = ''; show(start); sched();
  }
})();
