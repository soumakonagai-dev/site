// あそばれた回数・★の評価・コメントの表示。回数と★は外部の無料カウンター(abacus)に数える。コメントは reviews.json（確認したものだけ）
(function () {
  var NS = 'sobinsonslab', B = 'https://abacus.jasoncameron.dev', REPO = 'soumakonagai-dev/site';
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };

  function get(key) {
    var ck = 'sgl:' + key, c = null; try { c = JSON.parse(sessionStorage.getItem(ck)); } catch (e) {}
    if (c && Date.now() - c.t < 300000) return Promise.resolve(c.v);
    return fetch(B + '/get/' + NS + '/' + key).then(function (r) { return r.ok ? r.json() : { value: 0 }; }).then(function (j) {
      var v = j.value || 0; try { sessionStorage.setItem(ck, JSON.stringify({ t: Date.now(), v: v })); } catch (e) {} return v;
    }).catch(function () { return null; });
  }
  function hit(key) { try { sessionStorage.removeItem('sgl:' + key); } catch (e) {} return fetch(B + '/hit/' + NS + '/' + key, { keepalive: true }).catch(function () {}); }
  function fmt(n) { return n >= 10000 ? (n / 10000).toFixed(1) + '万' : String(n); }
  function slugOf(a) { var m = (a.getAttribute('href') || '').match(/games\/([^/]+)\//); return m && m[1]; } // 本物のゲームへのリンクだけ
  function cardSlug(a) { return a.getAttribute('data-slug') || slugOf(a); }

  // 「あそぶ」を押した回数（同じ端末・同じゲームは30分に1回だけ数える）
  function onPlay(e) {
    var a = e.target.closest && e.target.closest('a.play'); if (!a) return;
    var slug = slugOf(a); if (!slug) return;
    ls('sgl-pass-' + slug, String(Date.now()));
    var k = 'sgl-played-' + slug, last = +ls(k) || 0; if (Date.now() - last < 1800000) return;
    ls(k, String(Date.now())); hit('play-' + slug);
  }
  document.addEventListener('click', onPlay, true); document.addEventListener('auxclick', onPlay, true);

  function stars(avg) { var s = ''; for (var i = 1; i <= 5; i++) s += i <= Math.round(avg) ? '★' : '☆'; return s; }
  function line(slug, el, withStars) {
    var p = el.querySelector('.st-play'), r = el.querySelector('.st-rate');
    get('play-' + slug).then(function (n) { if (p) p.textContent = n === null ? '' : '▶ ' + fmt(n) + ' 回あそばれました'; });
    if (!withStars) return;
    Promise.all([get('rs-' + slug), get('rn-' + slug)]).then(function (v) {
      if (!r) return; if (v[0] === null || v[1] === null) { r.textContent = ''; return; }
      r.textContent = v[1] ? stars(v[0] / v[1]) + ' ' + (v[0] / v[1]).toFixed(1) + '（' + v[1] + '人）' : '★ まだ評価がありません';
    });
  }

  // ---- トップのカード：回数だけ（少しずつ読む）----
  function initIndex() {
    var cards = [].slice.call(document.querySelectorAll('#games .game')); if (!cards.length) return;
    cards.forEach(function (g, i) {
      var a = g.querySelector('.play'), slug = a && cardSlug(a); if (!slug) return;
      var d = document.createElement('p'); d.className = 'game-stat'; d.innerHTML = '<span class="st-play"></span>';
      var act = g.querySelector('.game-actions'); act.parentNode.insertBefore(d, act);
      setTimeout(function () { line(slug, d, false); }, i * 180);
    });
  }

  // ---- 1本ずつのページ：回数・★・レビュー ----
  var reviewsP;
  function loadReviews() { return reviewsP || (reviewsP = fetch('reviews.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).catch(function () { return {}; })); }
  function mount(body, slug, title) {
    var top = document.createElement('p'); top.className = 'game-stat'; top.innerHTML = '<span class="st-play"></span><span class="st-rate"></span>';
    var h = body.querySelector('.game-title'); h.parentNode.insertBefore(top, h.nextSibling);
    var rev = document.createElement('details'); rev.className = 'rev';
    rev.innerHTML = '<summary>レビューを見る・書く</summary><div class="rev-in">' +
      '<p class="rev-h">この ゲームを ★ で 評価する</p><div class="rev-vote" role="group" aria-label="★の評価"></div><p class="rev-msg" aria-live="polite"></p>' +
      '<p class="rev-h">みんなの コメント</p><ul class="rev-list"><li class="rev-none">読み込み中…</li></ul>' +
      '<form class="rev-form"><p class="rev-h">コメントを送る</p>' +
      '<label>ニックネーム（なくてもOK）<input name="nick" maxlength="20" autocomplete="off"></label>' +
      '<label>コメント<textarea name="text" rows="3" maxlength="200" required placeholder="例：ステージ5がむずかしくて楽しい！"></textarea></label>' +
      '<p class="rev-note">本名・学校・住所などは書かないでね。送ると GitHub の送信ページ（GitHub アカウントが必要）が開きます。ソウマが読んで、だいじょうぶなものだけここに載ります。</p>' +
      '<button type="submit" class="play">送信ページを開く</button></form></div>';
    var play = body.querySelector('.play'); play.parentNode.insertBefore(rev, play.nextSibling);
    var vote = rev.querySelector('.rev-vote'), msg = rev.querySelector('.rev-msg'), voted = +ls('sgl-voted-' + slug) || 0;
    function paint(n) { [].forEach.call(vote.children, function (b, i) { b.textContent = i < n ? '★' : '☆'; b.classList.toggle('on', i < n); }); }
    for (var i = 1; i <= 5; i++) (function (n) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', n + '点'); b.textContent = '☆';
      b.onmouseenter = function () { if (!voted) paint(n); }; b.onfocus = b.onmouseenter;
      b.onclick = function () {
        if (voted) { msg.textContent = 'この端末では、もう評価ずみです。ありがとう！'; return; }
        voted = n; ls('sgl-voted-' + slug, String(n)); paint(n); msg.textContent = '評価ありがとう！（' + n + '点）';
        hit('rn-' + slug); var k = 0; (function next() { if (k++ < n) hit('rs-' + slug).then(next); else line(slug, top, true); })();
      };
      vote.appendChild(b);
    })(i);
    vote.onmouseleave = function () { paint(voted); }; paint(voted);
    if (voted) msg.textContent = 'この端末では ' + voted + ' 点をつけました。';
    loadReviews().then(function (all) {
      var ul = rev.querySelector('.rev-list'), list = all[slug] || []; ul.textContent = '';
      if (!list.length) { var li = document.createElement('li'); li.className = 'rev-none'; li.textContent = 'まだコメントはありません。最初の1人になろう！'; ul.appendChild(li); return; }
      list.forEach(function (c) { var li = document.createElement('li'); var s = document.createElement('b'); s.textContent = (c.stars ? stars(c.stars) + ' ' : '') + (c.name || 'ゲスト'); var t = document.createElement('span'); t.textContent = c.text; li.appendChild(s); li.appendChild(t); ul.appendChild(li); });
    });
    rev.querySelector('.rev-form').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target.elements;
      var bodyText = '## ゲーム\n' + title + '\n\n## ★\n' + (voted ? voted + ' 点' : '（未評価）') + '\n\n## ニックネーム\n' + (f.nick.value || 'ゲスト') + '\n\n## コメント\n' + f.text.value;
      window.open('https://github.com/' + REPO + '/issues/new?title=' + encodeURIComponent('[レビュー] ' + title) + '&body=' + encodeURIComponent(bodyText), '_blank', 'noopener');
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { line(slug, top, true); io.disconnect(); } }); }, { threshold: .5 }); io.observe(top);
    } else line(slug, top, true);
  }
  window.SGL = { mount: mount };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initIndex); else initIndex();
})();
