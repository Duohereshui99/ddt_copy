// 对战模拟：固定 60Hz 步进、完全确定性、不碰 DOM。画面层只读状态并消费 events。
import { dsin, dcos, datan2, DEG, TAU, clamp, len, makeRng } from '../core/dmath.js';
import { HEROES, WEAPONS, ITEMS, FOES, lvHp, lvAtk } from './data.js';
import { buildMap } from './maps.js';
import { pivotAt } from './pose.js';

export const G = 520, VMAX = 1040, WINDK = 13, DT = 1 / 60, CHARGE = 100 / (60 * 1.9);
const WALK = 1.7, CLIMB = 4, STEAM_PER_PX = 0.36;
const round1 = (v) => Math.round(v * 10) / 10;
const newBuff = () => ({ dmg: 1, r: 1, triple: 0, encore: 0, oil: 0, umbrella: 0, freeze: 0, homing: 0, ult: 0 });

export class Battle {
  // cfg: { map, seed, windMax, turnTime, units:[{kind,id,name,team,ctrl,ai,lv,wlv,weapon,hat,items,owner}] }
  constructor(cfg) {
    this.cfg = cfg; this.rng = makeRng(cfg.seed || 1);
    const m = buildMap(cfg.map);
    this.map = m; this.T = m.terrain; this.W = m.w; this.H = m.h; this.sea = m.sea;
    this.units = []; this.projs = []; this.boxes = []; this.sched = []; this.events = [];
    this.turn = 0; this.time = 0; this.phase = 'ready'; this.timer = 40; this.timeLeft = 0; this.wind = 0;
    this.active = null; this.power = 0; this.charging = false; this.moveDir = 0; this.pid = 0; this.bid = 0; this.ops = []; this.winner = null; this.lastTeam = -1;
    const used = { 0: 0, 1: 0 };
    for (const s of cfg.units) {
      const list = s.team === 0 ? m.def.A : m.def.B, x = s.x ?? list[used[s.team]++ % list.length];
      this.addUnit(s, x);
    }
  }

  emit(e) { this.events.push(e); }

  addUnit(s, x, y = 0) {
    const foe = s.kind === 'foe', b = foe ? FOES[s.id] : HEROES[s.id], lv = s.lv || 1, wlv = s.wlv || 0;
    const wid = s.weapon || b.weapon, hp = Math.round(b.hp * (foe ? 1 + 0.11 * (lv - 1) : lvHp(lv)) * (s.hpMul || 1));
    const gy = this.T.surface(x, y);
    const u = {
      uid: this.units.length, id: s.id, kind: s.kind, name: s.name || b.name, team: s.team, ctrl: s.ctrl || 'ai', ai: s.ai || 2, owner: s.owner,
      lv, wlv, weapon: wid, art: WEAPONS[wid].art || (b.boss ? null : wid), hat: s.hat, boss: !!b.boss, skill: b.skill, heavy: b.heavy || b.steady,
      hp, maxHp: hp, atk: b.atk * (foe ? 1 + 0.07 * (lv - 1) : lvAtk(lv)) * (1 + 0.05 * wlv) * (s.atkMul || 1), agi: b.agi, crit: b.crit / 100,
      steamMax: b.steam || 100, steam: b.steam || 100, heat: s.heat || 0, heatMul: b.heat || 1, armor: b.armor || 1, shieldK: b.shield || 0.6, windMul: b.windMul || 1,
      x, y: gy < 0 ? this.H * 0.4 : gy, vx: 0, vy: 0, grounded: gy >= 0, face: s.team === 0 ? 1 : -1, tilt: 0, aim: 45, walk: 0,
      hr: b.hr || 30, hy: b.hy || 38, alive: true, frozen: 0, burn: null, shield: 0, super: 0, turns: 0, lastPower: null,
      items: (s.items || b.items || []).map((id) => ({ id, left: ITEMS[id].uses })), buff: newBuff(),
      stat: { dmg: 0, shots: 0, hits: 0, best: 0, kills: 0, taken: 0 },
    };
    const w = WEAPONS[wid]; u.aim = clamp(45, w.min, w.max);
    u.delay = (100 - b.agi) * 0.4 + (s.team ? 6 : 0) + u.uid * 0.5;
    if (u.grounded) this.settleTilt(u);
    this.units.push(u); return u;
  }

  alive(team) { return this.units.filter((u) => u.alive && (team === undefined || u.team === team)); }
  foes(u) { return this.units.filter((v) => v.alive && v.team !== u.team); }

