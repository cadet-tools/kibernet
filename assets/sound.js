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

  const S = {
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem(KEYS, on ? "1" : "0"); } catch (e) {} if (on) { init(); S.select(); } return on; },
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
