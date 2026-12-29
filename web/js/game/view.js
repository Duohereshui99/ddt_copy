// 对战画面：推进模拟、跟随镜头、把事件变成特效与声音。只读 Battle 状态，不改动它。
import { DT } from './battle.js';
import { trace } from './ai.js';
import { WEAPONS } from './data.js';
import { INK, P, oval, box, svg, poly, fill, line, inside, solid, rg, lg, label, bake, put, TAU } from '../art/draw.js';
import { paintMap, carveArt } from '../art/terrain.js';
import { Backdrop } from '../art/backdrop.js';
import { drawUnit, drawProj } from '../art/rig.js';
import { BOSS_ART } from '../art/foes.js';
import { FX } from '../art/fx.js';
import { sfx } from '../core/audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const TEAM = ['#38b28a', '#ea4f38'], TEAM_D = ['#1f7259', '#a02c1c'];
const TRAIL = { bun: '#fff3d6', chili: '#ff9a4a', sesame: '#ffdf9a', stick: '#fff1d0', lid: '#eef4f7', tea: '#f0dfa0', durian: '#ecea9a', pin: '#ffffff', umbrella: '#ffc4a6', ice: '#d8f4ff', mold: '#cfe6b4', crust: '#ff8a3c', noodle: '#ffe9a0', tofu: '#b9d46a', valve: '#ffffff', egg: '#ffe07a', frost: '#e6f9ff', needle: '#e8e68a' };
const SAY = { hurt: ['哎哟！', '露馅了！', '烫烫烫！', '皮破了！', '别戳我！'], miss: ['歪了歪了', '风太大了', '差一点！', '手滑……'], kill: ['下一位！', '趁热！', '收工！'], good: ['正中！', '开笼！', '火候刚好！'], low: ['快凉了……', '撑住！'] };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

let boxSprite;
const BOX = () => boxSprite ||= bake(-24, -40, 48, 44, (c) => {
  const b = box(-17, -27, 34, 28, 4); solid(c, b, '#ffcf57', { shade: '#dd9a28', light: '#fff2b0', w: 2.6 }); inside(c, b, () => { fill(c, box(-20, -17, 40, 7), '#e0452f'); }); line(c, b, INK, 2.6);
  line(c, svg('M-10,-27 C-10,-38 10,-38 10,-27'), INK, 5); line(c, svg('M-10,-27 C-10,-38 10,-38 10,-27'), '#e0452f', 2.4); label(c, '外卖', 0, -5, 11, '#7a3a18', { w: 0 });
}, 3);

export class BattleView {
  constructor(canvas, battle, o = {}) {
    this.cv = canvas; this.c = canvas.getContext('2d', { alpha: false }); this.b = battle; this.o = o; this.set = o.settings || {};
    this.fx = new FX(this.set.lowFx); this.S = (window.devicePixelRatio || 1) > 1.4 && !this.set.lowFx ? 1.35 : 1;
    this.art = paintMap(battle.map, this.S); this.bg = new Backdrop(battle.map.def.theme); this.th = this.bg.th;
    this.vis = new Map(); this.trails = new Map(); this.cam = { x: battle.W / 2, y: battle.H * .5, z: .5, sx: 0, sy: 0 };
    this.focus = null; this.free = 0; this.shake = 0; this.t = 0; this.acc = 0; this.slow = 1; this.slowT = 0; this.zoomK = 1; this.userZoom = 1; this.ghost = null; this.path = null; this.inset = { t: 0, b: 0, l: 0, r: 0 };
    this.weather = Array.from({ length: this.set.reduced ? 0 : this.set.lowFx ? 14 : 34 }, () => ({ x: Math.random(), y: Math.random(), s: .5 + Math.random(), p: Math.random() * 7, v: .5 + Math.random() })); this.windS = 0;
    for (const u of battle.units) this.v(u);
    this.resize();
  }
  v(u) { let v = this.vis.get(u.uid); if (!v) this.vis.set(u.uid, v = { x: u.x, y: u.y, tilt: u.tilt, hp: u.hp, lag: u.hp, mood: 'idle', moodT: 0, recoil: 0, hurt: 0, squash: 0, empty: 0, seed: u.uid * 1.7, dead: 0, say: null, drop: 0, aim: u.aim }); return v; }

