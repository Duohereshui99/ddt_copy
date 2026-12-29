// 电脑对手：预演弹道 → 选最优仰角/力度 → 按难度加误差 → 像人一样走位、转炮、蓄力。
import { clamp, len, makeRng } from '../core/dmath.js';
import { WEAPONS, ITEMS } from './data.js';
import { VMAX } from './battle.js';

const SIG_P = [0, 8.5, 5.4, 3.2, 1.7, 0.7], SIG_A = [0, 4, 2.6, 1.6, 0.8, 0.3], LEARN = [1, 0.8, 0.72, 0.62, 0.5, 0.4];
const gauss = (r) => (r() + r() + r() + r() - 2) * 1.22;

// 预演一发，返回落点
export function trace(b, u, face, aim, power, keep) {
  const w = WEAPONS[u.weapon], f0 = u.face; u.face = face;
  const m = b.muzzle(u, aim, face), p = b.makeProj(u, m, VMAX * w.spd * power / 100, u.buff.umbrella ? { kind: 'normal', umbrella: 1, wind: 0.7 * u.windMul, grav: 0.9 } : { homing: u.buff.homing });
  if (u.buff.ult && u.weapon === 'stick') { p.grav = 0.14; p.pierce = 210; p.wind = 0.1; }
  u.face = f0; const path = keep ? [] : null; let r = null;
  for (let i = 0; i < 620 && !r; i++) { r = b.advance(p, true); if (path && i % 2 === 0) path.push(p.x, p.y); }
  r ||= { x: p.x, y: p.y, out: 1 }; r.path = path; return r;
}

function score(b, u, r) {
  if (r.out) return -900;
  const w = WEAPONS[u.weapon], R = w.r * u.buff.r; let s = 0, near = 1e9;
  for (const v of b.units) {
    if (!v.alive) continue; const dx = v.x - r.x, dy = v.y - v.hy - r.y, raw = len(dx, dy), d = Math.max(0, raw - v.hr * 0.72);
    if (v.team === u.team) { if (v === u && d < R && !w.heal) s -= 130 * (1 - d / R); if (w.heal && d < R && v.hp < v.maxHp * 0.7) s += 40; continue; }
    near = Math.min(near, raw); if (r.hit !== v && d >= R) continue;
    const k = r.hit === v ? w.direct || 1.12 : 1 - 0.62 * clamp((d - R * 0.2) / (R * 0.8), 0, 1), dmg = w.dmg * u.atk / 100 * k;
    s += Math.min(dmg, v.hp) + (dmg >= v.hp ? 160 : 0) + (1 - v.hp / v.maxHp) * 40;
  }
  return s > 0 ? s : s - near * 0.12;
}

function search(b, u, coarse) {
  const w = WEAPONS[u.weapon], best = []; const da = coarse ? 9 : 5, dp = coarse ? 9 : 6;
  const push = (o) => { best.push(o); best.sort((x, y) => y.s - x.s); if (best.length > 5) best.pop(); };
  const dirs = [-1, 1].filter((f) => b.foes(u).some((v) => (v.x - u.x) * f > -140));
  for (const f of dirs) for (let a = w.min; a <= w.max; a += da) for (let p = 22; p <= 100; p += dp) { const r = trace(b, u, f, a, p); push({ f, a, p, s: score(b, u, r), r }); }
  if (!coarse) for (const c of best.slice(0, 3)) for (const [xa, xp] of [[0, -3], [0, 3], [-2, 0], [2, 0], [0, -1.5], [0, 1.5], [-2, 2], [2, -2]]) {
    const a = clamp(c.a + xa, w.min, w.max), p = clamp(c.p + xp, 5, 100), r = trace(b, u, c.f, a, p); push({ f: c.f, a, p, s: score(b, u, r), r });
  }
  return best[0];
}

