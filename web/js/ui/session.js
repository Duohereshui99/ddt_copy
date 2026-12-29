// 一局对战：把模拟、画面、HUD、输入、电脑、联机串在一起。
import { Battle } from '../game/battle.js';
import { AIDriver } from '../game/ai.js';
import { BattleView } from '../game/view.js';
import { ITEMS } from '../game/data.js';
import { HUD } from './hud.js';
import { Input } from './input.js';
import { Tutor } from './tutor.js';
import { sfx, playMusic, stopMusic, suspendAudio } from '../core/audio.js';

const SKILL = { vent: ['高压喷汽！', '离他远一点'], ding: ['转盘加热中……', '下一炮会很猛'], hail: ['冰雹来了！', ''], summon: ['冷冻饺，出列！', ''] };

export class Session {
  // o: { cfg, mode:'stage'|'free'|'hotseat'|'practice'|'net', stage, me:(u)=>bool, team, say, net, onEnd, onMenu, settings }
  constructor(app, o) {
    this.app = app; this.o = o; this.me = o.me || ((u) => u.ctrl === 'human'); this.net = o.net; this.b = new Battle(o.cfg); this.ai = new AIDriver(this.b, (o.cfg.seed || 1) * 31 + 7); this.mv = 0; this.am = 0; this.amT = 0; this.mvT = 0;
    this.view = new BattleView(app.canvas, this.b, { settings: o.settings, team: o.team ?? 0, me: this.me, onEvent: (e, fast) => this.event(e, fast) }); this.cmd = this.commands();
    this.hud = new HUD(app.hud, this.view, { me: this.me, cmd: this.cmd, onMenu: () => this.menu(), waitText: o.waitText }); app.hud.hidden = false; this.hud.frame(); this.hud.layout(); this.input = new Input(this); this.sfx = sfx;
    this.b.timer = 96; const foe = this.b.units.find((u) => u.team !== (o.team ?? 0)); this.view.cam.x = foe.x; this.view.cam.y = foe.y - 60; this.view.cam.z = this.view.baseZoom(); this.view.look(foe.x, foe.y); this.t = 0;
    if (o.stage?.tutorial && o.tutor) this.tutor = new Tutor(this); if (o.say) { this.b.paused = true; this.hold = 1; this.hud.dialog({ id: 'bao', hat: 'none' }, '包小满', o.say, () => { this.hold = 0; this.b.paused = false; }); }
    playMusic(o.cfg.units.some((u) => ['cooker', 'micro', 'freezer'].includes(u.id)) ? 'boss' : 'battle');
  }
  get modal() { return this.app.modal; }
  closeModal() { this.app.closeModal(); }
  menu() { if (!this.dead) this.o.onMenu(this); }
  setPaused(p) { this.view.paused = p && !this.net; if (!this.net) suspendAudio(false); if (p) this.input.reset(); }

  act() { const b = this.b; return !this.view.paused && !this.dead && b.phase === 'aim' && b.active?.alive && this.me(b.active); }
  commands() {
    const b = () => this.b, S = this;
    return {
      move(d) { if (d && S.mv !== d) { S.mvT = 0; S.mvWait = S.act() && b().active.face !== d ? 7 : 0; } S.mv = d; if (!d && S.act()) b().setMove(0); }, aim(d) { if (d !== S.am) S.amT = 0; S.am = d; },
      dialTo(x, y) { if (!S.act() || b().charging) return; const u = b().active; if (Math.abs(x) > 8) b().turnFace(x < 0 ? -1 : 1); const a = Math.atan2(y, Math.abs(x)) + u.tilt * u.face; b().aimBy(Math.round(a * 180 / Math.PI) - Math.round(u.aim)); },
      charge() { if (S.act() && b().startCharge()) { S.dismiss(); } else if (S.act() === false && b().phase !== 'over') S.nudge(); }, release() { if (S.act()) b().release(); },
      item(id) { if (!S.act()) return S.nudge(); if (!b().useItem(id)) { sfx('no'); const u = b().active, it = u.items.find((i) => i.id === id); S.view.fx.text(u.steam < ITEMS[id].cost ? '蒸汽不够' : it?.left <= 0 ? '用完了' : '现在用不了', u.x, u.y - 104, { size: 22, color: '#fff' }); } },
      slot(i) { const u = b().active; if (u && S.me(u) && u.items[i]) this.item(u.items[i].id); }, ult() { if (S.act() && !b().useUlt()) { sfx('no'); const u = b().active; if (u.heat < 100) S.view.fx.text(`火候才 ${Math.floor(u.heat)}%`, u.x, u.y - 104, { size: 22, color: '#ffcf57' }); } }, pass() { if (S.act() && !b().charging) b().pass(); },
    };
  }
  nudge() { }
  dismiss() { if (this.hold) { this.hold = 0; this.b.paused = false; this.hud.talk.classList.remove('on'); } }

