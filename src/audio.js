// Light synthesized sound effects (Web Audio, no files)
(function () {
  const BYC = window.BYC;
  let ctx = null, master = null;
  let muted = localStorage.getItem('byc_muted') === '1';
  const last = {};

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.18;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach((e) => window.addEventListener(e, ensure, { once: false, passive: true }));

  function tone(freq, dur, type, vol, delay, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, filter) {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filter || 900;
    s.buffer = buf; g.gain.value = vol || 0.4;
    s.connect(f); f.connect(g); g.connect(master); s.start();
  }

  // throttle so drag-building doesn't machine-gun sounds
  function once(name, ms, fn) {
    const now = performance.now();
    if (last[name] && now - last[name] < ms) return;
    last[name] = now;
    fn();
  }

  BYC.sfx = {
    get muted() { return muted; },
    toggle() { muted = !muted; localStorage.setItem('byc_muted', muted ? '1' : '0'); if (!muted) this.click(); return muted; },
    click() { once('click', 40, () => tone(660, 0.05, 'square', 0.15)); },
    road() { once('road', 70, () => tone(220, 0.05, 'triangle', 0.25)); },
    place() { once('place', 90, () => { tone(392, 0.07, 'square', 0.18); tone(587, 0.09, 'square', 0.15, 0.06); }); },
    bulldoze() { once('bull', 90, () => noise(0.18, 0.35, 700)); },
    error() { once('err', 200, () => tone(150, 0.15, 'sawtooth', 0.15, 0, 110)); },
    coin() { once('coin', 300, () => { tone(988, 0.06, 'square', 0.15); tone(1319, 0.14, 'square', 0.15, 0.06); }); },
    alarm() { once('alarm', 800, () => { for (let i = 0; i < 3; i++) { tone(880, 0.12, 'square', 0.15, i * 0.25); tone(660, 0.12, 'square', 0.15, i * 0.25 + 0.12); } }); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'square', 0.17, i * 0.12)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'triangle', 0.22, i * 0.18)); },
    page() { once('page', 60, () => tone(523, 0.06, 'triangle', 0.2, 0, 784)); },
  };
})();
