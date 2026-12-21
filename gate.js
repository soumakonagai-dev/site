// ゲームのページを、サイトの「あそぶ」ボタンから入ったときだけ開けるようにする。
// ボタンを押すと、この端末に「通行証」（6時間ぶん）が残る。通行証がなければ、ゲームをえらぶページへ戻す。
(function () {
  var m = location.pathname.match(/\/games\/([^/]+)\//); if (!m) return;
  var slug = m[1], ok = false;
  try { var t = +localStorage.getItem('sgl-pass-' + slug) || 0; ok = Date.now() - t < 6 * 3600 * 1000; } catch (e) { ok = false; }
  if (ok) return;
  try { window.stop(); } catch (e) {}
  location.replace('/games.html#' + slug);
})();
