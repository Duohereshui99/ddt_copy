// 声音全部实时合成：拨弦、笛、唢呐、堂鼓、木鱼、锣 + 各种厨房声效。旋律为本作原创。
let ac = null, master, sfxBus, musBus, noiseBuf, vol = { music: .55, sfx: .8 }, chargeNode = null, want = null, muted = false;
const rnd = (a, b) => a + (b - a) * Math.random();

export function initAudio() { // 必须在用户手势里调用
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try {
    ac = new C(); master = ac.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; master.connect(ac.destination);
    sfxBus = ac.createGain(); musBus = ac.createGain(); sfxBus.connect(master); musBus.connect(master); apply();
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (ac.state === 'suspended') ac.resume().catch(() => {}); if (want) { const w = want; want = null; playMusic(w); }
  } catch { ac = null; }
}
function apply() { if (!ac) return; const t = ac.currentTime; sfxBus.gain.setTargetAtTime(muted ? 0 : vol.sfx * .9, t, .02); musBus.gain.setTargetAtTime(muted ? 0 : vol.music * .95, t, .05); }
export function setVolume(o) { Object.assign(vol, o); apply(); }
export function setMuted(m) { muted = m; apply(); }
export const audioReady = () => !!ac && ac.state === 'running';
export function suspendAudio(on) { if (!ac) return; (on ? ac.suspend() : ac.resume()).catch(() => {}); }

// ───────── 基本发声单元
function env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(o) { const { type = 'sine', f = 440, to, t = 0, a = .004, d = .2, g = .3, bus = sfxBus, vib } = o, T = (o.at ?? ac.currentTime) + t, n = ac.createOscillator(), G = ac.createGain(); n.type = type; n.frequency.setValueAtTime(f, T); if (to) n.frequency.exponentialRampToValueAtTime(Math.max(20, to), T + a + d); if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.6; lg.gain.value = f * vib; l.connect(lg); lg.connect(n.frequency); l.start(T + .08); l.stop(T + a + d + .05); } env(G, T, a, g, d); let out = n; if (o.lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(o.lp, T); if (o.lpTo) q.frequency.exponentialRampToValueAtTime(o.lpTo, T + a + d); n.connect(q); out = q; } out.connect(G); G.connect(bus); n.start(T); n.stop(T + a + d + .05); }
function noise(o) { const { type = 'bandpass', f = 1000, to, q = 1, t = 0, a = .003, d = .2, g = .3, bus = sfxBus } = o, T = (o.at ?? ac.currentTime) + t, s = ac.createBufferSource(), b = ac.createBiquadFilter(), G = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, T); if (to) b.frequency.exponentialRampToValueAtTime(Math.max(30, to), T + a + d); env(G, T, a, g, d); s.connect(b); b.connect(G); G.connect(bus); s.start(T, Math.random()); s.stop(T + a + d + .05); }
const drum = (at, g = .5, f = 120, bus = sfxBus) => { tone({ at, type: 'sine', f, to: f * .42, d: .22, g, bus }); noise({ at, type: 'lowpass', f: 900, to: 200, d: .06, g: g * .5, bus }); };
const wood = (at, f = 900, g = .2, bus = sfxBus) => { tone({ at, type: 'triangle', f, to: f * .93, d: .05, g, bus }); tone({ at, type: 'sine', f: f * 2.4, d: .025, g: g * .4, bus }); };
const gong = (at, f = 220, d = 1.4, g = .22, bus = sfxBus) => { for (const [k, v] of [[1, 1], [1.47, .5], [2.09, .42], [2.76, .25]]) tone({ at, type: 'sine', f: f * k, to: f * k * .985, a: .006, d: d / Math.sqrt(k), g: g * v, bus }); };
const pluck = (at, f, d = .7, g = .22, bus = musBus) => { tone({ at, type: 'triangle', f: f * 1.012, to: f, a: .002, d, g, bus, lp: 5200, lpTo: 700 }); tone({ at, type: 'sine', f: f * 2, a: .002, d: d * .45, g: g * .34, bus }); };
const flute = (at, f, d, g = .1, bus = musBus) => { tone({ at, type: 'sine', f, a: .04, d, g, bus, vib: .006 }); tone({ at, type: 'triangle', f: f * 2, a: .05, d: d * .8, g: g * .16, bus }); noise({ at, type: 'bandpass', f: f * 2, q: 6, a: .02, d: d * .5, g: g * .22, bus }); };
const suona = (at, f, d, g = .07, bus = musBus) => { tone({ at, type: 'sawtooth', f: f * .985, to: f, a: .02, d, g, bus, lp: 2600, vib: .009 }); tone({ at, type: 'square', f: f * 2, a: .02, d: d * .7, g: g * .16, bus, lp: 3400 }); };