  // ───────────────────────── 单位物理
  settleTilt(u) {
    const f = (dx) => { let s = 0, n = 0; for (const o of [-3, 0, 3]) { const y = this.T.foot(u.x + dx + o, u.y, 16, 20); if (y !== null && y !== -1) { s += y; n++; } } return n ? s / n : u.y; };
    u.tilt = clamp(datan2(f(13) - f(-13), 26), -0.85, 0.85);
  }
  footY(x, y, up = CLIMB, down = 8) {
    // 三点取最高，避免掉进一像素的缝里
    let best = null;
    for (const o of [0, -5, 5]) {
      const r = this.T.foot(x + o, y, up, down);
      if (r === -1) { if (o === 0) return -1; continue; }
      if (r !== null && (best === null || r < best)) best = r;
    }
    return best;
  }
  stepWalk(u, dir) {
    // 每次走 1 像素；返回是否走成
    const nx = u.x + dir; if (nx < 12 || nx > this.W - 12) return false;
    if (this.T.at(nx + dir * 9, u.y - 26) || this.T.at(nx + dir * 7, u.y - 12)) return false;
    const y = this.footY(nx, u.y);
    if (y === -1) return false;
    u.x = nx;
    if (y === null) { u.grounded = false; u.vx = dir * 40; u.vy = 0; } else u.y = y;
    return true;
  }
  physics(u) {
    if (!u.alive) return;
    if (u.grounded) {
      const y = this.footY(u.x, u.y, CLIMB, 6);
      if (y === null || (y === -1 && !this.T.at(u.x, u.y) && !this.T.at(u.x - 5, u.y) && !this.T.at(u.x + 5, u.y))) { u.grounded = false; u.vx = 0; u.vy = 0; } else if (y !== -1 && y !== u.y) { u.y = y; this.settleTilt(u); }
      return;
    }
    u.vy = Math.min(u.vy + G * 1.5 * DT, 900);
    if (u.vx) {
      const sx = u.vx * DT, n = Math.max(1, Math.ceil(Math.abs(sx))), d = sx / n;
      for (let i = 0; i < n; i++) {
        if (this.T.at(u.x + d + (d > 0 ? 9 : -9), u.y - 14) || this.T.at(u.x + d + (d > 0 ? 9 : -9), u.y - 34)) { u.vx *= -0.25; break; }
        u.x += d;
      }
      u.x = clamp(u.x, -60, this.W + 60);
    }
    const ny = u.y + u.vy * DT;
    if (u.vy > 0) {
      for (let y = Math.floor(u.y); y <= ny; y++) {
        if (this.T.at(u.x, y) || this.T.at(u.x - 5, y) || this.T.at(u.x + 5, y)) {
          u.y = y; const v = u.vy; u.vx = 0; u.vy = 0; u.grounded = true; u.x = Math.floor(u.x); this.settleTilt(u); this.emit({ t: 'land', u, v }); return;
        }
      }
    } else if (this.T.at(u.x, ny - 62)) u.vy = 0;
    u.y = ny;
    if (u.y > this.sea + 26) this.die(u, 'sea');
  }

  // ───────────────────────── 主循环
  tick() {
    this.time++;
    for (const u of this.units) if (u !== this.puppet) this.physics(u); // puppet：联机时别人正在操作的单位，位置听对方的
    for (const b of this.boxes) this.boxTick(b);
    this.boxes = this.boxes.filter((b) => !b.gone);
    const a = this.active;
    switch (this.phase) {
      case 'ready': if (--this.timer <= 0) this.nextTurn(); break;
      case 'turn': if (--this.timer <= 0) { this.phase = 'aim'; this.emit({ t: 'go', u: a }); } break;
      case 'skip': if (--this.timer <= 0) this.toSettle(20); break;
      case 'aim': {
        if (!a.alive) { this.record({ dead: 1 }); this.toSettle(50); break; }
        if (this.moveDir && a.grounded && !this.charging) this.walkTick(a); else if (a.walk) a.walk = 0;
        if (this.charging) {
          this.power += CHARGE * this.chargeDir;
          if (this.power >= 100) { this.power = 100; this.chargeDir = -1; } else if (this.power <= 0) { this.power = 0; this.chargeDir = 1; }
        }
        if (this.cfg.turnTime && !this.paused) {
          this.timeLeft = Math.max(0, this.timeLeft - DT);
          if (this.timeLeft <= 0 && !this.remote) { if (this.charging) this.release(); else this.pass(true); }
        }
        break;
      }
      case 'fire': {
        for (let i = 0; i < this.sched.length; i++) { const s = this.sched[i]; if (--s.at <= 0) { this.sched.splice(i--, 1); s.fn(); } }
        for (const p of this.projs.slice()) this.projTick(p);
        this.projs = this.projs.filter((p) => !p.dead);
        if (!this.sched.length && !this.projs.length) this.toSettle(48);
        break;
      }
      case 'settle':
        if (this.settleAge < 600 && this.units.some((u) => u.alive && !u.grounded)) { this.settleAge++; this.timer = Math.max(this.timer, 16); break; }
        if (--this.timer <= 0 && !this.checkOver()) this.nextTurn();
        break;
    }
  }
  toSettle(n) { this.phase = 'settle'; this.timer = n; this.settleAge = 0; this.charging = false; this.moveDir = 0; if (this.active) this.active.walk = 0; }

  // 一方的人全走光了：直接判胜负
  forfeit(team) { if (this.phase === 'over') return; this.projs = []; this.sched = []; this.phase = 'over'; this.winner = team ? 0 : 1; this.emit({ t: 'over', winner: this.winner, forfeit: 1 }); }
  checkOver() {
    const a = this.alive(0).length, b = this.alive(1).length;
    if (a && b) return false;
    this.phase = 'over'; this.winner = a ? 0 : b ? 1 : -1; this.emit({ t: 'over', winner: this.winner }); return true;
  }

