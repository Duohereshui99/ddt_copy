// 房间：谁在、谁先来（先来的是房主）、各自选了什么。状态全部放在各人的在线信息里，没有中心服务器。
import { cleanPlayer, cleanOpt, unpackGame, packGame, packItems, OPT } from './codec.js';
const AB = 'abcdefghjkmnpqrstuvwxyz23456789';
export const rid = (n) => { const a = crypto.getRandomValues(new Uint8Array(n)); return [...a].map((v) => AB[v % AB.length]).join(''); };
const bytes = (o) => new TextEncoder().encode(JSON.stringify(o)).length;

export class Lobby {
  constructor(pid) { this.pid = pid; this.mine = { v: 1, id: pid }; this.opt = { ...OPT }; this.subs = new Set(); this.hidden = false; this.list = []; }
  on(f) { this.subs.add(f); return () => this.subs.delete(f); }
  fire(why) { for (const f of [...this.subs]) f(why); }

  // link: 传输层。create=true 时若撞上别人的房间就换个号
  async join(link, code, prof, create) {
    for (let i = 0; ; i++) {
      this.room = await link.join(code); this.code = code; this.off = this.room.on((e) => this.sync(e)); this.sync(); await new Promise((r) => setTimeout(r, create ? 900 : 1300)); this.sync();
      if (create && i < 4 && this.list.some((p) => p.id !== this.pid)) { this.off(); this.room.leave(); code = rid(4); continue; } break;
    }
    const others = this.list.filter((p) => p.id !== this.pid), side = [0, 1].map((s) => others.filter((p) => p.s === s).length); this.mine.t = Math.max(Date.now(), ...others.map((p) => p.t + 1)); this.born = Date.now(); this.room.set({ v: 1, id: this.pid, t: this.mine.t });
    this.set({ ...this.prof(prof), t: this.mine.t, s: side[0] > side[1] ? 1 : 0, r: 0, ...(others.length ? {} : { e: 1 }) }); if (!others.length) this.set({ o: this.opt }); this.settle = setTimeout(() => this.room && this.set({ e: 1 }), 3500); this.sync(); return this.code;
  }
  prof(p) { return { n: p.n, h: p.h, w: p.w, c: p.c, i: packItems(p.i) }; }
  set(patch) {
    const next = { ...this.mine }; let ch = false; for (const k in patch) { const v = patch[k]; if (v === null || v === undefined) { if (k in next) { delete next[k]; ch = true; } } else if (next[k] !== v) { next[k] = v; ch = true; } }
    if (!ch) return; if (bytes(next) > 4000) { if (next.L) { next.L = next.L.slice(0, 9); patch = { ...patch, L: next.L }; } if (bytes(next) > 4000) return; } this.mine = next; if (this.room) this.room.set(patch); this.sync();
  }
  sync(e) {
    if (e?.end) { this.dead = e.end; this.fire('end'); return; } if (!this.room) return; const m = new Map(); this.link = this.room.connected();
    for (const q of this.room.list()) { const p = cleanPlayer(q.me ? this.mine : q.d); if (!p) continue; if (!q.me && p.id === this.pid) continue; p.me = q.me; p.at = q.at; const old = m.get(p.id); if (!old || q.me || (!old.me && p.t > old.t)) m.set(p.id, p); }
    if (!m.has(this.pid)) { const p = cleanPlayer(this.mine); if (p && this.mine.n) { p.me = true; m.set(this.pid, p); } }
    this.list = [...m.values()].sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
    if (this.born && !this.mine.e && Date.now() - this.born < 3000) { const mx = Math.max(0, ...this.list.filter((p) => !p.me && p.e).map((p) => p.t)); if (mx >= this.mine.t) { this.mine.t = mx + 1; this.room.set({ t: mx + 1 }); this.list = this.list.map((p) => p.me ? { ...p, t: mx + 1 } : p).sort((a, b) => a.t - b.t); } }
    const h = this.host; if (h && !h.me && h.raw.o) this.opt = cleanOpt(h.raw.o); else if (h?.me && !this.mine.o && this.born) { this.mine.o = this.opt; this.room.set({ o: this.opt }); } this.fire('sync');
  }
  find(id) { return this.list.find((p) => p.id === id); }
  get host() { return this.list[0]; }
  get isHost() { return !!this.host?.me; }
  setOpt(p) { this.opt = cleanOpt({ ...this.opt, ...p }); this.set({ o: this.opt }); this.fire('sync'); }

  // 正在打的那一局：有人公开了配置，并且还有人在局里
  game() { for (const p of this.list) { const g = unpackGame(p.raw.G); if (g && this.list.some((q) => q.g === g.g)) return g; } return null; }
  gameRaw(G) { return this.rawG?.g === G.g ? this.rawG : (this.rawG = packGame(G)); }
  // 能不能开局；返回空串表示可以
  blocked() {
    const a = this.list, o = this.opt, n = [0, 1].map((s) => a.filter((p) => p.s === s).length); if (a.length < 2) return '等朋友进来'; if (n[0] > o.sz || n[1] > o.sz) return `${n[0] > o.sz ? '左' : '右'}边坐不下，换个边或加人数`;
    if (o.sz === 1 && !(n[0] && n[1])) return '两边各要一个人'; const w = a.filter((p) => !p.me && !p.r); if (w.length) return `等 ${w[0].n} 准备`; return '';
  }
  build(pickMap, bot) { // 房主生成开局配置：人先坐，空位给电脑
    const o = this.opt, u = []; for (const s of [0, 1]) { const ps = this.list.filter((p) => p.s === s).slice(0, o.sz); for (const p of ps) u.push({ o: p.id, h: p.h, w: p.w, c: p.c, i: p.i, s, n: p.n }); for (let i = ps.length; i < o.sz; i++) u.push({ ...bot(u.filter((x) => x.s === s).map((x) => x.h)), s, ai: o.ai }); }
    return { g: rid(6), sd: 1 + Math.floor(Math.random() * 2e9), m: o.m === 'rand' ? pickMap() : o.m, tt: o.tt, u };
  }
  launch(G) { this.set({ G: this.gameRaw(G), L: G.g + ':', g: G.g, A: null, D: null }); }
  hide(h) { this.hidden = h; if (h && this.room && this.mine.g) this.set({ z: 1 }); else if (!h && !this.mine.g) this.set({ z: null }); }
  leave() { clearTimeout(this.settle); this.off?.(); this.room?.leave(); this.room = null; this.subs.clear(); }
}