// ───────── 声效
const BOOM = { bun: [150, 900], chili: [120, 1700], lid: [210, 2600], ice: [240, 5200], frost: [180, 4600], mold: [110, 520], tofu: [90, 460], tea: [150, 1400], durian: [70, 800], valve: [100, 2200], crust: [120, 1300] };
const FX = {
  click() { wood(ac.currentTime, 780, .16); }, tick() { wood(ac.currentTime, 1500, .05); }, no() { tone({ type: 'square', f: 190, to: 140, d: .1, g: .09, lp: 900 }); tone({ type: 'square', f: 150, to: 110, t: .1, d: .12, g: .09, lp: 900 }); },
  turn(o) { const t = ac.currentTime; if (o.mine) { [587, 740, 880].forEach((f, i) => pluck(t + i * .07, f, .5, .26, sfxBus)); } else wood(t, 620, .12); },
  charge() { stopCharge(); const t = ac.currentTime, n = ac.createOscillator(), g = ac.createGain(), q = ac.createBiquadFilter(), s = ac.createBufferSource(), sg = ac.createGain(), sf = ac.createBiquadFilter(); n.type = 'triangle'; n.frequency.setValueAtTime(150, t); for (let i = 0; i < 8; i++) n.frequency.linearRampToValueAtTime(i % 2 ? 150 : 620, t + 1.9 * (i + 1)); q.type = 'lowpass'; q.frequency.value = 1500; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.09, t + .1); n.connect(q); q.connect(g); g.connect(sfxBus); s.buffer = noiseBuf; s.loop = true; sf.type = 'highpass'; sf.frequency.value = 3200; sg.gain.setValueAtTime(.0001, t); for (let i = 0; i < 8; i++) sg.gain.linearRampToValueAtTime(i % 2 ? .004 : .06, t + 1.9 * (i + 1)); s.connect(sf); sf.connect(sg); sg.connect(sfxBus); n.start(t); s.start(t); chargeNode = [n, s, g, sg]; },
  chargeStop() { stopCharge(); },
  fire(o) { const t = ac.currentTime; tone({ f: 340, to: 90, d: .16, g: .42 }); noise({ type: 'lowpass', f: 2600, to: 400, d: .16, g: .34 }); if (o.art === 'stick') noise({ f: 3800, to: 900, q: 2, d: .22, g: .26 }); else if (o.art === 'lid') gong(t, 560, .5, .1); else if (o.art === 'chili' || o.art === 'crust') noise({ f: 700, to: 3000, q: .8, a: .05, d: .5, g: .2 }); else noise({ f: 1500, to: 500, q: 1.2, a: .03, d: .26, g: .12 }); },
  ultfire() { drum(ac.currentTime, .8, 150); noise({ type: 'lowpass', f: 4200, to: 300, d: .5, g: .5 }); tone({ type: 'sawtooth', f: 160, to: 900, d: .4, g: .13, lp: 2400 }); },
  boom(o) { const t = ac.currentTime, [lo, hi] = BOOM[o.art] || BOOM.bun, k = Math.min(1.5, (o.r || 60) / 66) * (o.small ? .62 : 1); tone({ f: lo * 1.7, to: lo * .38, d: .34 * k + .08, g: .72 * Math.min(1, k) }); noise({ type: 'lowpass', f: hi * 2.2, to: 160, d: .42 * k + .08, g: .55 * Math.min(1, k) }); if (o.art === 'lid' || o.art === 'valve') gong(t, 420, .8, .13); if (o.art === 'ice' || o.art === 'frost') for (let i = 0; i < 5; i++) tone({ f: rnd(2200, 4800), t: i * .035, d: .1, g: .07 }); if (o.art === 'bun' || o.art === 'mold' || o.art === 'tofu' || o.art === 'tea') noise({ f: 700, to: 260, q: 1.6, t: .05, d: .24, g: .24 }); },
  bounce() { tone({ f: 260, to: 480, d: .09, g: .22 }); }, land() { noise({ type: 'lowpass', f: 420, to: 120, d: .12, g: .34 }); }, hit() { noise({ f: 1000, to: 380, q: 1, d: .1, g: .26 }); tone({ type: 'square', f: 420, to: 210, d: .1, g: .07, lp: 1600 }); },
  crit() { const t = ac.currentTime; drum(t, .7, 190); gong(t, 640, .7, .16); noise({ f: 2600, to: 700, d: .16, g: .3 }); }, heal() { const t = ac.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone({ at: t + i * .06, f, d: .3, g: .13 })); }, block() { gong(ac.currentTime, 520, .8, .24); wood(ac.currentTime, 1200, .2); },
  freeze() { for (let i = 0; i < 7; i++) tone({ f: 1400 + i * 420, t: i * .03, d: .18, g: .07 }); noise({ type: 'highpass', f: 5000, d: .25, g: .1 }); },
  item(o) { const t = ac.currentTime; if (o.id === 'tea') { noise({ f: 900, to: 2200, q: 2, a: .05, d: .4, g: .16 }); } else if (o.id === 'lid') gong(t, 480, .6, .2); else if (o.id === 'oil') noise({ type: 'highpass', f: 2600, a: .02, d: .4, g: .15 }); else if (o.id === 'ice') { FX.freeze(); return; } wood(t, 980, .2); wood(t + .07, 1310, .2); },
  fan() { for (let i = 0; i < 2; i++) noise({ f: 480, to: 1300, q: .8, t: i * .2, a: .08, d: .17, g: .3 }); }, hot() { const t = ac.currentTime; noise({ type: 'highpass', f: 1500, a: .1, d: .5, g: .12 }); [440, 587, 880].forEach((f, i) => pluck(t + i * .06, f, .5, .2, sfxBus)); },
  ult() { const t = ac.currentTime; gong(t, 150, 1.7, .34); drum(t, .8, 130); drum(t + .16, .6, 150); drum(t + .26, .8, 170); suona(t + .05, 587, .34, .1, sfxBus); suona(t + .3, 880, .6, .12, sfxBus); },
  boxdrop() { const t = ac.currentTime; [988, 1319].forEach((f, i) => tone({ at: t + i * .13, type: 'triangle', f, d: .2, g: .16 })); }, box() { const t = ac.currentTime; [659, 784, 988, 1319].forEach((f, i) => tone({ at: t + i * .05, type: 'triangle', f, d: .2, g: .17 })); },
  tele() { noise({ f: 400, to: 2400, q: 1, a: .06, d: .3, g: .3 }); tone({ f: 300, to: 900, d: .24, g: .16 }); }, splash() { noise({ type: 'lowpass', f: 1600, to: 300, a: .01, d: .5, g: .42 }); for (let i = 0; i < 4; i++) tone({ f: rnd(300, 700), to: rnd(700, 1200), t: .12 + i * .07, d: .06, g: .1 }); }, fall() { tone({ f: 900, to: 180, d: .5, g: .16 }); FX.splash(); },
  die() { tone({ type: 'triangle', f: 620, to: 130, d: .5, g: .24 }); noise({ f: 700, to: 200, d: .4, g: .22 }); }, skill() { const t = ac.currentTime; drum(t, .7, 90); drum(t + .2, .7, 90); suona(t, 220, .6, .12, sfxBus); }, vent() { noise({ type: 'highpass', f: 1400, a: .02, d: 1, g: .5 }); tone({ type: 'sine', f: 1900, to: 1500, d: .7, g: .08 }); }, ding() { const t = ac.currentTime; tone({ at: t, f: 1568, d: 1.5, g: .4 }); tone({ at: t, f: 3140, d: .9, g: .14 }); }, spawn() { FX.freeze(); drum(ac.currentTime, .5, 110); },
  coin() { const t = ac.currentTime; tone({ at: t, type: 'square', f: 988, d: .06, g: .07, lp: 4000 }); tone({ at: t + .06, type: 'square', f: 1319, d: .2, g: .07, lp: 4000 }); }, stamp() { drum(ac.currentTime, .8, 160); wood(ac.currentTime, 520, .3); }, up() { const t = ac.currentTime; [587, 740, 880, 1175].forEach((f, i) => pluck(t + i * .06, f, .6, .24, sfxBus)); gong(t + .24, 392, .9, .12); },
  win() { const t = ac.currentTime, N = [587, 740, 880, 1175, 988, 1175, 1480]; N.forEach((f, i) => { pluck(t + i * .13, f, .7, .28, sfxBus); suona(t + i * .13, f, .2, .05, sfxBus); }); drum(t, .7); drum(t + .39, .7); drum(t + .78, .9); gong(t + .78, 196, 1.9, .3); }, lose() { const t = ac.currentTime; [440, 392, 330, 262].forEach((f, i) => pluck(t + i * .24, f, .8, .26, sfxBus)); gong(t + .96, 98, 1.8, .26); },
};
function stopCharge() { if (!chargeNode) return; const t = ac.currentTime, [n, s, g, sg] = chargeNode; chargeNode = null; for (const q of [g, sg]) { q.gain.cancelScheduledValues(t); q.gain.setTargetAtTime(.0001, t, .015); } n.stop(t + .12); s.stop(t + .12); }
const lastAt = {};
export function sfx(id, o = {}) { if (!ac || ac.state !== 'running' || muted) return; const t = ac.currentTime; if (t - (lastAt[id] ?? -1) < (id === 'tick' ? .045 : .03)) return; lastAt[id] = t; try { FX[id]?.(o); } catch { } }