  nextTurn() {
    const live = this.alive(); if (!live.length) return this.checkOver();
    let u = null;
    for (const v of live) if (!u || v.delay < u.delay - 0.001 || (Math.abs(v.delay - u.delay) <= 0.001 && v.team !== this.lastTeam && u.team === this.lastTeam)) u = v;
    const base = u.delay; for (const v of this.units) v.delay -= base;
    this.active = u; this.puppet = null; this.remote = false; this.lastTeam = u.team; this.turn++; u.turns++;
    for (const v of live) if (v.grounded) this.settleTilt(v); // 脚下地形可能被炸过，统一重算站姿
    const wm = this.cfg.windMax || 0, r = this.rng(), s = this.rng() < 0.5 ? -1 : 1;
    this.wind = Math.round(s * wm * (0.15 + 0.85 * r) * 10) / 10 || 0;
    u.steam = u.steamMax; u.buff = newBuff(); u.shield = u.shield && u.shieldTurn < this.turn - 40 ? 0 : u.shield;
    this.power = 0; this.charging = false; this.moveDir = 0; this.ops = []; this.extraDelay = 0; this.timeLeft = this.cfg.turnTime || 0;
    this.emit({ t: 'turn', u, wind: this.wind, n: this.turn });
    if (this.turn > 1 && this.turn % 5 === 0 && !this.cfg.noBox) this.dropBox();
    if (u.burn) {
      const d = Math.max(1, Math.round(u.burn.v * u.maxHp)); if (--u.burn.n <= 0) u.burn = null;
      this.hurt(u, d, { burn: 1 }); if (!u.alive) return this.toSettle(50);
    }
    // 拖得太久蒸汽会散：保证每局都能打完
    if (this.turn > 48) { this.emit({ t: 'cold', u }); this.hurt(u, u.maxHp * 0.08, { burn: 1 }); if (!u.alive) return this.toSettle(50); }
    this.addHeat(u, 10);
    if (u.frozen) { u.frozen = 0; u.delay += 70; this.phase = 'skip'; this.timer = 60; this.emit({ t: 'thaw', u }); return; }
    this.phase = 'turn'; this.timer = 46;
  }

  // 预测出手顺序（UI 用）
  order(n = 6) {
    const q = this.alive().map((u) => ({ u, d: u.delay + (u === this.active && (this.phase === 'turn' || this.phase === 'aim') ? this.delayOf(u, 0) : 0) })), out = [];
    if (this.active?.alive) out.push(this.active);
    while (out.length < n && q.length) { let m = q[0]; for (const e of q) if (e.d < m.d) m = e; out.push(m.u); m.d += this.delayOf(m.u, 0); }
    return out;
  }
  delayOf(u, extra) { return (WEAPONS[u.weapon].delay + extra) * (1.5 - u.agi / 100); }

  // ───────────────────────── 指令
  canAct() { return this.phase === 'aim' && this.active?.alive && !this.charging; }
  setMove(d) { if (d && !this.canAct()) d = 0; this.moveDir = d; }
  walkTick(u) {
    const d = this.moveDir; if (u.face !== d) { u.face = d; }
    if (u.boss) return;
    let moved = false; this.walkAcc = (this.walkAcc || 0) + WALK;
    while (this.walkAcc >= 1) {
      this.walkAcc -= 1; if (u.steam < STEAM_PER_PX || !u.grounded) { if (u.grounded) this.emit({ t: 'nosteam', u }); break; }
      if (!this.stepWalk(u, d)) break; u.steam = Math.max(0, u.steam - STEAM_PER_PX); moved = true;
    }
    if (moved) { u.walk += 0.26; if (u.grounded) this.settleTilt(u); this.pickup(u); } else u.walk = 0;
  }
  turnFace(d) { if (this.canAct()) this.active.face = d; }
  aimBy(d) { const u = this.active; if (this.phase !== 'aim' || !u || this.charging) return; const w = WEAPONS[u.weapon], a = clamp(Math.round(u.aim) + d, w.min, w.max); if (a !== u.aim) { u.aim = a; this.emit({ t: 'aim', u }); } }
  worldAngle(u = this.active) { return Math.round((u.aim * DEG - u.tilt * u.face) / DEG); }

