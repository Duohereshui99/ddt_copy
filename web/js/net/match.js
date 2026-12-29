// 对局同步（不碰 DOM，可在 Node 里测）。
// 各端跑同一份确定性模拟，只交换每回合一条行动记录；房主代打电脑和掉线的人，并保管整局记录，断线重连就从头快进。
import { packAct, unpackAct, gameCfg, hash } from './codec.js';
const now = () => Date.now(), LIMIT = 3600, bytes = (o) => new TextEncoder().encode(JSON.stringify(o)).length;

export class Match {
  // lb: Lobby（players() / set() / pid），G: 开局配置
  constructor(lb, G) {
    this.lb = lb; this.G = G; this.gid = G.g; this.pid = lb.pid; this.log = []; this.dig = {}; this.top = 0; this.n = 0; this.seenAt = {}; this.away = {}; this.fix = 0; this.cache = new Map(); this.t0 = now();
    this.owners = [...new Set(G.u.map((u) => u.o).filter(Boolean))]; this.play = this.owners.includes(this.pid); for (const o of this.owners) this.seenAt[o] = now();
    lb.set({ g: this.gid, r: 0, A: null, M: null, D: null, ...(lb.mine.G?.g === this.gid ? {} : { G: null, L: null }) }); this.pull();
  }
  cfg() { return gameCfg(this.G); }
  me = (u) => this.play && u.owner === this.pid;
  // 当值的人：名单里最靠前、在线且没切走的那位
  get host() { const f = this.owners.find((o) => { const p = this.lb.find(o); return p && !p.z && p.g === this.gid; }); return !!f && f === this.pid; }
  gone(o) { return now() - (this.seenAt[o] || 0); }
  behind(b) { return this.top - b.turn; }

  // 收：把房间里每个人公开的记录并进来
  pull() {
    if (!this.lb.link) { for (const o of this.owners) this.seenAt[o] = now(); return; } // 自己断网时不算别人掉线
    const boss = this.owners.find((o) => { const p = this.lb.find(o); return p && !p.z && p.g === this.gid; }); this.boss = boss;
    for (const o of this.owners) {
      const p = this.lb.find(o); if (p && p.g === this.gid) this.seenAt[o] = now(); if (!p || o === this.pid) continue; const d = p.raw; if (this.cache.get(o) === d && this.bossWas === boss) continue; this.cache.set(o, d);
      if (Array.isArray(d.A) && d.A[0] === this.gid) for (const s of d.A.slice(1, 5)) { const a = unpackAct(s); if (a && this.G.u[a.u]?.o === o) this.take(a, s, false); }
      if (typeof d.L === 'string' && d.L.startsWith(this.gid + ':')) for (const s of d.L.slice(this.gid.length + 1).split(';')) { const a = unpackAct(s); if (a) this.take(a, s, o === boss && !this.host); }
      if (o === boss && Array.isArray(d.D) && d.D[0] === this.gid && typeof d.D[2] === 'string') this.bossDig = [d.D[1], d.D[2]];
    }
    this.bossWas = boss;
  }
  take(a, s, truth) { if (a.k < 1 || a.k > 400 || a.u >= this.G.u.length) return; const old = this.log[a.k]; if (!old) { this.log[a.k] = s; this.top = Math.max(this.top, a.k); this.dirty = 1; } else if (old !== s && truth) { this.log[a.k] = s; this.clash = Math.min(this.clash ?? 999, a.k); } }

  // 发
  record(act, u) {
    const s = packAct(act); if (!this.log[act.k]) { this.log[act.k] = s; this.top = Math.max(this.top, act.k); } else return;
    if (this.me(u)) { this.mineA = [...(this.mineA || []), s].slice(-3); this.lb.set({ A: [this.gid, ...this.mineA], M: null }); } this.dirty = 1; this.sync();
  }
  sync() { if (this.dirty && this.host) { this.dirty = 0; this.pub(); } }
  pub(force) { // 当值的人公开开局配置和整局记录；太长就丢掉最早的
    if (!force && !this.host) return; let a = this.log.filter(Boolean); const G = this.lb.gameRaw(this.G); const base = bytes({ ...this.lb.mine, L: null, G }); while (a.length && base + a.join(';').length + 20 > LIMIT) a = a.slice(4); this.lb.set({ G, L: this.gid + ':' + a.join(';') });
  }
  turn(b) { const k = b.turn; this.dig[k] = hash(b.digest()); if (this.host) this.lb.set({ D: [this.gid, k, this.dig[k]] }); }