  // 每个模拟步之前调用
  tick() {
    const b = this.b, u = b.active; if (this.net) { this.onTick?.(); if (this.net.tick(b)) return; } this.tutor?.tick(); if (!u || b.phase !== 'aim' || !u.alive) return;
    if (u.ctrl === 'dummy') { b.pass(); return; } if (u.ctrl === 'ai') { if (!this.net || this.net.host) this.ai.tick(); return; } if (!this.me(u)) return;
    if (this.mv) { if (u.face !== this.mv) b.turnFace(this.mv); this.mvT++; b.setMove(this.mvT > (this.mvWait || 0) ? this.mv : 0); if (this.mv) this.dismiss(); }
    if (this.am) { if (this.amT === 0 || (this.amT > 13 && this.amT % 2 === 0)) b.aimBy(this.am); this.amT++; }
  }
  frame(dt) {
    if (this.gone) return; if (this.net && !this.dead && this.b.phase !== 'over') this.keepUp(); if (this.gone) return; this.view.frame(dt, this); this.hud.frame(); if (this.endT && (this.endT -= dt) <= 0) { this.endT = 0; this.finish(); } }
  // 联机时落后了就追：差一回合加速，差得多直接快进
  keepUp() {
    const n = this.net, b = this.b, d = n.behind(b); if (d <= 2) { this.view.rate = d > 0 ? 2.6 : 1; return; }
    this.view.rate = 1; this.view.skip(this, () => !this.gone && n.behind(b) > 0 && b.phase !== 'over'); if (!this.gone && b.active && this.me(b.active) && b.phase !== 'over') this.hud.banner('轮到你了', '', 'l');
  }

  event(e, fast) {
    const b = this.b, u = e.u; if (this.net) { if (e.t === 'act') this.net.record(e.act, u); else if (e.t === 'turn') this.net.turn(b); } if (fast && e.t !== 'over') return; this.tutor?.event(e);
    switch (e.t) {
      case 'turn': if (this.me(u)) { const two = this.o.mode === 'hotseat'; this.hud.banner(two ? u.name : '轮到你了', two ? `${u.team ? '二号' : '一号'}玩家出手` : u.frozen ? '冻住了，这回合动不了' : '', u.team ? 'r' : 'l'); navigator.vibrate?.(18); } if (this.o.mode === 'practice') this.refill(); break;
      case 'ult': this.hud.cutin(u); break; case 'skill': { const s = SKILL[e.id]; if (s) this.hud.banner(s[0], s[1], 'r'); break; }
      case 'over': this.input.reset(); this.view.o.assist = 0; stopMusic(); { const w = e.winner === (this.o.team ?? 0), two = this.o.mode === 'hotseat' || (this.net && !this.net.play); sfx(w || two ? 'win' : 'lose'); this.hud.banner(e.winner < 0 ? '同归于尽' : two ? `${this.b.units.find((x) => x.team === e.winner).name} 获胜` : w ? '开笼大吉！' : '蒸过头了……', e.forfeit ? '对面的人都走了' : '', w || two ? 'win' : 'lose'); } this.endT = 2.9; break;
    }
    this.o.onEvent?.(e, this);
  }
  refill() { for (const u of this.b.units) { if (u.ctrl === 'dummy') { u.hp = u.maxHp; u.alive = true; } else { u.hp = u.maxHp; u.heat = 100; for (const i of u.items) i.left = 9; } } }
  result() {
    const b = this.b, team = this.o.team ?? 0, mine = b.units.filter((u) => this.me(u)), win = b.winner === team, sum = (k) => mine.reduce((a, u) => a + u.stat[k], 0), ours = b.units.filter((u) => u.team === team), hp = mine.length ? mine[0].hp / mine[0].maxHp : 0;
    return { win, draw: b.winner < 0, winner: b.winner, turns: b.turn, shots: sum('shots'), hits: sum('hits'), dmg: sum('dmg'), best: Math.max(0, ...mine.map((u) => u.stat.best)), kills: sum('kills'), hp, teamShots: ours.reduce((a, u) => a + u.stat.shots, 0), units: b.units.map((u) => ({ uid: u.uid, id: u.id, hat: u.hat, name: u.name, team: u.team, me: this.me(u), alive: u.alive, ...u.stat })) };
  }
  finish() { if (this.dead) return; this.dead = 1; this.o.onEnd(this.result(), this); }
  dispose() { this.gone = this.dead = 1; this.input.dispose(); this.hud.dispose(); this.app.hud.hidden = true; }
}