  canItem(id) {
    const u = this.active; if (!this.canAct()) return false;
    const it = u.items.find((i) => i.id === id), b = u.buff; if (!it || it.left <= 0 || u.steam < ITEMS[id].cost) return false;
    if (b.umbrella) return id === 'tea' || id === 'lid' || id === 'fan';
    if (b.ult && (id === 'triple' || id === 'encore' || id === 'umbrella')) return false;
    if (id === 'umbrella') return !(b.triple || b.encore || b.oil || b.freeze || b.homing);
    if (id === 'triple') return !b.triple; if (id === 'encore') return b.encore < 2; if (id === 'oil') return b.oil < 2;
    if (id === 'yeast') return b.r === 1; if (id === 'ice') return !b.freeze; if (id === 'scent') return !b.homing;
    if (id === 'tea') return u.hp < u.maxHp; if (id === 'lid') return !u.shield; if (id === 'fan') return this.wind !== 0;
    return true;
  }
  useItem(id) {
    if (!this.canItem(id)) return false;
    const u = this.active, it = u.items.find((i) => i.id === id), b = u.buff;
    it.left--; u.steam -= ITEMS[id].cost; this.extraDelay = (this.extraDelay || 0) + ITEMS[id].delay;
    if (id === 'encore') b.encore++; else if (id === 'triple') b.triple = 1; else if (id === 'oil') { b.oil++; b.dmg += 0.35; } else if (id === 'yeast') b.r = 1.35;
    else if (id === 'fan') { this.wind = -this.wind; this.emit({ t: 'wind', wind: this.wind, fan: 1 }); } else if (id === 'umbrella') b.umbrella = 1;
    else if (id === 'tea') this.heal(u, Math.round(u.maxHp * 0.25)); else if (id === 'lid') { u.shield = 1; u.shieldTurn = this.turn; } else if (id === 'ice') b.freeze = 1; else if (id === 'scent') b.homing = 1;
    this.ops.push(['i', id]); this.emit({ t: 'item', u, id }); return true;
  }
  canUlt() { const u = this.active; return this.canAct() && !u.boss && u.heat >= 100 && !u.buff.ult && !u.buff.umbrella && !u.buff.triple && !u.buff.encore; }
  useUlt() { if (!this.canUlt()) return false; const u = this.active; u.heat = 0; u.buff.ult = 1; this.ops.push(['u']); this.emit({ t: 'ult', u }); return true; }

  startCharge() { if (!this.canAct() || !this.active.grounded) return false; this.charging = true; this.power = 0; this.chargeDir = 1; this.moveDir = 0; this.active.walk = 0; this.emit({ t: 'charge', u: this.active }); return true; }
  release() { if (!this.charging) return false; this.charging = false; return this.fire(Math.max(4, this.power)); }

  pass(timeout) {
    if (this.phase !== 'aim') return false; const u = this.active;
    this.charging = false; u.delay += this.delayOf(u, this.extraDelay || 0) * 0.6; this.extraDelay = 0;
    this.record({ pass: timeout ? 2 : 1 }); this.settleBoxes(); this.emit({ t: 'pass', u, timeout }); this.toSettle(24); return true;
  }

  fire(power) {
    if (this.phase !== 'aim') return false;
    const u = this.active, b = u.buff, w = WEAPONS[u.weapon]; power = clamp(round1(power), 1, 100);
    this.charging = false; this.moveDir = 0; u.walk = 0; this.power = power; u.lastPower = power; u.lastAim = u.aim;
    this.record({ p: power }); this.settleBoxes();
    u.delay += this.delayOf(u, (this.extraDelay || 0) + (b.umbrella ? -30 : 0)); this.extraDelay = 0;
    this.phase = 'fire'; this.sched = []; u.stat.shots++;
    const n = b.umbrella ? 1 : 1 + b.encore;
    if (b.ult && u.weapon === 'tea') this.sched.push({ at: 4, fn: () => { for (const v of this.alive(u.team)) this.heal(v, Math.round(v.maxHp * 0.25)); } });
    for (let i = 0; i < n; i++) this.sched.push({ at: 14 + i * 34, fn: () => { if (u.alive) this.launch(u, power, i); } });
    return true;
  }

  // 行动记录：本回合用了什么、站在哪、怎么开的炮。联机双方只交换这份记录，各自重演
  record(o) { const u = this.active; this.emit({ t: 'act', u, act: { k: this.turn, u: u.uid, x: u.x, y: u.y, f: u.face, a: u.aim, ops: this.ops, ...o } }); this.ops = []; }
  replay(r) {
    const u = this.active; if (this.phase !== 'aim' || !u || r.u !== u.uid || r.k !== this.turn) return false; this.puppet = null; this.charging = false; this.moveDir = 0; u.walk = 0;
    for (const [k, v] of r.ops || []) { u.steam = 999; if (k === 'i') this.useItem(v); else if (k === 'u') this.useUlt(); else if (k === 'b') { const b = this.boxes.find((q) => q.id === v); if (b) this.openBox(b, u); } } u.steam = u.steamMax;
    this.ops = r.ops || []; u.x = r.x; u.y = r.y; u.vx = u.vy = 0; u.face = r.f; const w = WEAPONS[u.weapon]; u.aim = clamp(Math.round(r.a), w.min, w.max);
    if (r.dead) { this.die(u, 'sea'); return true; } u.grounded = true; this.settleTilt(u); return r.pass ? this.pass(r.pass > 1) : this.fire(r.p);
  }

  // 头目技能
  bossSkill(id) {
    if (this.phase !== 'aim') return false; const u = this.active; this.phase = 'fire'; this.sched = [];
    u.delay += this.delayOf(u, 0); this.emit({ t: 'skill', u, id });
    if (id === 'vent') this.sched.push({ at: 46, fn: () => {
      this.emit({ t: 'vent', u, r: 340 });
      for (const v of this.foes(u)) { const dx = v.x - u.x, d = len(dx, v.y - u.y); if (d < 340) { this.hurt(v, Math.round(150 * u.atk / 100 * (1 - d / 680)), { by: u }); this.push(v, (dx < 0 ? -1 : 1) * 430, -380); } }
    } });
    else if (id === 'ding') this.sched.push({ at: 50, fn: () => { u.super = 1; this.heal(u, Math.round(u.maxHp * 0.04)); this.emit({ t: 'ding', u }); } });
    else if (id === 'hail') {
      const xs = []; for (const v of this.foes(u)) for (let i = 0; i < 3; i++) xs.push(v.x + this.rng.range(-95, 95)); for (let i = 0; i < 3; i++) xs.push(this.rng.range(100, this.W * 0.55));
      xs.forEach((x, i) => this.sched.push({ at: 50 + i * 9, fn: () => this.drop(u, x, { art: 'ice', dmg: 0.42, r: 46, freezeP: 0.12 }) }));
    } else if (id === 'summon') this.sched.push({ at: 50, fn: () => {
      for (const dx of [-250, 230]) { const x = clamp(u.x + dx, 60, this.W - 60); const v = this.addUnit({ kind: 'foe', id: 'frost', team: u.team, ctrl: 'ai', ai: Math.max(1, u.ai - 1), lv: u.lv, hpMul: 0.7 }, x); v.delay = 60 + (dx > 0 ? 20 : 0); this.emit({ t: 'spawn', u: v }); }
    } });
    return true;
  }

