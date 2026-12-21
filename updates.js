// お知らせ：右上のボタンからアップデートの日付と内容を見られる。updates.json に新しい順に書く
(function () {
  var KEY = 'sgl-seen-update', header = document.querySelector('.site-header .header-inner'); if (!header) return;
  var seen = null; try { seen = localStorage.getItem(KEY); } catch (e) {}
  var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'upd-btn'; btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.2 16a1 1 0 0 0 .9 1.5h13.8a1 1 0 0 0 .9-1.5L18 12.600V9a6 6 0 0 0-6-6ZM9.800 19.500a2.300 2.300 0 0 0 4.400 0Z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round"/></svg><span class="upd-label">お知らせ</span><i class="upd-dot" hidden><b class="upd-n">1</b></i>';
  var tg = header.querySelector('.hdr-toggle'); header.insertBefore(btn, tg || null);
  var dot = btn.querySelector('.upd-dot'), list = null, panel = null;
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function ymd(s) { var m = String(s).match(/(\d+)-(\d+)-(\d+)/); return m ? m[1] + '年' + (+m[2]) + '月' + (+m[3]) + '日' : s; }
  // 日本時間の「きょう」。きょうの更新は、日が終わるまで通知しない（あした、まとめて通知する）
  function today() { var q = (location.search.match(/[?&]today=(\d{4}-\d\d-\d\d)/) || [])[1]; if (q) return q; try { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' }); } catch (e) { return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); } }
  function mdj(s) { var m = String(s).match(/(\d+)-(\d+)-(\d+)/); return m ? (+m[2]) + '月' + (+m[3]) + '日' : s; }
  function groupsOf(l) {
    var t = today(), out = [], by = {};
    l.forEach(function (u) { var g = by[u.date]; if (!g) { g = by[u.date] = { date: u.date, entries: [], done: u.date < t }; out.push(g); } g.entries.push(u); });
    out.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return out;
  }
  function gTitle(g) { return g.entries.length === 1 ? g.entries[0].title : mdj(g.date) + 'のアップデートまとめ（' + g.entries.length + '件）'; }
  function gItem(g, open, latest) {
    if (g.entries.length === 1) return item(g.entries[0], open, latest, !g.done);
    var d = document.createElement('details'); d.className = 'upd-item upd-group'; if (open) d.open = true;
    var big = g.entries.some(function (e) { return e.big; });
    d.innerHTML = '<summary><span class="upd-date">' + ymd(g.date) + '</span>' + (latest ? '<em class="upd-new">最新</em>' : '') + (!g.done ? '<em class="upd-wait">きょう</em>' : '') + (big ? '<em class="upd-big">大きな更新</em>' : '') + '<span class="upd-title">' + esc(gTitle(g)) + '</span></summary><div class="upd-sub"></div>';
    var sub = d.querySelector('.upd-sub'); g.entries.forEach(function (e) { sub.appendChild(item(e, false, false, false, true)); });
    return d;
  }
  function item(u, open, latest, wait, nodate) {
    var d = document.createElement('details'); d.className = 'upd-item'; if (open) d.open = true;
    d.innerHTML = '<summary>' + (nodate ? '' : '<span class="upd-date">' + ymd(u.date) + '</span>') + (latest ? '<em class="upd-new">最新</em>' : '') + (wait ? '<em class="upd-wait">きょう</em>' : '') + (u.big ? '<em class="upd-big">大きな更新</em>' : '') + '<span class="upd-title">' + esc(u.title) + '</span></summary>' +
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
    var gs = groupsOf(list || []), firstDone = gs.findIndex(function (g) { return g.done; });
    gs.forEach(function (g, i) { box.appendChild(gItem(g, i === (firstDone < 0 ? 0 : firstDone), i === firstDone)); });
    if (gs.some(function (g) { return !g.done; })) panel.querySelector('.upd-lead').textContent = 'サイトが新しくなった日と、変わったところです。きょうの更新は、日が終わったあと、あしたまとめてお知らせします。';
    if (!list || !list.length) box.textContent = 'まだお知らせはありません。';
    var hb = header.closest('.site-header').getBoundingClientRect().bottom; panel.style.top = Math.max(8, hb + 8) + 'px'; panel.style.maxHeight = 'calc(100dvh - ' + (Math.max(8, hb + 8) + 16) + 'px)';
    document.body.appendChild(panel); btn.setAttribute('aria-expanded', 'true');
    panel.querySelector('.upd-x').onclick = function () { close(); btn.focus(); };
    document.addEventListener('keydown', onKey); document.addEventListener('pointerdown', onOut, true);
    if (latestKey) { try { localStorage.setItem(KEY, latestKey); } catch (e) {} dot.hidden = true; toast && toast.remove(); }
  }
  btn.addEventListener('click', open);
  var toast = null, latestKey = null;
  fetch('updates.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
    list = j; if (!j.length) return;
    var done = groupsOf(j).filter(function (g) { return g.done; })[0]; if (!done) return; // 終わった日がなければ、通知しない
    latestKey = 'day:' + done.date;
    // 以前の形式（1件ごとのid）で覚えている人は、その日付までは見たことにする（古い更新をもう一度通知しない）
    if (seen && !/^day:/.test(seen)) { var dm = seen.match(/^(\d{4}-\d\d-\d\d)/); if (dm) { seen = 'day:' + dm[1]; if (seen >= latestKey) seen = latestKey; try { localStorage.setItem(KEY, seen); } catch (e) {} } }
    if (seen !== latestKey) {
      // 通知の数：まだ見ていない（終わった日の）更新の件数
      var sd = seen && /^day:/.test(seen) ? seen.slice(4) : '', cnt = 0;
      groupsOf(j).forEach(function (g) { if (g.done && g.date > sd && (sd || g === done)) cnt += g.entries.length; });
      dot.querySelector('.upd-n').textContent = cnt > 9 ? '9+' : String(Math.max(1, cnt)); dot.classList.toggle('wide', cnt > 9);
      dot.hidden = false;
      if (seen !== null) { // はじめて来た人にはポップアップを出さない（赤い点だけ）
        setTimeout(function () {
          if (panel || !dot || dot.hidden) return;
          toast = document.createElement('div'); toast.className = 'upd-toast'; toast.setAttribute('role', 'status');
          toast.innerHTML = '<b>' + (done.entries.length > 1 ? mdj(done.date) + 'のアップデートまとめ' : 'アップデートがありました') + '</b><span>' + esc(done.entries.length > 1 ? done.entries.length + '件の更新がありました' : done.entries[0].title) + '</span><button type="button" class="upd-see">くわしく見る</button><button type="button" class="upd-x" aria-label="とじる">×</button>';
          document.body.appendChild(toast);
          toast.querySelector('.upd-see').onclick = function () { toast.remove(); open(); };
          toast.querySelector('.upd-x').onclick = function () { toast.remove(); };
          setTimeout(function () { toast && toast.remove(); }, 14000);
        }, 1800);
      } else { try { localStorage.setItem(KEY, ''); } catch (e) {} }
    }
  }).catch(function () {});
})();