  // 每个模拟步之前调用。返回 true 表示本步由网络接管
  tick(b) {
    this.n++; if (this.n % 5 === 0) { this.pull(); this.presence(b); } if (this.wasHost !== this.host) { this.wasHost = this.host; this.dirty = 1; } this.sync();
    const u = b.active; if (b.phase === 'over' || !u) return false;
    if (this.n % 30 === 0) this.watchdog(b); if (b.phase !== 'aim') { this.over = 0; return false; }
    const s = this.log[b.turn]; if (s) { const a = unpackAct(s); if (a && b.replay(a)) return true; this.need('顺序不同'); }
    const mine = this.me(u), off = u.owner && !mine && this.gone(u.owner) > 8000; if (u.owner) { u.ctrl = off ? 'ai' : 'human'; if (off) u.ai = 3; }
    b.remote = !(mine || (u.ctrl === 'ai' && this.host)); if (u.ctrl === 'ai' && b.puppet === u) { b.puppet = null; }
    if (b.remote && u.ctrl === 'human') {
      this.follow(b, u); if (b.timeLeft <= 0) { const p = this.lb.find(u.owner); if (++this.over > (p?.z ? 150 : 360) && this.host) { b.puppet = null; if (u.grounded && this.over > (p?.z ? 170 : 380)) { b.remote = false; b.pass(true); return true; } } }
    } return false;
  }
  // 看别人瞄准：位置、朝向、仰角跟着对方走，真正开炮时以行动记录为准
  follow(b, u) {
    const m = this.lb.find(u.owner)?.raw.M; if (!Array.isArray(m) || m[0] !== b.turn) return; if (m === this.mm) { if (++this.mt > 14) u.walk = 0; return; } this.mm = m; this.mt = 0; const [, x, y, f, a] = m; if (![x, y, a].every((v) => typeof v === 'number' && Number.isFinite(v))) return;
    if (x < -60 || x > b.W + 60 || y < -400 || y > b.H + 200) return; b.puppet = u; if (Math.abs(x - u.x) > .5) u.walk += .8; else u.walk = 0; u.x = x; u.y = y; u.face = f === 1 ? 1 : -1; u.aim = Math.max(-90, Math.min(120, a)); b.settleTilt(u);
  }
  presence(b) {
    const u = b.active, P = {}; if (b.phase === 'aim' && u && this.me(u)) { const m = [b.turn, Math.round(u.x), Math.round(u.y), u.face, Math.round(u.aim)], j = m.join(); if (j !== this.mj) { this.mj = j; P.M = m; } }
    if (this.lb.mine.z && !this.lb.hidden && this.behind(b) <= 0) P.z = null; if (Object.keys(P).length) this.lb.set(P);
  }
  // 对账、换人提示、对面走光判胜
  watchdog(b) {
    if (this.clash !== undefined && this.clash <= b.turn) { this.need('记录冲突'); return; } this.clash = undefined;
    const q = this.bossDig; if (q && !this.host && this.dig[q[0]] && this.dig[q[0]] !== q[1]) { this.bossDig = null; this.need('画面不同步'); return; }
    for (const o of this.owners) if (o !== this.pid) { const off = this.gone(o) > 8000; if (off !== !!this.away[o]) { this.away[o] = off; this.onAway?.(this.G.u.find((u) => u.o === o).n, off); } }
    if (!this.play) return; const my = this.G.u.find((u) => u.o === this.pid).s, them = this.owners.filter((o) => this.G.u.find((u) => u.o === o).s !== my); if (them.length && them.every((o) => this.gone(o) > 20000)) b.forfeit(my ? 0 : 1);
  }
  need(why) {
    if (this.fix >= 6 || now() - (this.fixAt || 0) < 4000) return; this.fix++; this.fixAt = now(); this.clash = undefined; this.dig = {};
    if (!this.host && this.boss) { const L = this.lb.find(this.boss)?.raw.L; if (typeof L === 'string' && L.startsWith(this.gid + ':')) { this.log = []; this.top = 0; this.mineA = []; this.cache.clear(); this.lb.set({ A: null }); this.pull(); } } this.onRebuild?.(why);
  }
  hide(h) { if (h && this.play) this.pub(true); }
  end() { this.lb.done = this.gid; this.lb.set({ g: null, M: null, r: 0, z: null }); }
}
