// お知らせ：右上のボタンからアップデートの日付と内容を見られる。updates.json に新しい順に書く
(function () {
  var KEY = 'sgl-seen-update', header = document.querySelector('.site-header .header-inner'); if (!header) return;
  var seen = null; try { seen = localStorage.getItem(KEY); } catch (e) {}
  var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'upd-btn'; btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.2 16a1 1 0 0 0 .9 1.5h13.8a1 1 0 0 0 .9-1.5L18 12.600V9a6 6 0 0 0-6-6ZM9.800 19.500a2.300 2.300 0 0 0 4.400 0Z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round"/></svg><span class="upd-label">お知らせ</span><i class="upd-dot" hidden></i>';
  var tg = header.querySelector('.hdr-toggle'); header.insertBefore(btn, tg || null);
  var dot = btn.querySelector('.upd-dot'), list = null, panel = null;
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function ymd(s) { var m = String(s).match(/(\d+)-(\d+)-(\d+)/); return m ? m[1] + '年' + (+m[2]) + '月' + (+m[3]) + '日' : s; }
  function item(u, open, latest) {
    var d = document.createElement('details'); d.className = 'upd-item'; if (open) d.open = true;
    d.innerHTML = '<summary><span class="upd-date">' + ymd(u.date) + '</span>' + (latest ? '<em class="upd-new">最新</em>' : '') + (u.big ? '<em class="upd-big">大きな更新</em>' : '') + '<span class="upd-title">' + esc(u.title) + '</span></summary>' +
      '<div class="upd-body' + (u.big ? ' big' : '') + '"><p class="upd-sum">' + esc(u.summary || '') + '</p><dl>' + (u.items || []).map(function (i) { var b = i.body; return '<dt>' + esc(i.head) + '</dt><dd>' + (Array.isArray(b) ? '<ul>' + b.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : esc(b)) + '</dd>'; }).join('') + '</dl></div>';
    return d;
  }
  function close() { if (panel) { panel.remove(); panel = null; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onOut, true); } }
  function onKey(e) { if (e.key === 'Escape') { close(); btn.focus(); } }
  function onOut(e) { if (panel && !panel.contains(e.target) && !btn.contains(e.target)) close(); }
  function open() {
    if (panel) return close();
    panel = document.createElement('section'); panel.className = 'upd-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'お知らせ');
    panel.innerHTML = '<header><h2>アップデートのお知らせ</h2><button type="button" class="upd-x" aria-label="とじる">×</button></header><p class="upd-lead">サイトが新しくなった日と、変わったところです。新しい順に並んでいます。</p><div class="upd-list"></div>';
    var box = panel.querySelector('.upd-list');
    (list || []).forEach(function (u, i) { box.appendChild(item(u, i === 0, i === 0)); });
    if (!list || !list.length) box.textContent = 'まだお知らせはありません。';
    var hb = header.closest('.site-header').getBoundingClientRect().bottom; panel.style.top = Math.max(8, hb + 8) + 'px'; panel.style.maxHeight = 'calc(100dvh - ' + (Math.max(8, hb + 8) + 16) + 'px)';
    document.body.appendChild(panel); btn.setAttribute('aria-expanded', 'true');
    panel.querySelector('.upd-x').onclick = function () { close(); btn.focus(); };
    document.addEventListener('keydown', onKey); document.addEventListener('pointerdown', onOut, true);
    if (list && list[0]) { try { localStorage.setItem(KEY, list[0].id); } catch (e) {} dot.hidden = true; toast && toast.remove(); }
  }
  btn.addEventListener('click', open);
  var toast = null;
  fetch('updates.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
    list = j; if (!j.length) return;
    if (seen !== j[0].id) {
      dot.hidden = false;
      if (seen !== null) { // はじめて来た人にはポップアップを出さない（赤い点だけ）
        setTimeout(function () {
          if (panel || !dot || dot.hidden) return;
          toast = document.createElement('div'); toast.className = 'upd-toast'; toast.setAttribute('role', 'status');
          toast.innerHTML = '<b>アップデートがありました</b><span>' + esc(j[0].title) + '</span><button type="button" class="upd-see">くわしく見る</button><button type="button" class="upd-x" aria-label="とじる">×</button>';
          document.body.appendChild(toast);
          toast.querySelector('.upd-see').onclick = function () { toast.remove(); open(); };
          toast.querySelector('.upd-x').onclick = function () { toast.remove(); };
          setTimeout(function () { toast && toast.remove(); }, 14000);
        }, 1800);
      } else { try { localStorage.setItem(KEY, ''); } catch (e) {} }
    }
  }).catch(function () {});
})();
