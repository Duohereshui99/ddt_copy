// 头一笼的手把手教学，以及前几关的临场提示。
import { h, $ } from './dom.js';
import { trace } from '../game/ai.js';
const coarse = () => matchMedia('(pointer: coarse)').matches;

export class Tutor {
  constructor(s) {
    this.s = s; this.i = 0; this.box = s.hud.tut; this.x0 = null; this.fired = 0; const T = coarse();
    this.steps = [
      { t: T ? '按住 ◀ ▶ 走两步' : '按 ← → 走两步', d: '走路会用掉蒸汽，每回合回满。', at: ['.pad.left', '.pad.right'], ok: (u) => Math.abs(u.x - this.x0) > 26 },
      { t: T ? '按 ▲ ▼ 调仰角，或者直接拖角度盘' : '按 ↑ ↓ 调仰角', d: '调到 45° 到 60° 之间，打得远又稳。', at: ['.dial-c', '.pad.up', '.pad.down'], ok: () => { const a = this.s.b.worldAngle(); return a >= 45 && a <= 60; } },
      { t: T ? '按住"开炮"蓄力，到绿旗松手' : '按住空格蓄力，到绿旗松手', d: '按得越久打得越远；到顶会往回退。', at: ['.fire', '.pow'], goal: 1, ok: () => this.fired > 0 },
    ];
  }
  get u() { const a = this.s.b.active; return a && this.s.me(a) ? a : null; }
  tick() {
    const u = this.u, b = this.s.b; if (!u || b.phase !== 'aim') { this.show(null); return; } if (this.x0 === null) this.x0 = u.x;
    const st = this.steps[this.i]; if (!st) { this.hint(u); return; } if (st.ok(u)) { this.i++; this.s.sfx('up'); return; } if (st.goal) this.goal(u); this.show(st);
  }
  goal(u) { const k = [u.x, u.y, u.aim, u.face, this.s.b.wind].join(); if (k === this.gk) return; this.gk = k; const f = this.s.b.foes(u)[0]; let best = null; if (f) for (let p = 20; p <= 100; p += 1) { const r = trace(this.s.b, u, u.face, u.aim, p), d = r.hit === f ? 0 : Math.hypot(r.x - f.x, r.y - f.y + 34); if (!best || d < best.d) best = { d, p }; } this.s.hud.setGoal(best && best.d < 90 ? best.p : 0); }
  hint(u) {
    const b = this.s.b, T = coarse(); let st = null; if (u.heat >= 100 && !u.buff.ult && b.canUlt()) st = { t: T ? '火候满了，点"大招"' : '火候满了，按 Q 开大招', d: '挨打和打人都会攒火候。', at: ['.ult'] }; else if (this.fired >= 1 && !this.used && u.turns > 1) st = { t: T ? '点一下"浇红油"' : '按 3 浇红油', d: '佐料也用蒸汽。红油让这一炮多三成半伤害。', at: ['.item:nth-child(3)'] };
    if (this.fired < 3) this.goal(u); else this.s.hud.setGoal(0); this.show(st);
  }
  event(e) { if (!this.s.me(e.u || {})) return; if (e.t === 'fire') { this.fired++; this.s.hud.setGoal(0); this.gk = null; } if (e.t === 'item' && e.id === 'oil') this.used = 1; }
  show(st) {
    if (this.cur === st) return; this.cur = st; for (const n of this.s.hud.root.querySelectorAll('.hl')) n.classList.remove('hl'); this.box.classList.toggle('on', !!st); if (!st) return;
    this.box.innerHTML = ''; this.box.append(h('b', null, st.t), h('span', null, st.d)); for (const q of st.at) $(q, this.s.hud.root)?.classList.add('hl');
    const n = $(st.at[0], this.s.hud.root)?.getBoundingClientRect(), r = this.box.getBoundingClientRect(); if (n) { const W = innerWidth, x = Math.max(10, Math.min(W - r.width - 10, n.left + n.width / 2 - r.width / 2)); this.box.style.left = x + 'px'; this.box.style.setProperty('--ax', Math.max(18, Math.min(r.width - 18, n.left + n.width / 2 - x)) + 'px'); }
  }
}