// 走 px 像素后的位置（纯推演）
function walkTo(b, u, dir, px) {
  const g = { x: u.x, y: u.y, vx: 0, vy: 0, grounded: true }; let n = 0;
  for (; n < px; n++) { const y = b.footY(g.x + dir, g.y); if (y === null || y === -1 || g.x < 40 || g.x > b.W - 40 || b.T.at(g.x + dir * 9, g.y - 26)) break; g.x += dir; g.y = y; }
  return { x: g.x, y: g.y, n };
}

export function planTurn(b, u, rng) {
  const L = clamp(u.ai, 1, 5), plan = { items: [], move: null }, foes = b.foes(u); if (!foes.length) return { pass: 1, items: [] };
  const has = (id) => { const it = u.items.find((i) => i.id === id); return it && it.left > 0; };
  let steam = u.steam; const use = (id) => { if (has(id) && steam >= ITEMS[id].cost) { steam -= ITEMS[id].cost; plan.items.push(id); return true; } return false; };
  // 头目技能
  if (u.boss && !u.super) {
    const near = foes.filter((v) => len(v.x - u.x, v.y - u.y) < 320).length;
    if (u.skill === 'vent' && near && rng() < 0.7) return { skill: 'vent' };
    if (u.skill === 'ding' && u.turns % 3 === 2) return { skill: 'ding' };
    if (u.skill === 'hail') { if (!u.summoned && u.hp < u.maxHp * 0.55) { u.summoned = 1; return { skill: 'summon' }; } if (u.turns % 3 === 0) return { skill: 'hail' }; }
  }
  if (L >= 2 && u.hp < u.maxHp * 0.42 && rng() < 0.75) use('tea');
  let best = search(b, u, false);
  // 打不着就换个位置
  if (best.s < 60 && !u.boss) {
    const save = [u.x, u.y, u.tilt], maxPx = Math.floor((steam - (L > 2 ? 20 : 0)) / 0.36); let alt = null;
    for (const d of [-1, 1]) for (const px of [70, 150, 230]) {
      if (px > maxPx) continue; const g = walkTo(b, u, d, px); if (g.n < 24) continue;
      u.x = g.x; u.y = g.y; b.settleTilt(u); const c = search(b, u, true); [u.x, u.y, u.tilt] = save;
      if (!alt || c.s - px * 0.05 > alt.s) alt = { s: c.s - px * 0.05, d, px: g.n };
    }
    if (alt && alt.s > best.s + 40) { plan.move = alt; steam -= alt.px * 0.36; plan.redo = 1; }
    else if (best.s < 0 && has('umbrella') && steam >= ITEMS.umbrella.cost) {
      // 用油纸伞换到敌人附近
      u.buff.umbrella = 1; let t = null; const w = WEAPONS[u.weapon];
      for (const f of [-1, 1]) for (let a = Math.max(20, w.min); a <= w.max; a += 8) for (let p = 30; p <= 100; p += 7) { const r = trace(b, u, f, a, p); if (r.out) continue; const d = Math.min(...foes.map((v) => Math.abs(len(v.x - r.x, v.y - r.y) - 330))); if (!t || d < t.d) t = { d, f, a, p }; }
      u.buff.umbrella = 0; if (t) { plan.items.push('umbrella'); return { ...plan, f: t.f, a: Math.round(t.a), p: t.p }; }
    }
  } else if (L >= 3 && !u.boss && rng() < 0.3 && steam > 60) { const d = rng() < 0.5 ? -1 : 1, g = walkTo(b, u, d, 40 + rng() * 50); if (g.n > 20 && Math.abs(g.y - u.y) < 40) { plan.move = { d, px: g.n }; steam -= g.n * 0.36; plan.redo = 1; } }
  plan.think = () => {
    if (plan.redo) best = search(b, u, false);
    const its = [], left = { s: u.steam }; const add = (id) => { if (has(id) && left.s >= ITEMS[id].cost) { left.s -= ITEMS[id].cost; its.push(id); return true; } return false; };
    let ult = false;
    if (best.s > 60) {
      if (u.heat >= 100 && !u.boss) { ult = true; if (L >= 3) add('oil'); }
      else if (L >= 2 && rng() < 0.35 + L * 0.12) { const c = rng(); if (c < 0.4) { add('oil'); if (L > 3) add('oil'); } else if (c < 0.62) add('encore'); else if (c < 0.8) add('triple'); else if (c < 0.9) add('ice'); else add('yeast'); }
    }
    if (L >= 2 && !its.length && u.hp < u.maxHp * 0.6 && rng() < 0.4) add('lid');
    // 误差：同一目标越打越准
    u.focus = (u.focus || 1) * LEARN[L]; if (plan.move) u.focus = Math.min(1, u.focus * 1.7);
    const k = clamp(u.focus / LEARN[L], 0.25, 1), far = 0.7 + Math.min(1, Math.abs(best.r.x - u.x) / 900) * 0.5;
    const w = WEAPONS[u.weapon];
    return { items: its, ult, f: best.f, a: clamp(Math.round(best.a + gauss(rng) * SIG_A[L] * k), w.min, w.max), p: clamp(best.p + gauss(rng) * SIG_P[L] * k * far, 8, 100) };
  };
  return plan;
}

