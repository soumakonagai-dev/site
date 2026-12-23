// 音：すべてその場で合成する（音のファイルは使わない）
const Snd = (() => {
  let ac, master, bus, noise, notes = [], muted = false, timer = 0, next = 0, step = 0, heat = 0, slow = false, playing = false, idx = 5;
  try { muted = localStorage.getItem('suguha.mute') === '1'; } catch (e) {}
  const SCALE = [50, 51, 55, 57, 58, 62, 63, 67, 69, 70, 74]; // 都節（みやこぶし）
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : .8;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; master.connect(comp); comp.connect(ac.destination);
    bus = ac.createGain(); bus.gain.value = .5; bus.connect(master);
    const n = ac.sampleRate; noise = ac.createBuffer(1, n, n); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // 琴：弦をはじいた音（Karplus-Strong）
    notes = SCALE.map(m => { const len = Math.floor(n * 1.8), b = ac.createBuffer(1, len, n), o = b.getChannelData(0), p = Math.round(n / hz(m)), ring = new Float32Array(p); let last = 0; for (let i = 0; i < p; i++) { last = last * .45 + (Math.random() * 2 - 1) * .55; ring[i] = last; }
      for (let i = 0, k = 0; i < len; i++) { const j = (k + 1) % p, v = ring[k]; o[i] = v * Math.min(1, (len - i) / 4000); ring[k] = (v + ring[j]) * .4985; k = j; } return b; });
  }
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  function tone(f, d, v, type = 'sine', f2, at = 0, out) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, .003, v, d); o.connect(g); g.connect(out || master); o.start(t); o.stop(t + d + .05); }
  function hiss(f, f2, q, d, v, type = 'bandpass', at = 0, a = .005) { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, a, v, d); s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random() * .5); s.stop(t + d + a + .05); }
  const pluck = (i, v, at = 0, rate = 1) => { if (!ac) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = notes[Math.max(0, Math.min(notes.length - 1, i))]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(bus); s.start(ac.currentTime + at); };
  const drum = (v, at = 0, f = 92) => { tone(f, .42, v, 'sine', f * .42, at); hiss(700, 160, .7, .07, v * .35, 'lowpass', at); };
  function tick() {
    if (!ac || !playing || ac.state !== 'running') return;
    const now = ac.currentTime; if (next < now) next = now + .05;
    while (next < now + .25) {
      const at = next - now, bar = step % 16, beat = slow ? .3 : .27 - heat * .075;
      if (slow) { if (bar % 4 === 0) { tone(52, .16, .5, 'sine', 38, at); tone(48, .2, .36, 'sine', 34, at + .17); } }
      else {
        const p = [1, 0, 0, .3, .45, 0, .35, 0, .7, 0, .3, 0, .5, .2, .3, 0][bar] * (.55 + heat * .35);
        if (Math.random() < p) { idx = Math.max(0, Math.min(10, idx + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); pluck(idx, .32, at); if (bar === 0) pluck(0, .34, at); }
        if (heat > .16 && (bar === 0 || bar === 10 || (heat > .45 && (bar === 6 || bar === 14)))) drum(.2 + heat * .2, at, 74);
        if (heat > .6 && bar % 2 === 1) hiss(5200, 3800, 2, .03, .05, 'bandpass', at);
      }
      next += beat; step++;
    }
  }
  const api = {
    init,
    get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem('suguha.mute', muted ? '1' : '0'); } catch (e) {} if (master) master.gain.setTargetAtTime(muted ? 0 : .8, ac.currentTime, .03); return muted; },
    music(on) { playing = on; clearInterval(timer); if (on) timer = setInterval(tick, 90); },
    heat(v) { heat = v; }, slow(v) { slow = v; if (bus) bus.gain.setTargetAtTime(v ? .15 : .5, ac.currentTime, .08); },
    pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
    whoosh(k) { hiss(500 + k * 900, 2600 + k * 1800, 1.1, .13, .16 + k * .16, 'bandpass', 0, .03); },
    cut(mat, perfect) {
      hiss(7600, 1600, .8, .12, .5, 'bandpass'); tone(2900, .16, .1, 'triangle', 1700);
      if (mat === 'juice') { hiss(900, 240, 1.2, .24, .6, 'lowpass', .03); }
      else if (mat === 'wood') { tone(420, .09, .4, 'triangle', 170, .02); hiss(2400, 900, 3, .06, .5, 'bandpass', .02); }
      else if (mat === 'iron') { [1870, 2790, 4130].forEach((f, i) => tone(f, .7 - i * .15, .11, 'sine', 0, .01)); hiss(6000, 3000, 2, .2, .3); }
      else hiss(3400, 700, .7, .2, .5, 'bandpass', .02);
      if (perfect) [[1318, 1.6, .15], [2637 * 1.004, 1.1, .07], [3951, .7, .035]].forEach(([f, d, v]) => tone(f, d, v, 'sine', 0, .05));
    },
    tick(n) { hiss(8000, 2600, .9, .09, .42); tone(980 * Math.pow(1.0595, n * 2), .3, .13, 'sine'); },
    fail() { tone(236, .3, .28, 'sawtooth', 92); [613, 1477].forEach(f => tone(f, .22, .1, 'square', f * .93)); hiss(1500, 300, 1, .16, .4, 'bandpass'); },
    dull() { tone(200, .12, .22, 'triangle', 120); },
    call(n) { for (let i = 0; i < n; i++) drum(.75, i * .15, 100 - i * 5); },
    sheath() { hiss(2200, 5200, 3, .17, .13, 'bandpass'); tone(3520, .5, .2, 'sine', 0, .2); tone(5274, .3, .09, 'sine', 0, .2); hiss(5000, 4000, 2, .03, .3, 'bandpass', .2); },
    burst() { drum(1, 0, 120); hiss(5000, 300, .6, .5, .6, 'lowpass'); for (let i = 0; i < 5; i++) hiss(6000, 2000, 1, .07, .3, 'bandpass', i * .045); },
    restore() { [5, 6, 8, 10].forEach((n, i) => pluck(n, .6, i * .09)); },
    over() { drum(.8); drum(.6, .35, 70); [8, 6, 5, 1].forEach((n, i) => pluck(n, .6, .5 + i * .28)); },
    ui() { tone(1200, .05, .14, 'triangle', 700); },
  };
  return api;
})();
