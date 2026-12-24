// Everything is synthesised, so there are no sound files to load.
let ctx, eng, gain, on = false;
export const sound = {
  toggle() {
    on = !on;
    if (on && !ctx) { ctx = new AudioContext(); gain = ctx.createGain(); gain.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.frequency.value = 340; eng = [1, 1.5].map((m) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.m = m; o.connect(lp); o.start(); return o; }); lp.connect(gain).connect(ctx.destination); }
    if (ctx) on ? ctx.resume() : ctx.suspend(); return on;
  },
  engine(s) { if (!on) return; const t = ctx.currentTime; eng.forEach((o) => o.frequency.setTargetAtTime((38 + Math.abs(s) * 4.5) * o.m, t, 0.08)); gain.gain.setTargetAtTime(0.03 + Math.abs(s) * 0.0018, t, 0.1); },
  notes(list, type = 'triangle', len = 0.16, vol = 0.12) { if (!on) return; list.forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * len * 0.7; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len * 1.8); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len * 2); }); },
};