  // ───────────────────────── 炮弹
  muzzle(u, aim = u.aim, face = u.face) {
    const a = aim * DEG, [px, py] = pivotAt(a), ct = dcos(u.tilt), st = dsin(u.tilt), th = a - u.tilt * face;
    const dx = face * dcos(th), dy = -dsin(th), bx = u.x + face * px * ct - py * st, by = u.y + face * px * st + py * ct;
    let L = u.boss ? 0 : 40, x = bx + dx * L, y = by + dy * L;
    if (u.boss) { x = u.x + dx * (u.hr + 6); y = u.y - u.hy + dy * (u.hr + 6); }
    while (L > 0 && this.T.at(x, y)) { L -= 8; x = bx + dx * L; y = by + dy * L; }
    if (this.T.at(x, y)) { x = u.x; y = u.y - u.hy; }
    return { x, y, dx, dy };
  }
  makeProj(u, m, v, o = {}) {
    const w = WEAPONS[u.weapon];
    return { id: ++this.pid, u, team: u.team, x: m.x, y: m.y, px: m.x, py: m.y, vx: m.dx * v, vy: m.dy * v, kind: w.kind, art: w.proj, r: w.r, dmg: w.dmg * u.atk / 100, crit: u.crit,
      grav: 1, wind: w.wind * u.windMul, back: (w.back || 0) * (m.dx < 0 ? 1 : -1), bounces: w.bounces || 0, pierce: w.pierce || 0, direct: w.direct || 1.12, heal: w.heal || 0, knock: w.knock || 0,
      freezeP: w.freezeP || 0, burn: w.burn || 0, burnN: 2, age: 0, scale: 1, rolling: 0, left: false, ...o };
  }
  launch(u, power, i) {
    const w = WEAPONS[u.weapon], b = u.buff, v = VMAX * w.spd * power / 100; let list;
    const sup = u.super; if (sup) u.super = 0;
    const base = { dmg: w.dmg * u.atk / 100 * b.dmg * [1, 0.78, 0.66][b.encore] * (sup ? 1.35 : 1), r: w.r * b.r, homing: b.homing, freezeP: b.freeze ? 1 : w.freezeP || 0 };
    const mk = (deg, o) => { const a = u.aim; u.aim = a + deg; const m = this.muzzle(u); u.aim = a; return this.makeProj(u, m, v, { ...base, ...o }); };
    if (b.umbrella) list = [mk(0, { kind: 'normal', art: 'umbrella', umbrella: 1, dmg: 0, r: 0, knock: 0, homing: 0, wind: 0.7 * u.windMul, grav: 0.9 })];
    else if (b.ult) list = this.ultProj(u, mk, base);
    else if (b.triple || sup) list = [-7, 0, 7].map((d) => mk(d, { dmg: base.dmg * (sup ? 0.8 : 0.55), scale: 0.86 }));
    else list = [mk(0, {})];
    this.projs.push(...list); this.emit({ t: 'fire', u, i, ps: list, power, ult: b.ult });
  }
  ultProj(u, mk, base) {
    const D = base.dmg, R = base.r;
    switch (u.weapon) {
      case 'steamer': return [mk(0, { ult: 'rain', scale: 1.5, dmg: D * 0.8 })];
      case 'chili': return [mk(0, { ult: 'hot', scale: 2.1, dmg: D * 1.8, r: R * 1.9, burn: 0.07 })];
      case 'sling': return [mk(0, { ult: 'bloom', scale: 1.5, dmg: D * 0.95, bounces: 0 })];
      case 'stick': return [mk(0, { ult: 'spear', scale: 1.5, dmg: D * 1.45, r: R * 1.25, grav: 0.14, pierce: 210, wind: 0.1 })];
      case 'lid': return [[-11, 210], [0, 310], [11, 420]].map(([d, k]) => { const p = mk(d, { ult: 'ring', scale: 1.1, dmg: D * 0.78 }); p.back = k * Math.sign(p.back || -u.face); return p; });
      case 'tea': return [mk(0, { ult: 'pour', scale: 1.9, dmg: D * 1.45, r: R * 1.4 })];
      case 'durian': return [mk(0, { ult: 'spike', scale: 1.5, dmg: D * 1.3, r: R * 1.2 })];
      case 'pin': return [mk(0, { ult: 'mill', scale: 1.4, dmg: D * 1.1 })];
    }
    return [mk(0, { dmg: D * 1.8, r: R * 1.5, scale: 1.6 })];
  }
  // 从天上掉下来的
  drop(u, x, o) {
    const p = this.makeProj(u, { x, y: -60, dx: 0, dy: 1 }, 260, { kind: 'normal', wind: 0, back: 0, left: true, child: 1, sky: 1, ...o, dmg: WEAPONS[u.weapon].dmg * u.atk / 100 * o.dmg });
    this.projs.push(p); return p;
  }

