/* Tiếng hiệu ứng tạo trực tiếp bằng Web Audio. Chỉ ba giọng đọc (voice) là file trong music/. */
(function () {
  let ac, out, noise; const A = (HV.sfx = { on: true });
  function boot() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return true; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    try { ac = new C(); } catch (e) { return false; }
    const lim = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = 0.42; out.connect(lim); lim.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  addEventListener('pointerdown', () => A.on && boot(), { capture: true });
  const tone = (f, t, d, o) => { o = o || {}; const T = ac.currentTime + t, s = ac.createOscillator(), g = ac.createGain(); s.type = o.w || 'sine'; s.frequency.setValueAtTime(f, T); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, T + d); g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(o.v || 0.3, T + (o.a || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, T + d); s.connect(g); g.connect(out); s.start(T); s.stop(T + d + 0.03); };
  const hiss = (t, d, o) => { o = o || {}; const T = ac.currentTime + t, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1500, T); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, T + d); f.Q.value = o.q || 0.9; g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(o.v || 0.3, T + (o.a || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, T + d); s.connect(f); f.connect(g); g.connect(out); s.start(T, Math.random() * 0.4); s.stop(T + d + 0.03); };
  const S = {
    tap: () => tone(620, 0, 0.07, { w: 'triangle', v: 0.16 }),
    pick: () => { tone(520, 0, 0.09, { w: 'triangle', v: 0.2 }); tone(780, 0.05, 0.1, { w: 'triangle', v: 0.16 }); },
    no: () => tone(190, 0, 0.14, { w: 'square', v: 0.07, to: 140 }),
    step: () => { tone(210, 0, 0.09, { w: 'sine', v: 0.4, to: 110 }); hiss(0, 0.05, { f: 900, v: 0.12 }); },
    whoosh: () => hiss(0, 0.26, { f: 500, to: 3200, v: 0.22, a: 0.08 }),
    slash: () => { hiss(0, 0.17, { f: 5200, to: 1500, v: 0.4, q: 1.6 }); tone(1900, 0.01, 0.13, { w: 'sawtooth', v: 0.05, to: 700 }); },
    hit: () => { tone(170, 0, 0.24, { v: 0.75, to: 48 }); hiss(0, 0.12, { f: 1300, v: 0.4 }); },
    boom: () => { tone(120, 0, 0.75, { v: 0.9, to: 28 }); hiss(0, 0.6, { type: 'lowpass', f: 1400, to: 160, v: 0.55 }); },
    magic: () => [880, 1108, 1318, 1760].forEach((f, i) => tone(f, i * 0.055, 0.3, { v: 0.13 })),
    shatter: () => { for (let i = 0; i < 7; i++) tone(1700 + Math.random() * 2600, i * 0.025, 0.2, { v: 0.06, w: 'triangle' }); hiss(0, 0.25, { f: 6500, v: 0.13 }); },
    combo: (n) => [0, 4, 7].forEach((x, i) => tone(523 * Math.pow(2, (x + Math.min(n || 2, 6) * 2) / 12), i * 0.06, 0.2, { w: 'square', v: 0.07 })),
    check: () => [0, 0.14].forEach((t) => { tone(740, t, 0.12, { w: 'square', v: 0.12 }); tone(494, t, 0.12, { w: 'square', v: 0.1 }); }),
    charge: () => { tone(110, 0, 1.0, { w: 'sawtooth', v: 0.14, to: 880, a: 0.5 }); hiss(0, 1.0, { f: 300, to: 4500, v: 0.16, a: 0.6 }); },
    crown: () => [0, 0.17, 0.29, 0.37].forEach((t, i) => { tone(2300 - i * 60, t, 0.28, { v: 0.15 / (i + 1), w: 'triangle' }); tone(3450, t, 0.2, { v: 0.07 / (i + 1) }); }),
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { tone(f, i * 0.13, i === 5 ? 0.8 : 0.2, { w: 'triangle', v: 0.26 }); tone(f / 2, i * 0.13, 0.2, { v: 0.16 }); }),
    lose: () => [440, 392, 349, 262].forEach((f, i) => tone(f, i * 0.24, i === 3 ? 0.9 : 0.3, { w: 'triangle', v: 0.22 })),
    jingle: () => [2093, 2637, 3136].forEach((f, i) => { tone(f, i * 0.05, 0.4, { v: 0.09, w: 'triangle' }); tone(f * 2.01, i * 0.05, 0.22, { v: 0.03 }); }),
    bells: (sec) => { const n = Math.round((sec || 1) / 0.13); for (let i = 0; i < n; i++) { const v = (i % 4 === 0 ? 0.2 : i % 2 ? 0.07 : 0.12) * Math.min(1, (n - i) / 5); hiss(i * 0.13, 0.09, { type: 'highpass', f: 7600, v, a: 0.004 }); [3520, 4390, 5270].forEach((f, j) => tone(f * (1 + (Math.random() - 0.5) * 0.02), i * 0.13, 0.14 - j * 0.02, { v: v * 0.22, w: 'triangle', a: 0.003 })); } },      // lục lạc
    pop: () => { tone(300, 0, 0.12, { v: 0.5, to: 900 }); hiss(0, 0.2, { f: 2600, to: 700, v: 0.4 }); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.05 + i * 0.045, 0.25, { w: 'triangle', v: 0.13 })); },
    charge2: () => { tone(200, 0, 0.36, { w: 'triangle', v: 0.28, to: 900, a: 0.2 }); hiss(0, 0.36, { f: 500, to: 5000, v: 0.16, a: 0.25 }); },
    hoho: () => A.voice('hoho'),
    coin: () => { tone(988, 0, 0.08, { w: 'square', v: 0.07 }); tone(1319, 0.07, 0.22, { w: 'square', v: 0.07 }); },
    promote: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.35, { w: 'triangle', v: 0.2 })),
  };
  const vo = {}, raw = (n) => vo[n] || (vo[n] = fetch('music/voice-' + n + '.mp3').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch((e) => { delete vo[n]; throw e; }));
  A.voiceReady = (l) => { if (A.on && location.protocol !== 'file:') (l || ['victory', 'lose']).forEach((n) => raw(n).catch(() => {})); };
  A.voice = async (n) => {
    if (!A.on || !boot()) return; const t0 = ac.currentTime;
    try { const b = await raw(n), buf = await new Promise((ok, no) => { const p = ac.decodeAudioData(b.slice(0), ok, no); if (p && p.catch) p.catch(no); }); if (ac.currentTime - t0 > 1.2) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = n === 'victory' ? 0.85 : 0.95; s.connect(g); g.connect(ac.destination); s.start(); A.said = n; }
    catch (e) { if (location.protocol === 'file:') new Audio('music/voice-' + n + '.mp3').play().catch(() => {}); }
  };
  A.play = (n, a) => { if (!A.on) return; try { if (boot() && ac.state !== 'closed') S[n](a); } catch (e) { /* không có âm thanh thì game vẫn chạy */ } };
})();