  resize() {
    const r = this.cv.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height); let d = Math.min(window.devicePixelRatio || 1, 2); const cap = this.set.lowFx ? 1.1e6 : 2.9e6; if (w * h * d * d > cap) d = Math.sqrt(cap / (w * h));
    this.vw = w; this.vh = h; this.dpr = d; const W = Math.round(w * d), H = Math.round(h * d); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
  }
  baseZoom() { const h = this.vh - this.inset.t - this.inset.b; return clamp(Math.min(this.vw / 1120, h / 540), .44, 1.12); }
  fitZoom() { return Math.max(.2, Math.min(this.vw / (this.b.W + 120), (this.vh - this.inset.b) / (this.b.H * .8))); }

  mine(u) { return this.o.me ? this.o.me(u) : u.ctrl === 'human'; }
  // 快进：重连补课用，只推进模拟和地形，不放特效
  skip(driver, more) {
    const b = this.b; let n = 0; while (n < 90000 && more()) { n++; driver?.tick(); b.tick(); for (const e of b.drain()) { if (e.t === 'boom') carveArt(this.art, e.x, e.y, e.r * .86); else if (e.t === 'bore') carveArt(this.art, e.x, e.y, e.r); else if (e.t === 'over') this.finish(e); if (e.t === 'act' || e.t === 'over' || e.t === 'turn') this.o.onEvent?.(e, true); } }
    if (!n) return; this.trails.clear(); this.mapDirty = 1; this.acc = 0; this.ghostNew = null; for (const u of b.units) { const v = this.v(u); v.x = u.x; v.y = u.y; v.tilt = u.tilt; v.aim = u.aim; v.hp = v.lag = u.hp; if (!u.alive) v.dead = 9; } if (b.active) this.look(b.active.x, b.active.y);
  }

  // ───────── 每帧
  frame(dt, driver) {
    dt = Math.min(dt, .1); if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.slow = 1; }
    const k = this.paused ? 0 : this.slow * (this.rate || 1); this.acc += dt * k; let n = 0;
    while (this.acc >= DT && n++ < 8) { driver?.tick(); this.b.tick(); this.events(); this.acc -= DT; this.trailTick(); } if (n >= 8) this.acc = 0;
    const sdt = dt * k; this.t += sdt; this.fx.step(sdt); this.visTick(sdt); this.camTick(dt); this.draw();
  }
  trailTick() {
    for (const p of this.b.projs) { let t = this.trails.get(p.id); if (!t) this.trails.set(p.id, t = { a: [], c: TRAIL[p.art] || '#fff', w: 7 * p.scale, live: 1 }); t.a.push(p.x, p.y); if (t.a.length > 44) t.a.splice(0, 2); t.live = 2; if (p.ult && Math.random() < .5) this.fx.puff(p.x, p.y, 1, p.art, 24, .34); }
    for (const [id, t] of this.trails) if (--t.live <= 0) { t.a.splice(0, 4); if (t.a.length < 4) this.trails.delete(id); }
  }
  visTick(dt) {
    for (const u of this.b.units) {
      const v = this.v(u), f = 1 - Math.exp(-dt * 26); v.x += (u.x - v.x) * f; v.y += (u.y - v.y) * f; if (Math.abs(v.x - u.x) > 140) { v.x = u.x; v.y = u.y; } v.tilt += ((u.grounded ? u.tilt : 0) - v.tilt) * (1 - Math.exp(-dt * 12)); v.aim += (u.aim - v.aim) * (1 - Math.exp(-dt * 24));
      v.recoil = Math.max(0, v.recoil - dt * 3.6); v.hurt = Math.max(0, v.hurt - dt * 2.2); v.squash += (0 - v.squash) * (1 - Math.exp(-dt * 11)); v.empty = Math.max(0, v.empty - dt); if (v.moodT > 0 && (v.moodT -= dt) <= 0) v.mood = 'idle';
      v.hp += (u.hp - v.hp) * (1 - Math.exp(-dt * 14)); if (v.lag > v.hp + .5) v.lag = Math.max(v.hp, v.lag - dt * u.maxHp * .42); else v.lag = v.hp; if (v.say && (v.say.t -= dt) <= 0) v.say = null; if (!u.alive) v.dead += dt;
      if (u.alive && u.burn && Math.random() < dt * 9) this.fx.add({ k: 'drop', x: u.x + (Math.random() - .5) * 36, y: u.y - 14 - Math.random() * 40, vy: -60, size: 4 + Math.random() * 3, life: .5, color: Math.random() < .5 ? '#ff8a2c' : '#ffd15c' });
      if (u.alive && u.walk && Math.random() < dt * 8) this.fx.puff(u.x, u.y, 1, 'dust', 20, .22);
      if (u.alive && u.heat >= 100 && Math.random() < dt * 7) this.fx.sparkle(u.x, u.y - 40, 1, '#ffcf57', 'star', 34);
      if (u.super && Math.random() < dt * 14) this.fx.sparkle(u.x, u.y - 70, 1, '#ff8a2c', 'star', 74);
    }
    this.windS += (this.b.wind - this.windS) * (1 - Math.exp(-dt * 2));
    const a = this.b.active; if (a && this.b.charging && this.b.phase === 'aim' && Math.random() < dt * 24) this.fx.steam(a.x - a.face * 14, a.y - 60, 1, .3);
  }

  // ───────── 镜头
  look(x, y, z = 1) { this.focus = { x, y, z }; }
  pan(dx, dy) { this.free = 2.6; this.cam.x -= dx / this.cam.z; this.cam.y -= dy / this.cam.z; this.clampCam(this.cam); }
  zoomBy(k) { this.userZoom = clamp(this.userZoom * k, .45, 1.7); this.free = Math.max(this.free, .01); }
  center() { this.free = 0; this.userZoom = 1; }
  clampCam(c) {
    const z = c.z, hw = this.vw / 2 / z, mx = 160; c.x = this.b.W + mx * 2 < hw * 2 ? this.b.W / 2 : clamp(c.x, hw - mx, this.b.W + mx - hw);
    const bot = this.b.H + 10 + this.inset.b * .55 / z; c.y = Math.min(c.y, bot - this.vh / 2 / z); c.y = Math.max(c.y, -1100);
  }
  camTick(dt) {
    const b = this.b, base = this.baseZoom() * this.userZoom; let t = this.focus, zk = 1;
    const live = b.phase === 'fire' ? b.projs.filter((p) => !p.dead) : [];
    if (live.length) { const p = live.find((q) => !q.child) || live[live.length - 1]; if (!p.child || !this.hold) { t = { x: p.x + clamp(p.vx * .12, -120, 120), y: p.y + clamp(p.vy * .1, -60, 90), z: p.y < b.H * .28 ? .84 : 1 }; this.focus = { x: p.x, y: p.y, z: 1 }; } }
    if (t) zk = t.z || 1; if (this.slowT > 0 && this.slow < 1) zk *= 1.18;
    this.zoomK += (zk - this.zoomK) * (1 - Math.exp(-dt * 3)); const z = Math.max(this.fitZoom(), base * this.zoomK); this.cam.z += (z - this.cam.z) * (1 - Math.exp(-dt * 7));
    if (this.free > 0) { this.free -= dt; if (this.drag) this.free = 2.6; } else if (t) {
      const oy = (this.inset.b - this.inset.t) / 2 / this.cam.z, g = { x: t.x, y: t.y + oy - (live.length ? 0 : 46), z: this.cam.z }; this.clampCam(g); const f = 1 - Math.exp(-dt * (live.length ? 6.5 : 4.2)); this.cam.x += (g.x - this.cam.x) * f; this.cam.y += (g.y - this.cam.y) * f;
    }
    this.clampCam(this.cam); this.shake = Math.max(0, this.shake - dt * 26); const s = this.set.reduced ? 0 : this.shake; this.cam.sx = (Math.random() - .5) * s; this.cam.sy = (Math.random() - .5) * s;
  }
  toWorld(px, py) { return [(px - this.vw / 2) / this.cam.z + this.cam.x, (py - this.vh / 2) / this.cam.z + this.cam.y]; }
  toScreen(x, y) { return [(x - this.cam.x) * this.cam.z + this.vw / 2, (y - this.cam.y) * this.cam.z + this.vh / 2]; }

  mood(u, m, t = 1.2) { const v = this.v(u); v.mood = m; v.moodT = t; }
  say(u, s, t = 1.7) { if (!u.alive && t < 2) return; this.v(u).say = { s, t }; }
  slowmo(k, t) { if (this.set.reduced) return; this.slow = k; this.slowT = t; }

  // ───────── 事件 → 画面与声音
  events() {
    const b = this.b, fx = this.fx;
    for (const e of b.drain()) {
      const u = e.u;
      switch (e.t) {
        case 'turn': this.free = 0; this.look(u.x, u.y); this.hold = 0; this.path = null; sfx('turn', { mine: this.mine(u) }); break;
        case 'go': break;
        case 'aim': sfx('tick'); break;
        case 'charge': this.mood(u, 'strain', 9); this.free = 0; this.look(u.x, u.y); sfx('charge'); break;
        case 'fire': {
          const v = this.v(u); v.recoil = 1; v.empty = .5; this.mood(u, 'fire', .7); sfx('chargeStop'); sfx(e.ult ? 'ultfire' : 'fire', { art: e.ps[0]?.art }); const p = e.ps[0]; if (p) { fx.puff(p.x, p.y, e.ult ? 9 : 5, 'bun', 70, .5); fx.add({ k: 'flash', x: p.x, y: p.y, size: e.ult ? 90 : 46, life: .14 }); } this.shake = Math.max(this.shake, e.ult ? 14 : 5);
          this.shotHit = 0; this.shooter = u; this.mainShot = p?.id; this.ghostNew = this.mine(u) ? [] : null; this.ghostU = u; break;
        }
        case 'boom': {
          carveArt(this.art, e.x, e.y, e.r * .86); fx.boom(e.x, e.y, e.r, e.art, { small: e.small }); if (b.T.surface(e.x, e.y - e.r) >= 0) fx.dirt(e.x, e.y, e.r, [this.th.layers[0], this.th.layers[1], this.th.top[0]]);
          this.shake = Math.max(this.shake, clamp(e.r * (e.ult ? .34 : .2), 4, 30)); sfx('boom', { r: e.r, art: e.art, small: e.small }); this.look(e.x, e.y, 1); this.mapDirty = 1; if (e.ult) this.hold = 1; if (e.ult && !e.small) this.slowmo(.45, .35); break;
        }
        case 'bore': carveArt(this.art, e.x, e.y, e.r); if (Math.random() < .4) fx.puff(e.x, e.y, 1, 'stick', 40, .3); this.mapDirty = 1; break;
        case 'bounce': fx.puff(e.x, e.y, 4, 'dust', 60, .34); sfx('bounce'); break;
        case 'land': if (e.v > 260) { fx.puff(u.x, u.y, 6, 'dust', 80, .4); this.v(u).squash = -.24; sfx('land'); } break;
        case 'dmg': {
          const v = this.v(u); v.hurt = 1; v.squash = -.16; this.mood(u, 'hurt', 1); const big = e.n > u.maxHp * .24; fx.text(e.n, u.x + (Math.random() - .5) * 26, u.y - (u.boss ? BOSS_ART[u.id].h : 88), { size: e.burn ? 24 : e.crit ? 46 : big ? 38 : 31, color: e.crit ? '#ffdc4a' : e.burn ? '#ff9a4a' : u.team ? '#fff6e2' : '#ffb7a4', pop: e.crit ? 1.9 : 1, ink: e.crit ? '#a01f14' : INK });
          if (e.crit) { fx.text('暴击！', u.x, u.y - (u.boss ? BOSS_ART[u.id].h : 88) - 40, { size: 26, color: '#ff7a4a', vy: -30, pop: 1.4 }); this.shake = Math.max(this.shake, 16); sfx('crit'); } else sfx('hit');
          if (e.by && e.by !== u) this.shotHit = 1; if (u.alive && Math.random() < .3) this.say(u, u.hp < u.maxHp * .25 ? pick(SAY.low) : pick(SAY.hurt)); break;
        }
        case 'heal': fx.text('+' + e.n, u.x, u.y - 90, { size: 30, color: '#a6f08a', ink: '#1f6b3a' }); fx.sparkle(u.x, u.y - 38, 10, '#a6f08a', 'heart', 38); this.mood(u, 'happy', 1); sfx('heal'); break;
        case 'block': fx.text('挡住！', u.x, u.y - 116, { size: 26, color: '#eef4f7' }); fx.add({ k: 'ring', x: u.x, y: u.y - 38, size: 20, to: 62, life: .35, color: '#fff', w: 7 }); sfx('block'); break;
        case 'freeze': fx.text('冻住了！', u.x, u.y - 118, { size: 26, color: '#d5f3ff', ink: '#1f4a70' }); fx.boom(u.x, u.y - 38, 34, 'ice', { small: 1 }); sfx('freeze'); break;
        case 'thaw': fx.text('冻着呢，跳过', u.x, u.y - 116, { size: 24, color: '#d5f3ff', ink: '#1f4a70', life: 1.5 }); setTimeout(() => u.alive && fx.boom(u.x, u.y - 38, 30, 'ice', { small: 1 }), 700); break;
        case 'burn': fx.text('着火！', u.x + 30, u.y - 104, { size: 22, color: '#ff9a4a' }); break;
        case 'cold': fx.text('蒸汽散了，越拖越凉', u.x, u.y - 126, { size: 22, color: '#d5f3ff', ink: '#1f4a70', life: 1.5 }); break;
        case 'item': sfx('item', { id: e.id }); if (e.id === 'oil') fx.sparkle(u.x, u.y - 40, 12, '#ff5a3c', 'star', 40); else if (e.id !== 'tea' && e.id !== 'fan') fx.sparkle(u.x, u.y - 40, 8, '#ffe07a', 'star', 40); this.mood(u, 'happy', .6); break;
        case 'wind': sfx('fan'); break;
        case 'ult': this.mood(u, 'strain', 1.4); fx.add({ k: 'ring', x: u.x, y: u.y - 40, size: 130, to: 26, life: .5, color: '#ffcf57', w: 10 }); fx.sparkle(u.x, u.y - 40, 18, '#ffcf57', 'star', 60); sfx('ult'); break;
        case 'hot': if (this.mine(u)) { fx.text('火候到了！', u.x, u.y - 122, { size: 30, color: '#ffcf57', ink: '#a01f14', life: 1.5 }); sfx('hot'); } break;
        case 'nosteam': if (!this.lastNo || this.t - this.lastNo > 1.2) { this.lastNo = this.t; fx.text('蒸汽不够了', u.x, u.y - 100, { size: 22, color: '#fff' }); sfx('no'); } break;
        case 'boxdrop': sfx('boxdrop'); break;
        case 'box': { const N = { heal: '体力恢复', heat: '火候大涨', item: '佐料 +1', shield: '锅盖护体' }; fx.text(N[e.what], e.b.x, e.b.y - 46, { size: 26, color: '#ffe07a', life: 1.4 }); fx.confetti(e.b.x, e.b.y - 14, 16, ['#ffcf57', '#e0452f', '#38b28a', '#fff']); sfx('box'); break; }
        case 'tele': fx.puff(e.ox, e.oy - 30, 12, 'bun', 90, .7); fx.puff(u.x, u.y - 30, 12, 'bun', 90, .7); { const v = this.v(u); v.x = u.x; v.y = u.y; v.squash = .3; } this.look(u.x, u.y); sfx('tele'); break;
        case 'splash': fx.splash(e.x, e.y, [this.th.sea[0], this.th.seaL, '#fff']); sfx('splash'); break;
        case 'miss': if (this.shooter && !this.shotHit && !this.saidMiss) { this.saidMiss = 1; this.say(this.shooter, pick(SAY.miss)); } break;
        case 'die': {
          this.v(u).dead = 0; this.v(u).how = e.how; if (e.how === 'sea') { fx.splash(u.x, b.sea, [this.th.sea[0], this.th.seaL, '#fff', '#fff']); fx.text('掉锅里了！', clamp(u.x, 60, b.W - 60), b.sea - 60, { size: 32, color: '#ffe07a', life: 1.6 }); sfx('fall'); this.look(clamp(u.x, 100, b.W - 100), b.sea - 120); }
          else { fx.puff(u.x, u.y - 34, 14, 'bun', 110, .9); fx.confetti(u.x, u.y - 40, 14, ['#ffcf57', '#fff', '#ff8a5c']); sfx('die'); } if (!b.alive(u.team).length) this.slowmo(.3, .9); if (e.by && e.by.alive && e.by.team !== u.team) { this.mood(e.by, 'happy', 2); this.say(e.by, pick(SAY.kill)); } break;
        }
        case 'skill': this.mood(u, 'strain', 1); { const v = this.v(u); v.recoil = 1.4; } this.o.onSkill?.(u, e.id); sfx('skill', { id: e.id }); break;
        case 'vent': fx.add({ k: 'ring', x: u.x, y: u.y - 60, size: 60, to: e.r, life: .55, color: '#fff', w: 22 }); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; fx.add({ ...this.puffAt(u.x + Math.cos(a) * 60, u.y - 60 + Math.sin(a) * 40, Math.cos(a) * 520, Math.sin(a) * 260) }); } this.shake = 26; sfx('vent'); break;
        case 'ding': fx.text('叮！', u.x, u.y - 190, { size: 60, color: '#ffe07a', ink: '#a01f14', life: 1.5, pop: 2 }); fx.add({ k: 'ring', x: u.x, y: u.y - 150, size: 20, to: 150, life: .6, color: '#ffe07a', w: 10 }); sfx('ding'); break;
        case 'spawn': this.v(u); fx.puff(u.x, u.y - 30, 14, 'ice', 100, .8); this.look(u.x, u.y); sfx('spawn'); break;
        case 'pass': fx.text(e.timeout ? '时间到' : '歇一回合', u.x, u.y - 104, { size: 26, color: '#fff' }); break;
        case 'over': this.finish(e); break;
      }
      if (e.t === 'turn' || e.t === 'fire') this.saidMiss = 0;
      this.o.onEvent?.(e);
    }
    // 记录玩家上一炮的弹道，供下回合参考
    if (this.ghostNew) { const p = b.projs.find((q) => q.id === this.mainShot); if (p) { if (b.time % 3 === 0) this.ghostNew.push(p.x, p.y); } else if (b.phase !== 'fire') { (this.ghosts ||= {})[this.ghostU.uid] = this.ghostNew; this.ghostNew = null; } }
    if (b.phase === 'settle' && this.shotHit && this.shooter?.alive && !this.praised) { this.praised = 1; if (Math.random() < .28) this.say(this.shooter, pick(SAY.good)); } if (b.phase === 'aim') { this.praised = 0; this.shotHit = 0; }
  }
  puffAt(x, y, vx, vy) { this.fx.puff(x, y, 1, 'bun', 1, 1.3); const p = this.fx.p.pop(); return { ...p, vx, vy, drag: 3.4, life: .8 }; }
  finish(e) {
    for (const u of this.b.units) if (u.alive) this.mood(u, u.team === e.winner ? 'happy' : 'sad', 99);
    const w = this.b.alive(e.winner)[0]; if (w) { this.free = 0; this.look(w.x, w.y, 1.12); }
    if (e.winner === (this.o.team ?? 0)) { const [x, y] = this.toWorld(this.vw * .5, this.vh * .7); this.fx.confetti(x - 200, y, 40, ['#ffcf57', '#e0452f', '#38b28a', '#fff', '#5f8fe0']); this.fx.confetti(x + 200, y, 40, ['#ffcf57', '#e0452f', '#38b28a', '#fff', '#5f8fe0']); }
  }

  // ───────── 绘制
  draw() {
    const c = this.c, b = this.b, cam = this.cam, z = cam.z, al = clamp(this.acc / DT, 0, 1);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.globalAlpha = 1; this.bg.draw(c, this.vw, this.vh, cam, b.map, this.t); this.drawWeather(c, 0);
    c.save(); c.translate(this.vw / 2 + cam.sx, this.vh / 2 + cam.sy); c.scale(z, z); c.translate(-cam.x, -cam.y);
    this.sea(c, 0);
    // 只画可见区域的地形
    const x0 = Math.max(0, cam.x - this.vw / 2 / z - 20), x1 = Math.min(b.W, cam.x + this.vw / 2 / z + 20), y0 = Math.max(0, cam.y - this.vh / 2 / z - 20), y1 = Math.min(b.H, cam.y + this.vh / 2 / z + 20), S = this.S;
    if (x1 > x0 && y1 > y0) for (const im of [this.art.soft, this.art.hard]) if (im) c.drawImage(im, x0 * S, y0 * S, (x1 - x0) * S, (y1 - y0) * S, x0, y0, x1 - x0, y1 - y0);
    for (const q of b.boxes) { q.vy2 = q.vy2 === undefined || q.y < q.vy2 ? q.y : Math.min(q.y, q.vy2 + 9); c.save(); c.translate(q.x, q.vy2); if (!q.free || q.vy2 < q.y - 2) { c.rotate(Math.sin(this.t * 2.4) * .12); line(c, svg('M-13,-36 L-24,-62 M13,-36 L24,-62'), INK, 1.6); solid(c, svg('M-32,-60 C-30,-86 30,-86 32,-60 C22,-66 12,-66 0,-60 C-12,-66 -22,-66 -32,-60 Z'), '#ff8a5e', { shade: '#cf4a30', light: '#ffd0b0', w: 2.4 }); } put(c, BOX()); c.restore(); }
    const gh = b.active && this.ghosts?.[b.active.uid]; if (gh && b.phase === 'aim' && this.mine(b.active)) this.dots(c, gh, 'rgba(255,255,255,.5)', 2.6);
    const order = [...b.units].sort((a, q) => (a === b.active) - (q === b.active)); for (const u of order) this.drawOne(c, u);
    this.guide(c);
    for (const t of this.trails.values()) this.ribbon(c, t);
    for (const p of b.projs) { const x = lerp(p.px, p.x, al), y = lerp(p.py, p.y, al), long = p.art === 'chili' || p.art === 'stick' || p.art === 'valve' || p.art === 'needle' || p.art === 'crust'; const rot = p.umbrella ? Math.sin(p.age * 5) * .25 : p.rolling ? p.x * .09 : long ? Math.atan2(p.vy, p.vx) : p.art === 'lid' ? p.age * 16 : p.age * 9 * Math.sign(p.vx || 1); if (p.ult) { c.globalAlpha = .4; c.fillStyle = '#fff3b8'; c.beginPath(); c.arc(x, y, 22 * p.scale * (1 + .1 * Math.sin(this.t * 40)), 0, 7); c.fill(); c.globalAlpha = 1; } drawProj(c, p.art, x, y - (p.rolling ? 8 : 0), rot, p.scale * 1.12); }
    this.fx.draw(c); this.sea(c, 1);
    for (const u of order) this.plate(c, u); this.fx.drawText(c, z); c.restore();
    this.drawWeather(c, 1); this.edgeMarks(c);
  }
  drawOne(c, u) {
    const v = this.v(u), b = this.b, act = b.active === u; if (!u.alive && (v.how === 'sea' || v.dead > 2.6)) return;
    c.save(); c.translate(v.x, v.y);
    if (!u.alive) { // 变成一缕热气飘走
      const q = v.dead / 2.6; c.globalAlpha = 1 - q; c.translate(Math.sin(v.dead * 3) * 12, -q * 130); c.scale(1 - q * .3, 1 - q * .3);
      const g = svg('M-24,-8 C-30,-40 -22,-72 0,-72 C22,-72 30,-40 24,-8 C18,-16 12,2 6,-6 C2,4 -4,4 -8,-6 C-14,2 -18,-14 -24,-8 Z'); solid(c, g, '#fffaf0', { shade: '#dcd3e6', w: 2.4 }); for (const x of [-7, 9]) fill(c, oval(x, -46, 3.2, 4.6), INK); fill(c, oval(1, -33, 3.4, 4), INK); line(c, P((p) => p.ellipse(0, -84, 13, 4.4, 0, 0, 7)), '#ffcf57', 3.4); c.restore(); return;
    }
    if (!u.grounded) c.translate(0, 0); c.rotate(v.tilt); c.scale(u.face, 1);
    const ch = act && b.charging ? b.power / 100 : 0, over = b.phase === 'over', win = over && b.winner === u.team;
    if (win && !u.boss) c.translate(0, -Math.abs(Math.sin(this.t * 6 + v.seed)) * 14);
    drawUnit(c, { id: u.id, weapon: u.art, hat: u.hat, seed: v.seed }, { t: this.t, aim: v.aim * Math.PI / 180, walk: u.walk, charge: ch, recoil: v.recoil, hurt: v.hurt, squash: v.squash, mood: v.moodT > 0 ? v.mood : act && b.phase === 'aim' ? 'aim' : u.hp < u.maxHp * .2 ? 'sad' : 'idle', frozen: u.frozen, empty: v.empty > 0, noWeapon: over, cheer: win, lcd: u.super ? '叮!' : '0:0' + (3 - (u.turns % 3)) });
    if (u.shield) { const h = u.boss ? 150 : 88, w = u.boss ? 90 : 46, k = .5 + .12 * Math.sin(this.t * 4); c.globalAlpha = k; const d = P((p) => { p.moveTo(-w, 4); p.bezierCurveTo(-w - 4, -h * 1.12, w + 4, -h * 1.12, w, 4); p.closePath(); }); fill(c, d, lg(c, -w, -h, w, 0, ['rgba(255,255,255,.85)', 'rgba(160,190,205,.35)'])); c.globalAlpha = .95; line(c, d, '#7b8d99', 3); solid(c, oval(0, -h * .88, 7, 5), '#8a4a28', { w: 2 }); c.globalAlpha = 1; }
    c.restore();
  }
  // 名牌与血条：保持屏幕上大小近似不变
  plate(c, u) {
    if (!u.alive) return; const v = this.v(u), b = this.b, act = b.active === u, k = clamp(1 / this.cam.z, .92, 1.75) * .98, H = u.boss ? BOSS_ART[u.id].h + 18 : 98 + (u.hat && u.hat !== 'none' && u.hat !== 'shades' ? 10 : 0), w = u.boss ? 132 : 66;
    c.save(); c.translate(v.x, v.y - H); c.scale(k, k);
    c.fillStyle = INK; c.beginPath(); c.roundRect(-w / 2 - 2.6, -2.6, w + 5.2, 13.2, 6.6); c.fill(); c.fillStyle = '#f7e6c8'; c.beginPath(); c.roundRect(-w / 2, 0, w, 8, 4); c.fill();
    const f = clamp(v.hp / u.maxHp, 0, 1), l = clamp(v.lag / u.maxHp, 0, 1); if (l > f) { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-w / 2, 0, Math.max(6, w * l), 8, 4); c.fill(); } if (f > 0) { c.fillStyle = TEAM[u.team]; c.beginPath(); c.roundRect(-w / 2, 0, Math.max(6, w * f), 8, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.42)'; c.fillRect(-w / 2 + 3, 1.4, Math.max(0, w * f - 6), 2.2); }
    label(c, u.name, 0, -11, 14, u.team ? '#ffe3da' : '#e4fff2', { ink: TEAM_D[u.team], w: 4.4 });
    if (act && b.phase !== 'over' && !v.say) { const y = -32 - Math.abs(Math.sin(this.t * 5)) * 7; const a = poly([[-9, y - 9], [9, y - 9], [0, y + 5]]); fill(c, a, this.mine(u) ? '#ffcf57' : '#fff4dc'); line(c, a, INK, 2.8); }
    if (v.say) { c.font = '15px "Kailong",sans-serif'; const tw = c.measureText(v.say.s).width + 20, a = Math.min(1, v.say.t * 4); c.globalAlpha = a; const q = P((p) => { p.roundRect(-tw / 2, -52, tw, 27, 12); }); fill(c, q, '#fffaf0'); line(c, q, INK, 2.4); const tp = poly([[-6, -27], [5, -27], [-1, -18]]); fill(c, tp, '#fffaf0'); line(c, P((p) => { p.moveTo(-6, -25.6); p.lineTo(-1, -18); p.lineTo(5, -25.6); }), INK, 2.4); label(c, v.say.s, 0, -38, 15, INK, { w: 0 }); c.globalAlpha = 1; }
    c.restore();
  }
  ribbon(c, t) {
    const a = t.a, n = a.length / 2; if (n < 3) return; c.beginPath(); const L = [], Rr = [];
    for (let i = 0; i < n; i++) { const j = Math.min(n - 1, i + 1), k = Math.max(0, i - 1); let dx = a[j * 2] - a[k * 2], dy = a[j * 2 + 1] - a[k * 2 + 1]; const l = Math.hypot(dx, dy) || 1, w = t.w * (i / n); L.push([a[i * 2] - dy / l * w, a[i * 2 + 1] + dx / l * w]); Rr.push([a[i * 2] + dy / l * w, a[i * 2 + 1] - dx / l * w]); }
    c.moveTo(L[0][0], L[0][1]); for (const p of L) c.lineTo(p[0], p[1]); for (let i = Rr.length - 1; i >= 0; i--) c.lineTo(Rr[i][0], Rr[i][1]); c.closePath(); c.globalAlpha = .62; c.fillStyle = t.c; c.fill(); c.globalAlpha = 1;
  }
  dots(c, a, col, r, step = 1) { const k = clamp(1 / this.cam.z, 1, 1.8); c.fillStyle = col; for (let i = 0; i < a.length; i += 2 * step) { c.beginPath(); c.arc(a[i], a[i + 1], r * k, 0, 7); c.fill(); } }
  // 瞄准辅助：方向箭头 +（按设置）预测弹道
  guide(c) {
    const b = this.b, u = b.active; if (!u || b.phase !== 'aim' || u.boss) return; const mine = this.mine(u), m = b.muzzle(u), k = clamp(1 / this.cam.z, 1, 1.7), L = 74 * k;
    c.save(); c.globalAlpha = mine ? .95 : .5; c.setLineDash([9 * k, 7 * k]); c.lineDashOffset = -this.t * 40; const p = P((q) => { q.moveTo(m.x + m.dx * 8, m.y + m.dy * 8); q.lineTo(m.x + m.dx * L, m.y + m.dy * L); }); line(c, p, INK, 6.4 * k); line(c, p, mine ? '#ffe07a' : '#fff', 3.2 * k); c.setLineDash([]); c.translate(m.x + m.dx * (L + 9 * k), m.y + m.dy * (L + 9 * k)); c.rotate(Math.atan2(m.dy, m.dx)); c.scale(k, k); const h = poly([[-9, -8], [9, 0], [-9, 8]]); fill(c, h, mine ? '#ffe07a' : '#fff'); line(c, h, INK, 2.4); c.restore();
    const as = this.o.assist ?? this.set.assist ?? 1; if (!mine || !as) return; const pw = b.charging ? b.power : (as > 1 || this.o.showLast) ? u.lastPower ?? 55 : 0; if (pw < 6) return;
    const key = [u.x, u.y, u.aim, u.face, Math.round(pw), b.wind, u.buff.umbrella, u.buff.ult].join(); if (key !== this.pk) { this.pk = key; this.path = trace(b, u, u.face, u.aim, pw, true).path; }
    const n = as > 1 ? this.path.length : Math.min(this.path.length, 44); this.dots(c, this.path.slice(0, n), b.charging ? '#ffe07a' : 'rgba(255,240,190,.7)', 3.2, 2);
  }
  sea(c, front) {
    const b = this.b, z = this.cam.z, x0 = this.cam.x - this.vw / 2 / z - 40, x1 = this.cam.x + this.vw / 2 / z + 40, yb = this.cam.y + this.vh / 2 / z + 40, y = b.sea + (front ? 14 : -8); if (yb < y - 30) return;
    const s = 26, off = front ? this.t * 26 : -this.t * 16, p = P((q) => { q.moveTo(x0, yb); for (let x = Math.floor(x0 / s) * s; x <= x1 + s; x += s) q.lineTo(x, y + Math.sin((x + off) * .021) * 8 + Math.sin((x - off * 1.7) * .043) * 4); q.lineTo(x1, yb); q.closePath(); });
    fill(c, p, front ? this.seaG ||= lg(c, 0, b.sea, 0, b.sea + 150, [this.th.sea[0], this.th.sea[1]]) : this.th.sea[1]); line(c, p, front ? this.th.seaL : this.th.sea[0], front ? 5 : 4);
    if (front) { c.fillStyle = this.th.seaL; c.globalAlpha = .5; for (let i = Math.floor(x0 / 170); i < x1 / 170; i++) { const x = i * 170 + Math.sin(this.t + i) * 20, w = 26 + (i * 37 % 30); c.beginPath(); c.ellipse(x, y + 34 + (i * 53 % 34), Math.abs(w), 3, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
  }
  // 天气粒子随风飘，风向一眼可见
  drawWeather(c, front) {
    const k = this.th.fx, w = this.windS, n = this.weather.length, dt = this.paused ? 0 : 1 / 60;
    for (let i = front ? Math.floor(n * .6) : 0; i < (front ? n : Math.floor(n * .6)); i++) {
      const o = this.weather[i], s = o.s * (front ? 1.5 : 1); o.x += (w * .022 * o.v + .006 * (k === 'ember' ? .4 : 1)) * dt * s; const vy = { steam: -.03, leaf: .045, snow: .07, ember: -.075, lantern: -.02 }[k]; o.y += vy * o.v * dt; o.x -= Math.floor(o.x); o.y -= Math.floor(o.y);
      const x = o.x * (this.vw + 80) - 40, y = o.y * (this.vh + 80) - 40, sw = Math.sin(this.t * 1.7 + o.p) * 9;
      if (k === 'steam') { c.globalAlpha = .28; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y + sw, 15 * s, 6 * s, 0, 0, 7); c.fill(); }
      else if (k === 'snow') { c.globalAlpha = .85; c.fillStyle = '#fff'; c.beginPath(); c.arc(x + sw, y, 2.5 * s, 0, 7); c.fill(); }
      else if (k === 'ember') { c.globalAlpha = .5 + .5 * Math.sin(this.t * 5 + o.p); c.fillStyle = i % 2 ? '#ffb04a' : '#ff6a3c'; c.beginPath(); c.arc(x + sw, y, 2.4 * s, 0, 7); c.fill(); }
      else if (k === 'leaf') { c.globalAlpha = .9; c.save(); c.translate(x, y + sw); c.rotate(this.t * o.v + o.p); c.fillStyle = i % 2 ? '#7cc04b' : '#a6dc62'; c.beginPath(); c.ellipse(0, 0, 6 * s, 2.7 * s, 0, 0, 7); c.fill(); c.restore(); }
      else if (i % 3 === 0) { c.globalAlpha = front ? .55 : .85; c.fillStyle = 'rgba(255,190,90,.3)'; c.beginPath(); c.arc(x, y, 17 * s, 0, 7); c.fill(); c.fillStyle = '#ffb04a'; c.beginPath(); c.roundRect(x - 5 * s, y - 7 * s, 10 * s, 13 * s, 4 * s); c.fill(); c.fillStyle = '#fff0b0'; c.fillRect(x - 3 * s, y + 3 * s, 6 * s, 3 * s); }
    } c.globalAlpha = 1;
  }
  // 屏幕外的单位给个箭头
  edgeMarks(c) {
    const b = this.b; if (b.phase === 'fire' || b.phase === 'over') return; const T = this.inset.t + 40, B = this.vh - this.inset.b - 26;
    for (const u of b.units) { if (!u.alive) continue; const [x, y] = this.toScreen(u.x, u.y - 40); if (x > -10 && x < this.vw + 10 && y > -10 && y < B + 40) continue; const ex = clamp(x, 32, this.vw - 32), ey = clamp(y, T, Math.max(T, B)), a = Math.atan2(y - ey, x - ex); c.save(); c.translate(ex, ey); c.save(); c.rotate(a); const p = svg('M-11,-11 C-3,-14 6,-9 17,0 C6,9 -3,14 -11,11 C-16,6 -16,-6 -11,-11 Z'); fill(c, p, TEAM[u.team]); line(c, p, INK, 2.6); c.restore(); label(c, Math.round(Math.hypot(u.x - this.cam.x, u.y - this.cam.y) / 10) + '步', 0, 24, 13, '#fff', { w: 4 }); c.restore(); }
  }
  drawMini(c, w, h) {
    const b = this.b, k = Math.min(w / b.W, h / b.H), ox = (w - b.W * k) / 2, oy = (h - b.H * k) / 2; c.clearRect(0, 0, w, h); for (const im of [this.art.soft, this.art.hard]) if (im) c.drawImage(im, ox, oy, b.W * k, b.H * k);
    for (const u of b.units) if (u.alive) { c.fillStyle = TEAM[u.team]; c.strokeStyle = '#fff'; c.lineWidth = w / 110; c.beginPath(); c.arc(ox + u.x * k, oy + (u.y - 30) * k, w / (u === b.active ? 34 : 46), 0, 7); c.fill(); c.stroke(); }
    c.strokeStyle = 'rgba(255,250,235,.95)'; c.lineWidth = w / 100; const vw = this.vw / this.cam.z * k, vh = this.vh / this.cam.z * k; c.strokeRect(ox + this.cam.x * k - vw / 2, oy + this.cam.y * k - vh / 2, vw, vh); return { k, ox, oy };
  }
}
