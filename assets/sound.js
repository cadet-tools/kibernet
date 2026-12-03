/* KIBERNET · skaņu efekti (Web Audio sintēze, bez failiem) */
"use strict";
const SFX = (() => {
  let ctx = null, master = null;
  const KEYS = "kibernet.sound";
  let on = (() => { try { const v = localStorage.getItem(KEYS); if (v !== null) return v === "1"; } catch (e) {} return !(new URLSearchParams(location.search).has("test")); })();

  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = .55;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    return true;
  }
  // iOS/Android: skaņu drīkst sākt tikai pēc pieskāriena
  ["pointerdown", "touchstart", "keydown"].forEach(ev => window.addEventListener(ev, init, { passive: true, capture: true }));

  function tone(f, t, d, { type = "sine", vol = .3, to = null, attack = .005, delay = 0 } = {}) {
    if (!on || !init()) return;
    const t0 = ctx.currentTime + (t || 0) + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + d + .05);
  }
  function noise(t, d, { vol = .15, freq = 2000, q = 1 } = {}) {
    if (!on || !init()) return;
    const t0 = ctx.currentTime + (t || 0);
    const len = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = freq; bp.Q.value = q;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    src.connect(bp); bp.connect(g); g.connect(master); src.start(t0);
  }
  const notes = (arr, step, opt) => arr.forEach((f, i) => tone(f, i * step, opt.d || step * 1.6, opt));

  // ---------- Kiberskrējiena fona mūzika (čiptjūns, temps seko ātrumam) ----------
  let mus = null;
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  function mt(f, t0, d, { type = "square", vol = .1, to = null, dest } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(dest || master); o.start(t0); o.stop(t0 + d + .03);
  }
  function mnoise(t0, d, vol, freq, dest) {
    const len = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; hp.type = "highpass"; hp.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    src.connect(hp); hp.connect(g); g.connect(dest); src.start(t0);
  }
  // A moll: Am – F – C – G (katrs 8 astotdaļas)
  const BASS = [45,45,57,45, 45,57,45,52,  41,41,53,41, 41,53,41,48,  48,48,60,48, 48,60,48,55,  43,43,55,43, 43,55,47,50];
  const ARP  = [[69,72,76],[65,69,72],[67,72,76],[67,71,74]];
  const LEAD = [81,null,79,76, null,76,74,null, 77,null,76,72, null,72,74,76,  79,null,76,72, null,72,74,76, 74,null,71,67, 69,71,72,74];
  function sched(st, t, dest) {
    const i = st % 32, bar = Math.floor(i / 8), e = 60 / mus.tempo / 2;
    mt(N(BASS[i]), t, e * .9, { type: "triangle", vol: .22, dest });
    if (i % 2 === 0) mt(N(ARP[bar][(i / 2) % 3] + 12), t, e * .5, { type: "square", vol: .035, dest });
    if (mus.lead && LEAD[i]) mt(N(LEAD[i]), t, e * .85, { type: "square", vol: .045, dest });
    if (i % 4 === 0) mt(150, t, .12, { type: "sine", vol: .35, to: 45, dest });
    if (i % 4 === 2) mnoise(t, .08, .07, 1800, dest);
    mnoise(t, .025, .025, 7000, dest);
  }

  const S = {


    get on() { return on; },
    toggle() { if (on) this.musicStop(); on = !on; try { localStorage.setItem(KEYS, on ? "1" : "0"); } catch (e) {} if (on) { init(); S.select(); } return on; },
    // --- Kiberskrējiens ---
    musicStart(lead = true) {
      if (!on || !init() || mus) return;
      const g = ctx.createGain(); g.gain.value = .0001; g.connect(master); g.gain.exponentialRampToValueAtTime(.55, ctx.currentTime + .4);
      mus = { st: 0, next: ctx.currentTime + .08, tempo: 128, g, lead };
      mus.timer = setInterval(() => { if (!mus) return; while (mus.next < ctx.currentTime + .18) { sched(mus.st, mus.next, mus.g); mus.next += 60 / mus.tempo / 2; mus.st++; } }, 35);
    },
    musicStop() { if (!mus) return; const m = mus; mus = null; clearInterval(m.timer); try { m.g.gain.cancelScheduledValues(ctx.currentTime); m.g.gain.setValueAtTime(m.g.gain.value, ctx.currentTime); m.g.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .25); setTimeout(() => m.g.disconnect(), 400); } catch (e) {} },
    musicTempo(bpm) { if (mus) mus.tempo = bpm; },
    get musicOn() { return !!mus; },
    runStart() { notes([392, 523, 659, 784], .07, { type: "square", vol: .09, d: .12 }); tone(1568, .3, .25, { type: "triangle", vol: .12 }); },
    runJump()  { tone(330, 0, .14, { type: "square", vol: .07, to: 760 }); },
    runDuck()  { tone(420, 0, .09, { type: "triangle", vol: .07, to: 200 }); noise(0, .06, { vol: .05, freq: 900 }); },
    runCoin()  { tone(1319, 0, .06, { type: "square", vol: .07 }); tone(1976, .055, .16, { type: "square", vol: .07 }); },
    runHit()   { tone(180, 0, .3, { type: "sawtooth", vol: .16, to: 55 }); noise(0, .18, { vol: .18, freq: 500, q: .7 }); },
    runPass()  { tone(2200, 0, .03, { type: "sine", vol: .025 }); },
    runLevel() { notes([659, 784, 988, 1319], .05, { type: "square", vol: .06, d: .09 }); },
    runWin()   { notes([523, 659, 784, 1047, 784, 1047, 1319], .09, { type: "square", vol: .09, d: .16 }); tone(1568, .66, .6, { type: "triangle", vol: .12 }); },
    runOver()  { notes([392, 370, 349, 330], .16, { type: "square", vol: .08, d: .2 }); tone(110, .64, .5, { type: "sawtooth", vol: .1, to: 55 }); },
    tap()     { tone(1400, 0, .04, { type: "triangle", vol: .06 }); },
    select()  { tone(880, 0, .06, { type: "triangle", vol: .12 }); tone(1320, .03, .06, { type: "triangle", vol: .08 }); },
    toggleSw(v){ tone(v ? 900 : 600, 0, .05, { type: "square", vol: .05 }); },
    reveal()  { tone(520, 0, .12, { type: "sine", vol: .12, to: 1040 }); },
    correct() { notes([659, 880, 1319], .07, { type: "triangle", vol: .22, d: .2 }); },
    partial() { notes([587, 740], .08, { type: "triangle", vol: .18, d: .18 }); },
    wrong()   { tone(220, 0, .22, { type: "sawtooth", vol: .12, to: 140 }); tone(165, .1, .25, { type: "square", vol: .06, to: 110 }); },
    xp()      { notes([1047, 1319, 1568, 2093], .045, { type: "sine", vol: .1, d: .12 }); },
    code()    { notes([784, 988, 1175], .09, { type: "square", vol: .07, d: .12 }); tone(1568, .3, .35, { type: "sine", vol: .18 }); },
    mission() { notes([523, 659, 784, 1047], .1, { type: "triangle", vol: .2, d: .3 }); notes([262, 330, 392, 523], .1, { type: "sine", vol: .12, d: .35 }); },
    levelUp() {
      notes([523, 659, 784, 1047, 1319, 1568], .085, { type: "triangle", vol: .2, d: .25 });
      tone(1047, .55, .9, { type: "sine", vol: .2 }); tone(1319, .55, .9, { type: "sine", vol: .14 }); tone(1568, .55, .9, { type: "sine", vol: .12 });
      noise(.5, .6, { vol: .05, freq: 6000, q: .7 });
    },
    key()     { [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, i * .06, .5, { type: "sine", vol: .1 })); },
    alarm()   { for (let i = 0; i < 4; i++) { tone(660, i * .5, .25, { type: "sawtooth", vol: .13, to: 990 }); tone(990, i * .5 + .25, .25, { type: "sawtooth", vol: .13, to: 660 }); } },
    shield()  { tone(180, 0, .6, { type: "sawtooth", vol: .12, to: 720 }); noise(0, .5, { vol: .08, freq: 1200, q: .8 }); notes([784, 1047, 1568], .12, { type: "triangle", vol: .2, delay: .45, d: .4 }); },
    beep()    { tone(1760, 0, .09, { type: "square", vol: .1 }); tone(2349, .09, .12, { type: "square", vol: .1 }); },
    join()    { tone(220, 0, .5, { type: "sawtooth", vol: .08, to: 880 }); notes([880, 1320], .12, { type: "triangle", vol: .18, delay: .35, d: .3 }); }
  };
  return S;
})();