  // 推进一帧；返回 null 继续飞，或 {x,y,hit?,out?}。dry=true 供 AI 预演，不改动世界
  advance(p, dry) {
    const N = dry ? 3 : 6, h = DT / N; p.px = p.x; p.py = p.y; p.age += DT;
    if (p.rolling) return this.roll(p, dry);
    if (p.homing && p.age > 0.22) {
      let t = null, bd = 300 * 300;
      for (const v of this.units) if (v.alive && v.team !== p.team) { const dx = v.x - p.x, dy = v.y - v.hy - p.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; t = v; } }
      if (t) {
        const dx = t.x - p.x, dy = t.y - t.hy - p.y, l = len(dx, dy) || 1, sp = Math.max(430, len(p.vx, p.vy)), k = 0.13;
        let nx = p.vx / sp * (1 - k) + dx / l * k, ny = p.vy / sp * (1 - k) + dy / l * k; const nl = len(nx, ny) || 1; p.vx = nx / nl * sp; p.vy = ny / nl * sp - G * DT * 0.9; p.locked = 1;
      }
    }
    for (let i = 0; i < N; i++) {
      p.vx += (this.wind * WINDK * p.wind + p.back) * h; p.vy += G * p.grav * h;
      const ox = p.x, oy = p.y; p.x += p.vx * h; p.y += p.vy * h;
      for (const v of this.units) {
        if (!v.alive || (v.team === p.team && v !== p.u) || p.umbrella) continue;
        if (v === p.u && (!p.left || p.age < 0.4 || p.child)) continue;
        const dx = p.x - v.x, dy = p.y - (v.y - v.hy), rr = v.hr + 7 * p.scale; if (dx * dx + dy * dy < rr * rr) return { x: p.x, y: p.y, hit: v };
      }
      if (!p.left) { const dx = p.x - p.u.x, dy = p.y - (p.u.y - p.u.hy); if (dx * dx + dy * dy > 4900) p.left = true; }
      if (!dry) for (const b of this.boxes) if (!b.gone && !p.umbrella) { const dx = p.x - b.x, dy = p.y - b.y + 16; if (dx * dx + dy * dy < 900) this.openBox(b, p.u); }
      const c = this.T.at(p.x, p.y);
      if (c) {
        // 贴近敌人时不再弹开/钻深，直接引爆
        if ((p.pierce > 0 || p.kind === 'bounce') && !p.child && this.nearFoe(p, p.r * 0.72)) return { x: p.x, y: p.y };
        if (p.pierce > 0 && c === 1) { p.pierce -= len(p.vx, p.vy) * h; p.inside = 1; if (!dry && (p.bore = (p.bore || 0) + 1) % 2 === 0) { this.T.carve(p.x, p.y, 8 * p.scale); this.emit({ t: 'bore', x: p.x, y: p.y, r: 8 * p.scale }); } continue; }
        if (p.kind === 'bounce' && p.bounces > 0) {
          const [nx, ny] = this.T.normal(p.x, p.y), d = p.vx * nx + p.vy * ny;
          if (d < 0) { p.vx = (p.vx - 1.62 * d * nx) * 0.9; p.vy = (p.vy - 1.62 * d * ny) * 0.9; }
          p.x = ox; p.y = oy; p.bounces--; p.dmg *= 1.12; if (!dry) this.emit({ t: 'bounce', x: p.x, y: p.y, p }); continue;
        }
        if (p.kind === 'roll') {
          let y = Math.floor(p.y); while (this.T.at(p.x, y - 1) && p.y - y < 40) y--;
          if (this.T.at(p.x, y - 1)) return { x: p.x, y: p.y };
          const [nx, ny] = this.T.normal(p.x, p.y), tx = ny < -0.05 ? -ny : 1, ty = ny < -0.05 ? nx : 0;
          p.y = y; const s = clamp((p.vx * tx + p.vy * ty) * 0.74, -440, 440); p.rolling = 1; p.rv = s; p.rt = 0; p.pop = 0; if (!dry) this.emit({ t: 'bounce', x: p.x, y: p.y, p }); return null;
        }
        return { x: p.x, y: p.y };
      }
    }
    if (p.x < -420 || p.x > this.W + 420 || p.y > this.sea + 8) return { x: p.x, y: p.y, out: 1 };
    if (p.age > 14) return { x: p.x, y: p.y };
    return null;
  }
  nearFoe(p, d) { for (const v of this.units) if (v.alive && v.team !== p.team) { const dx = v.x - p.x, dy = v.y - v.hy - p.y, q = d + v.hr * 0.72; if (dx * dx + dy * dy < q * q) return true; } return false; }
  roll(p, dry) {
    p.rt += DT; const d = p.rv < 0 ? -1 : 1; let n = Math.abs(p.rv) * DT + (p.ra || 0);
    p.ra = n - Math.floor(n); n = Math.floor(n);
    for (let i = 0; i < n && p.rv * d > 0; i++) {
      const y = this.T.foot(p.x + d, p.y, 7, 9);
      if (y === -1) return { x: p.x, y: p.y - 8 };
      p.x += d;
      if (y === null) { p.rolling = 0; p.vx = p.rv; p.vy = 0; p.y -= 2; return null; }
      const e = p.rv * p.rv + 620 * (y - p.y); p.rv = e > 0 ? d * Math.sqrt(e) : -d * 24; p.y = y;
      for (const v of this.units) if (v.alive && v.team !== p.team) { const dx = p.x - v.x, dy = p.y - 12 - (v.y - v.hy), rr = v.hr + 10; if (dx * dx + dy * dy < rr * rr) return { x: p.x, y: p.y - 10, hit: v }; }
    }
    p.rv *= 0.992;
    if (p.ult === 'mill' && !dry && p.rt * 60 > (p.pop + 1) * 17) { p.pop++; this.explode({ ...p, dmg: p.dmg * 0.27, r: 44, ult: 0, knock: 0 }, p.x, p.y - 2, null, 1); p.y = Math.max(p.y, this.T.surface(p.x, p.y - 4)); if (p.y < 0 || p.y > this.H) return { x: p.x, y: this.sea + 20, out: 1 }; }
    if (p.x < 4 || p.x > this.W - 4) return { x: p.x, y: p.y, out: 1 };
    if (p.rt > (p.ult === 'mill' ? 2.6 : 2.3) || Math.abs(p.rv) < 14) return { x: p.x, y: p.y - 6 };
    return null;
  }
  projTick(p) {
    const r = this.advance(p, false); if (!r) return;
    p.dead = true;
    if (p.umbrella) { if (!r.out) this.teleport(p.u, r.x, r.y); else this.emit({ t: 'splash', x: r.x, y: this.sea, p }); return; }
    if (r.out) { if (r.x > 0 && r.x < this.W) this.emit({ t: 'splash', x: r.x, y: this.sea, p }); this.emit({ t: 'miss', p }); return; }
    this.explode(p, r.x, r.y, r.hit);
    const u = p.u, D = p.dmg;
    if (p.ult === 'rain') { const off = [-20, 48, -78, 14, 92, -50]; off.forEach((dx, i) => this.sched.push({ at: 26 + i * 9, fn: () => { const q = this.drop(u, r.x + dx, { dmg: 0.42, r: 48 }); q.y = Math.min(r.y - 640, -60); } })); }
    else if (p.ult === 'bloom') { for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.36, s = 300 + (i % 2) * 90; this.projs.push(this.makeProj(u, { x: r.x, y: r.y - 14, dx: dcos(a), dy: dsin(a) }, s, { dmg: D * 0.36, r: 42, bounces: 1, scale: 0.72, left: true, child: 1, wind: 0.4 })); } }
    else if (p.ult === 'spike') { for (let i = 0; i < 10; i++) { const a = -Math.PI + (i + 0.5) / 10 * Math.PI; this.projs.push(this.makeProj(u, { x: r.x, y: r.y - 18, dx: dcos(a), dy: dsin(a) }, 470, { art: 'needle', kind: 'normal', dmg: D * 0.22, r: 30, knock: 0, grav: 0.8, wind: 0, left: true, child: 1 })); } }
  }

  explode(p, x, y, hit, small) {
    const r = p.r; this.T.carve(x, y, r * 0.86);
    this.emit({ t: 'boom', x, y, r, art: p.art, ult: p.ult, small, hit: !!hit });
    const fury = 1 + Math.max(0, this.turn - 36) * 0.05; let any = false;
    for (const v of this.units.slice()) {
      if (!v.alive) continue; const dx = v.x - x, dy = v.y - v.hy - y, d = Math.max(0, len(dx, dy) - v.hr * 0.72);
      if (v.team === p.team && v !== p.u) { if (p.heal && d < r) this.heal(v, Math.round(v.maxHp * p.heal)); continue; }
      if (v === p.u && p.heal) { if (d < r) this.heal(v, Math.round(v.maxHp * p.heal)); continue; }
      if (v !== hit && d >= r) continue;
      let k = v === hit ? 1 : d <= r * 0.2 ? 1 : 1 - 0.62 * (d - r * 0.2) / (r * 0.8);
      if (v === hit) k *= p.direct; if (v === p.u) k *= 0.45;
      const crit = this.rng() < p.crit, val = p.dmg * k * v.armor * fury * (0.95 + 0.1 * this.rng()) * (crit ? 1.5 : 1);
      this.hurt(v, val, { by: p.u, crit, x, y }); any ||= v !== p.u;
      if (!v.alive) continue;
      if (p.knock && !v.heavy) this.push(v, (dx < 0 ? -1 : 1) * p.knock * (0.5 + 0.5 * k), -p.knock * 0.8);
      if (p.freezeP && v !== p.u && !v.boss && this.rng() < p.freezeP) { v.frozen = 1; this.emit({ t: 'freeze', u: v }); }
      if (p.burn && v !== p.u) { v.burn = { n: p.burnN, v: p.burn * (v.boss ? 0.4 : 1) }; this.emit({ t: 'burn', u: v }); }
    }
    if (any && !p.counted) { p.counted = 1; if (!p.child) p.u.stat.hits++; }
    for (const b of this.boxes) if (!b.gone && len(b.x - x, b.y - 14 - y) < r + 10) this.openBox(b, p.u);
  }
  push(v, vx, vy) { if (v.heavy) return; v.vx = vx; v.vy = vy; v.grounded = false; v.y -= 3; }
  addHeat(u, n) { const h = u.heat; u.heat = clamp(u.heat + n * u.heatMul, 0, 100); if (h < 100 && u.heat >= 100 && !u.boss) this.emit({ t: 'hot', u }); }
  heal(u, n) { if (!u.alive) return; n = Math.min(n, u.maxHp - u.hp); if (n <= 0) return; u.hp += n; this.emit({ t: 'heal', u, n }); }
  hurt(u, n, o = {}) {
    if (!u.alive) return;
    if (u.shield && !o.burn) { n *= 1 - u.shieldK; u.shield = 0; this.emit({ t: 'block', u }); }
    n = Math.max(1, Math.round(n)); const real = Math.min(n, u.hp); u.hp -= real; u.stat.taken += real; this.addHeat(u, n * 0.05);
    const by = o.by; if (by && by !== u) { by.stat.dmg += real; by.stat.best = Math.max(by.stat.best, n); this.addHeat(by, n * 0.055); }
    this.emit({ t: 'dmg', u, n, crit: o.crit, burn: o.burn, by, x: o.x });
    if (u.hp <= 0) this.die(u, 'hp', by);
  }
  die(u, how, by) {
    if (!u.alive) return; u.alive = false; u.hp = 0;
    const k = by || (how === 'sea' && this.active !== u ? this.active : null); if (k && k.team !== u.team) { k.stat.kills++; }
    this.emit({ t: 'die', u, how, by: k });
  }
  teleport(u, x, y) {
    y = Math.floor(y); x = clamp(Math.floor(x), 14, this.W - 14);
    for (let i = 0; i < 90 && (this.T.at(x, y) || this.T.at(x, y - 20)); i++) y--;
    const ox = u.x, oy = u.y; u.x = x; u.y = y; u.vx = u.vy = 0; u.grounded = false; this.emit({ t: 'tele', u, ox, oy });
  }

  // ───────────────────────── 外卖箱
  dropBox() {
    for (let i = 0; i < 12; i++) {
      const x = Math.floor(this.rng.range(140, this.W - 140)); if (this.T.surface(x, 0) < 0 || this.units.some((u) => u.alive && Math.abs(u.x - x) < 90)) continue;
      const b = { id: ++this.bid, x, y: -40, vy: 210, grounded: false, kind: this.rng.pick(['heal', 'heat', 'heat', 'item', 'item', 'shield']) }; this.boxes.push(b); this.emit({ t: 'boxdrop', b }); return;
    }
  }
  boxTick(b) {
    if (b.grounded) { if (!this.T.at(b.x, b.y) && !this.T.at(b.x - 8, b.y) && !this.T.at(b.x + 8, b.y)) { b.grounded = false; b.vy = 0; b.free = 1; } return; }
    if (b.free) b.vy = Math.min(b.vy + G * DT, 700);
    const n = Math.ceil(b.vy * DT); for (let i = 0; i < n; i++) { if (this.T.at(b.x, b.y) || this.T.at(b.x - 8, b.y) || this.T.at(b.x + 8, b.y)) { b.grounded = true; b.free = 1; return; } b.y++; }
    if (b.y > this.sea + 20) b.gone = true;
  }
  // 开炮前让还在飘的箱子直接落地：各端帧数不同也不会产生分歧
  settleBoxes() { for (const b of this.boxes) { if (b.grounded || b.gone) continue; b.from = b.y; while (!this.T.at(b.x, b.y) && !this.T.at(b.x - 8, b.y) && !this.T.at(b.x + 8, b.y)) if (++b.y > this.sea + 20) { b.gone = true; break; } b.grounded = true; b.free = 1; } this.boxes = this.boxes.filter((b) => !b.gone); }
  pickup(u) { for (const b of this.boxes) if (!b.gone && Math.abs(b.x - u.x) < 28 && Math.abs(b.y - u.y) < 40) { this.ops.push(['b', b.id]); this.openBox(b, u); } }
  openBox(b, u) {
    if (b.gone) return; b.gone = true; let what = b.kind;
    if (what === 'item' && !u.items.length) what = 'heat';
    this.emit({ t: 'box', b, u, what });
    if (what === 'heal') this.heal(u, Math.round(u.maxHp * 0.22)); else if (what === 'heat') this.addHeat(u, 45 / u.heatMul); else if (what === 'shield') { u.shield = 1; u.shieldTurn = this.turn; }
    else { const it = this.rng.pick(u.items); it.left++; if (this.phase === 'aim') u.steam = Math.min(u.steamMax, u.steam + 30); }
  }

  drain() { const e = this.events; this.events = []; return e; }
  digest() { return this.units.map((u) => [Math.round(u.x), Math.round(u.y), u.hp, Math.round(u.heat)].join(',')).join('|') + '#' + this.T.hashCode() + '#' + this.wind; }
}
