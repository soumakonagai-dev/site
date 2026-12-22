// 音はすべて WebAudio で合成する（音声ファイルなし）
(function (root) {
  let ac, out, on = true, timer = 0, beat = 0;
  try { on = localStorage.getItem('hana-mute') !== '1'; } catch (e) { /* 保存できない環境 */ }

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ac.destination);
    timer = setInterval(music, 340);
  }
  function tone(f, dur, vol, type = 'sine', when = 0, to) {
    if (!ac || !on) return;
    const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  // ゆったりしたオルゴール風のくり返し
  const MEL = [72, 0, 76, 79, 0, 76, 74, 0, 72, 0, 69, 72, 0, 67, 0, 0, 69, 0, 72, 76, 0, 79, 81, 0, 79, 0, 76, 74, 0, 72, 0, 0];
  const BASS = [48, 45, 41, 43];
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  function music() {
    if (!ac || !on || document.hidden) return;
    const n = MEL[beat % MEL.length];
    if (n) { tone(hz(n), 0.9, 0.07, 'triangle'); tone(hz(n + 12), 0.5, 0.018); }
    if (beat % 4 === 0) tone(hz(BASS[(beat >> 3) % 4] + (beat % 8 ? 7 : 0)), 1.3, 0.08);
    beat++;
  }
  const SFX = {
    pour: () => { tone(700 + Math.random() * 900, 0.08, 0.035, 'sine', 0, 1800); tone(300 + Math.random() * 300, 0.1, 0.03, 'sine', 0.05, 900); },
    drink: () => tone(500 + Math.random() * 500, 0.09, 0.09, 'sine', 0, 1400),
    bloom: () => [72, 76, 79, 84].forEach((n, i) => tone(hz(n), 0.5, 0.14, 'triangle', i * 0.08)),
    wrong: () => tone(200, 0.18, 0.12, 'square', 0, 110),
    steam: () => tone(2400 + Math.random() * 2000, 0.06, 0.025, 'sawtooth', 0, 900),
    gate: () => [55, 62, 67, 74].forEach((n, i) => tone(hz(n), 0.4, 0.14, 'square', i * 0.11)),
    win: () => [72, 76, 79, 76, 84, 88].forEach((n, i) => tone(hz(n), 0.45, 0.14, 'triangle', i * 0.13)),
    fail: () => [64, 60, 55, 48].forEach((n, i) => tone(hz(n), 0.4, 0.14, 'triangle', i * 0.16)),
    tap: () => tone(700, 0.07, 0.1, 'triangle', 0, 900),
  };
  const last = {};
  root.Sound = {
    init,
    play(name, gap = 0) {
      const t = performance.now();
      if (gap && t - (last[name] || 0) < gap) return;
      last[name] = t; SFX[name] && SFX[name]();
    },
    toggle() {
      on = !on; if (out) out.gain.value = on ? 0.5 : 0;
      try { localStorage.setItem('hana-mute', on ? '0' : '1'); } catch (e) { /* 保存できない環境 */ }
      return on;
    },
    get on() { return on; },
  };
})(window);