// ───────── 音乐：每格八分音符；数字为五声音级，- 延长，. 休止
const TUNES = {
  home: { bpm: 94, root: 293.66, scale: [0, 2, 4, 7, 9], lead: 'pluck', soft: 1, bass: [0, 3, 0, 1, 0, 4, 1, 0, 0, 4, 3, 3, 0, 4, 1, 0],
    m: '2 3 5 - 4 3 2 - | 3 - 1 2 3 - . . | 0 1 2 - 3 2 1 0 | 1 - - - . . 0 1 | 2 3 5 - 6 5 4 3 | 4 - 3 2 3 - . 2 | 1 2 3 1 2 1 0 -1 | 0 - - - . . . . | 5 - 5 6 7 - 6 5 | 4 - 5 4 3 - . . | 3 4 5 - 4 3 1 2 | 3 - - - . . 2 3 | 5 6 7 - 8 7 6 5 | 6 - 5 4 5 - . 4 | 3 2 1 3 2 1 0 1 | 0 - - - - - . .' },
  battle: { bpm: 128, root: 220, scale: [0, 3, 5, 7, 10], lead: 'mix', perc: 1, bass: [0, 1, 2, 3, 0, 3, 1, 0, 0, 3, 2, 1, 0, 4, 2, 0],
    m: '5 5 8 7 8 - 9 8 | 7 7 6 5 6 - . 6 | 7 7 9 8 7 6 7 - | 8 - - 8 6 7 8 . | 10 10 9 8 9 - 8 7 | 8 8 7 6 7 - . 7 | 6 7 8 6 7 5 6 4 | 5 - - - 5 . 5 . | 10 - 8 10 11 10 9 - | 9 8 9 10 8 - . . | 7 - 6 7 8 7 9 8 | 7 6 5 6 7 - . . | 10 - 11 12 13 12 11 10 | 11 10 9 11 10 - 8 - | 9 8 7 6 8 7 6 5 | 5 - 5 . 5 - . .' },
  boss: { bpm: 142, root: 146.83, scale: [0, 3, 5, 7, 10], lead: 'suona', perc: 2, bass: [0, 0, 0, 4, 0, 3, 2, 0, 0, 0, 1, 3, 0, 3, 4, 0],
    m: '5 - . 5 8 - 7 8 | 9 - 8 7 8 - - . | 5 - . 5 8 - 9 10 | 11 10 9 8 9 - - . | 10 - . 10 9 8 7 8 | 9 . 8 . 7 . 6 . | 7 - 8 7 6 5 6 4 | 5 - - . 5 5 5 . | . . 5 5 6 - 5 . | . . 5 5 8 - 7 . | . . 6 6 7 - 8 9 | 8 - - - 7 6 5 . | 10 - 9 10 11 - 10 9 | 8 - 7 8 9 - - . | 11 10 9 8 9 8 7 6 | 5 - . 5 5 - . .' },
};
let cur = null, timer = null, next = 0, step = 0;
const hz = (T, n) => { const o = Math.floor(n / 5), k = ((n % 5) + 5) % 5; return T.root * 2 ** (o + T.scale[k] / 12); };
for (const T of Object.values(TUNES)) { T.n = T.m.replace(/\|/g, ' ').trim().split(/\s+/); T.ev = T.n.map((x, i) => { if (x === '-' || x === '.') return null; let l = 1; while (T.n[i + l] === '-') l++; return { n: +x, l }; }); }
export function playMusic(id) { if (!ac) { want = id; return; } if (cur === id) return; stopMusic(); if (!id) return; cur = id; step = 0; next = ac.currentTime + .12; timer = setInterval(pump, 40); }
export function stopMusic() { clearInterval(timer); timer = null; cur = null; want = null; }
function pump() {
  if (!cur || ac.state !== 'running') { if (ac.state !== 'running') next = Math.max(next, ac.currentTime + .1); return; } if (next < ac.currentTime - .5) next = ac.currentTime + .05; if (vol.music <= 0 || muted) { next = ac.currentTime + .1; return; }
  const T = TUNES[cur], e = 30 / T.bpm; while (next < ac.currentTime + .16) { play(T, step, next, e); step = (step + 1) % T.n.length; next += e; }
}
function play(T, i, t, e) {
  const v = T.ev[i], s = i % 8, bar = Math.floor(i / 8) % T.bass.length, b = T.bass[bar];
  if (v) { const f = hz(T, v.n), d = e * v.l; if (T.lead === 'pluck') { pluck(t, f, .5 + d * .8, .24); if (v.l > 2) flute(t + .02, f, d * .9, .045); } else if (T.lead === 'mix') { pluck(t, f, .3 + d * .6, .2); flute(t, f, Math.max(.1, d * .8), .07); } else { suona(t, f, Math.max(.1, d * .82), .085); if (v.l > 1) pluck(t, f / 2, .4, .1); } }
  const lo = hz(T, b) / (T.root > 250 ? 2 : 1) / (T.root > 200 ? 1 : .5) / 2;
  if (T.soft) { if (s === 0) tone({ at: t, type: 'triangle', f: lo, a: .01, d: e * 5, g: .22, bus: musBus }); if (s === 2 || s === 5) pluck(t, hz(T, b + 2) / 2, .8, .08); if (s === 4) pluck(t, hz(T, b + 3) / 2, .8, .09); if (s === 4) wood(t, 700, .05, musBus); if (s === 7 && bar % 4 === 3) wood(t, 940, .06, musBus); }
  else { if (s % 2 === 0 || T.perc > 1) tone({ at: t, type: 'triangle', f: s === 6 ? lo * 1.5 : lo, a: .005, d: e * .9, g: s % 2 ? .14 : .26, bus: musBus, lp: 900 }); if (s === 0 || s === 3 || s === 6 || (T.perc > 1 && s === 5)) drum(t, s ? .3 : .44, 105, musBus); if (s === 2 || s === 4 || s === 7) wood(t, s === 4 ? 760 : 980, .1, musBus); if (s % 2) noise({ at: t, type: 'highpass', f: 7000, d: .035, g: .05, bus: musBus }); if (i % 64 === 0) gong(t, 190, 1.5, .13, musBus); if (T.perc > 1 && bar % 4 === 3 && s > 3) drum(t + e / 2, .28, 140, musBus); }
}
