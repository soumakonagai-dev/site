// 上の帯（ロゴとメニュー）を、しまったり出したりできるようにする。状態はこの端末に覚えておく
(function () {
  var h = document.querySelector('.site-header'), inner = h && h.querySelector('.header-inner'), KEY = 'sgl-header-hidden';
  if (!h || !inner) return;
  var b = document.createElement('button'); b.type = 'button'; b.className = 'hdr-toggle';
  inner.appendChild(b);
  function set(hide, save) {
    h.classList.toggle('is-hidden', hide);
    b.textContent = hide ? '▼ メニューを出す' : '▲ しまう';
    b.setAttribute('aria-expanded', String(!hide));
    if (save) try { localStorage.setItem(KEY, hide ? '1' : '0'); } catch (e) {}
  }
  b.addEventListener('click', function () { set(!h.classList.contains('is-hidden'), true); });
  var s = null; try { s = localStorage.getItem(KEY); } catch (e) {}
  set(s === '1', false);
})();