// 把计划按帧演出来
export class AIDriver {
  constructor(b, seed = 7) { this.b = b; this.rng = makeRng(seed); this.reset(); }
  reset() { this.turn = -1; this.step = 0; this.wait = 0; }
  // 返回 true 表示本帧由 AI 控制
  tick() {
    const b = this.b, u = b.active; if (b.phase !== 'aim' || !u?.alive) return;
    if (this.turn !== b.turn) { this.turn = b.turn; this.step = 0; this.wait = 26; this.plan = null; this.age = 0; }
    if (++this.age > 60 * 24) { b.charging ? b.release() : b.pass(); return; }
    if (this.wait > 0) { this.wait--; return; }
    const P = this.plan;
    switch (this.step) {
      case 0: this.plan = planTurn(b, u, this.rng); this.step = 1; this.wait = 8; break;
      case 1: if (P.pass) { b.pass(); break; } if (P.skill) { b.bossSkill(P.skill); break; } this.queue = P.items.slice(); this.step = 2; break;
      case 2: if (this.queue.length) { b.useItem(this.queue.shift()); this.wait = 26; } else { this.step = P.move && !u.buff.umbrella ? 3 : 4; this.px = 0; this.lx = u.x; } break;
      case 3: {
        b.setMove(P.move.d); this.px += Math.abs(u.x - this.lx); const stuck = u.x === this.lx && this.px > 0; this.lx = u.x; this.tryN = (this.tryN || 0) + 1;
        if (this.px >= P.move.px || stuck || this.tryN > 200 || !u.grounded) { b.setMove(0); this.tryN = 0; this.step = 4; this.wait = 12; } break;
      }
      case 4: if (!u.grounded) break; if (P.think && !u.buff.umbrella) { Object.assign(P, P.think()); this.queue = P.items; P.think = null; if (P.ult) { b.turnFace(P.f); b.useUlt(); this.wait = 34; } } this.step = 5; break;
      case 5: if (this.queue?.length) { b.useItem(this.queue.shift()); this.wait = 24; } else { b.turnFace(P.f); this.step = 6; } break;
      case 6: if (u.aim !== P.a) { if (++this.k % 2 === 0) b.aimBy(Math.sign(P.a - u.aim) * Math.min(2, Math.abs(P.a - u.aim))); } else { this.step = 7; this.wait = 10; } break;
      case 7: if (b.startCharge()) this.step = 8; break;
      case 8: if (b.power >= P.p - 0.45 || b.chargeDir < 0) { b.charging = false; b.fire(P.p); this.step = 9; } break;
    }
  }
  k = 0;
}
