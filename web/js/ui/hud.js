// 对战 HUD：角度盘、佐料笼、蒸汽条、竹筒力度尺、开炮/大招/跳过，顶部出手顺序、风旗、线香计时、小地图。
import { covered } from '../core/glyphs.js';
import { h, $, icon, iconBtn, cvs, itemIcon, portrait } from './dom.js';
import { ITEMS, WEAPONS } from '../game/data.js';
import { INK, P, oval, box, svg, poly, fill, line, inside, solid, lg, rg, label } from '../art/draw.js';
import { TEAM, TEAM_D } from '../game/view.js';

const DEG = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mixPow = (p) => p < 45 ? '#4fae6a' : p < 78 ? '#f2b434' : '#e5452e';

export class HUD {
  // o: { me:(u)=>bool 该单位由本机操作, cmd:{...}, onMenu, touch }
  constructor(root, view, o) {
    this.root = root; this.view = view; this.b = view.b; this.o = o; this.key = {}; root.innerHTML = ''; this.build(); this.layout();
  }
  hold(el, down, up) { // 按住类按钮：触屏、鼠标、键盘统一
    let on = false; const D = (e) => { e.preventDefault(); if (on) return; on = true; el.classList.add('dn'); try { el.setPointerCapture?.(e.pointerId); } catch { } down(e); }, U = (e) => { if (!on) return; on = false; el.classList.remove('dn'); up(e); };
    el.addEventListener('pointerdown', D); el.addEventListener('pointerup', U); el.addEventListener('pointercancel', U); el.addEventListener('lostpointercapture', U); el.addEventListener('contextmenu', (e) => e.preventDefault()); return el;
  }
  build() {
    const c = this.o.cmd, pad = (n, t, k, dn, up) => this.hold(h('button.pad.' + n, { type: 'button', 'aria-label': t, title: `${t}（${k}）` }, icon(n)), dn, up);
    this.dial = cvs(132, 132, null, 2); this.dial.className = 'dial-c'; this.pow = h('canvas.pow-c', { 'aria-hidden': 'true' }); this.pg = this.pow.getContext('2d');
    this.items = h('div.items', { role: 'group', 'aria-label': '佐料' }); this.steamF = h('i'); this.steamT = h('b');
    this.fireB = this.hold(h('button.fire', { type: 'button', 'aria-label': '按住蓄力，松手开炮（空格）' }, h('span.big', null, '开炮'), h('small', null, '按住蓄力')), () => c.charge(), () => c.release());
    this.ultC = cvs(84, 84, null, 2); this.ultB = h('button.ult', { type: 'button', on: { click: () => c.ult() } }, this.ultC, h('span', null, '大招'));
    this.passB = h('button.pass', { type: 'button', title: '跳过本回合（P）', on: { click: () => c.pass() } }, '跳过');
    this.dialW = h('div.dial', null, this.dial, pad('left', '向左走', '←', () => c.move(-1), () => c.move(0)), pad('right', '向右走', '→', () => c.move(1), () => c.move(0)), pad('up', '抬高仰角', '↑', () => c.aim(1), () => c.aim(0)), pad('down', '压低仰角', '↓', () => c.aim(-1), () => c.aim(0)));
    const drag = (e) => { const r = this.dial.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = r.top + r.height / 2 - e.clientY; if (Math.hypot(x, y) > 10) c.dialTo(x, y); };
    this.dial.addEventListener('pointerdown', (e) => { e.preventDefault(); this.dial.setPointerCapture(e.pointerId); this.dg = 1; drag(e); }); this.dial.addEventListener('pointermove', (e) => this.dg && drag(e)); for (const t of ['pointerup', 'pointercancel']) this.dial.addEventListener(t, () => this.dg = 0);
    this.tray = h('div.tray', null, this.dialW, h('div.center', null, this.items, h('div.steam', { title: '蒸汽：走路和佐料都要用' }, h('em', null, '蒸汽'), h('div.sbar', null, this.steamF), this.steamT), h('div.pow', null, this.pow)), h('div.acts', null, this.ultB, this.fireB, this.passB));
    this.order = h('div.order', { 'aria-label': '出手顺序' }); this.windC = cvs(118, 58, null, 2); this.windC.className = 'wind-c'; this.windL = h('span.sr'); this.timeC = cvs(118, 58, null, 2); this.timeC.className = 'time-c';
    this.mini = h('canvas.mini', { width: 336, height: 168, 'aria-label': '小地图，点一下看那里' }); this.mg = this.mini.getContext('2d');
    const mv = (e) => { const r = this.mini.getBoundingClientRect(), m = this.mm; if (!m) return; const x = (e.clientX - r.left) / r.width * this.mini.width, y = (e.clientY - r.top) / r.height * this.mini.height; this.view.free = 2.6; this.view.cam.x = (x - m.ox) / m.k; this.view.cam.y = (y - m.oy) / m.k; };
    this.mini.addEventListener('pointerdown', (e) => { this.mini.setPointerCapture(e.pointerId); this.md = 1; this.view.drag = 1; mv(e); }); this.mini.addEventListener('pointermove', (e) => this.md && mv(e)); for (const t of ['pointerup', 'pointercancel']) this.mini.addEventListener(t, () => { this.md = 0; this.view.drag = 0; });
    this.tools = h('div.tools', null, iconBtn('target', '镜头回到当前角色（C）', () => this.view.center()), iconBtn('menu', '菜单（Esc）', () => this.o.onMenu()));
    this.top = h('div.top', null, this.order, h('div.mid', null, this.windC, this.windL, this.timeC), h('div.right', null, this.mini, this.tools));
    this.wait = h('div.wait', { role: 'status' }); this.ban = h('div.banner', { 'aria-live': 'polite' }); this.cut = h('div.cut'); this.talk = h('div.talk'); this.tut = h('div.tut');
    this.root.append(this.top, this.tray, this.wait, this.ban, this.cut, this.talk, this.tut);
  }
  layout() {
    const r = this.tray.getBoundingClientRect(), t = this.top.getBoundingClientRect(); this.view.inset.b = Math.max(0, this.view.vh - r.top); this.view.inset.t = Math.min(90, t.height);
    const p = this.pow.parentElement.getBoundingClientRect(), d = Math.min(3, Math.max(2, devicePixelRatio || 1)); this.pw = Math.max(120, p.width); this.ph = Math.max(26, p.height); this.pow.width = this.pw * d; this.pow.height = this.ph * d; this.pow.style.width = this.pw + 'px'; this.pow.style.height = this.ph + 'px'; this.pg.setTransform(d, 0, 0, d, 0, 0); this.key = {};
  }
  dirty(k, v) { if (this.key[k] === v) return false; this.key[k] = v; return true; }

  // 每帧调用：只有数值变了才重画对应部分
  frame() {
    const b = this.b, a = b.active, mine = a && this.o.me(a) && a.alive, u = mine ? a : this.last || b.units.find((x) => this.o.me(x)) || b.units[0]; if (mine) this.last = a;
    const can = mine && b.phase === 'aim'; const st = b.phase === 'over' ? 'over' : can ? 'mine' : 'wait'; if (this.dirty('st', st)) this.root.dataset.state = st;
    if (this.dirty('items', u.uid + ':' + u.items.map((i) => i.id).join())) this.buildItems(u);
    const act = can && !b.charging;
    u.items.forEach((it, i) => { const n = this.itemEls[i]; if (!n) return; const ok = act && b.canItem(it.id); if (this.dirty('i' + i, it.left + '|' + ok)) { n.el.classList.toggle('off', !ok); n.el.setAttribute('aria-disabled', !ok); n.left.textContent = it.left > 8 ? '' : '×' + it.left; } });
    const sp = Math.round(u.steam); if (this.dirty('steam', sp + '/' + u.steamMax)) { this.steamF.style.width = clamp(sp / u.steamMax * 100, 0, 100) + '%'; this.steamT.textContent = sp; }
    const wa = b.worldAngle(u), W = WEAPONS[u.weapon]; if (this.dirty('dial', [wa, u.face, Math.round(u.tilt * 60), u.uid, can].join())) this.drawDial(u, wa, W, can);
    const pw = b.charging && b.active === u ? b.power : b.phase === 'fire' && b.active === u && mine ? b.power : 0; if (this.dirty('pow', Math.round(pw * 3) + '|' + u.lastPower + '|' + u.uid + '|' + this.goal)) this.drawPow(pw, u.lastPower, can);
    const ready = act && b.canUlt(); if (this.dirty('ult', Math.round(u.heat) + '|' + ready + '|' + u.buff.ult)) { this.drawUlt(u.heat, u.heat >= 100, u.buff.ult); this.ultB.classList.toggle('rdy', !!ready); this.ultB.classList.toggle('used', !!u.buff.ult); this.ultB.setAttribute('aria-disabled', !ready); this.ultB.title = `${W.ult?.name || '大招'}（Q）：${W.ult?.desc || ''}`; this.ultB.setAttribute('aria-label', `大招 ${W.ult?.name || ''}，火候 ${Math.round(u.heat)}%`); }
    if (this.dirty('chg', b.charging && mine)) this.fireB.classList.toggle('chg', !!(b.charging && mine));
    if (this.dirty('umb', !!u.buff.umbrella + '|' + st)) { this.fireB.querySelector('.big').textContent = u.buff.umbrella ? '飞伞' : '开炮'; }
    if (this.dirty('wind', b.wind)) this.drawWind(b.wind);
    if (Math.abs(this.view.windS - (this.ws || 0)) > .02 || this.view.t - (this.wt || 0) > .08) { this.wt = this.view.t; this.ws = this.view.windS; this.drawWind(b.wind); }
    const tl = b.cfg.turnTime ? Math.ceil(b.timeLeft) : -1, live = b.phase === 'aim' || b.phase === 'turn'; if (this.dirty('time', tl + '|' + live) || (live && tl >= 0 && this.view.t - (this.tt || 0) > .1)) { this.tt = this.view.t; this.drawTime(tl, live, b); }
    const od = b.order(6); if (this.dirty('order', od.map((x) => x.uid + (x.alive ? '' : 'x')).join() + '|' + b.turn)) this.drawOrder(od);
    if (this.view.t - (this.mt || 0) > .12 || this.view.mapDirty || this.md) { this.mt = this.view.t; this.view.mapDirty = 0; this.mm = this.view.drawMini(this.mg, this.mini.width, this.mini.height); }
    let w = ''; if (b.phase === 'aim' && !mine && a) w = this.o.waitText?.(a) ?? `${a.name} 正在瞄准`; if (this.dirty('wait', w)) { this.wait.textContent = w; this.wait.classList.toggle('on', !!w); this.wait.classList.toggle('sysf', !covered(w)); }
  }
  buildItems(u) {
    this.items.innerHTML = ''; this.itemEls = u.items.map((it, i) => { const d = ITEMS[it.id], left = h('i.left'); const el = h('button.item', { type: 'button', 'aria-label': `${d.name}，耗 ${d.cost} 蒸汽。${d.desc}`, on: { click: () => this.o.cmd.item(it.id) } }, itemIcon(it.id, 44), h('kbd', null, String(i + 1)), h('span.cost', null, String(d.cost)), left, h('span.tip', null, h('b', null, d.name), d.desc)); this.items.append(el); return { el, left }; }); for (let i = 0; i < u.items.length; i++) delete this.key['i' + i];
  }

  drawDial(u, wa, W, can) {
    this.dial.redraw((c) => {
      const R = 60; c.translate(66, 66); solid(c, oval(0, 0, R + 3), '#fffdf4', { shade: '#cfd6e6', light: '#ffffff', w: 3.4, s: [-3, -4] });
      line(c, oval(0, 0, R - 4), '#2d5da8', 2.4); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; c.save(); c.rotate(a); fill(c, svg(`M${R - 13},0 C${R - 11},-4 ${R - 7},-3.400 ${R - 7},0 C${R - 7},3.400 ${R - 11},4 ${R - 13},0 Z`), '#7fa0d6'); c.restore(); } line(c, oval(0, 0, R - 15), '#2d5da8', 1.4);
      c.save(); c.scale(u.face, 1); const t = -u.tilt * u.face, r0 = R - 17, a0 = W.min * DEG + t, a1 = W.max * DEG + t;
      const arc = P((p) => { p.moveTo(0, 0); p.arc(0, 0, r0, -a0, -a1, true); p.closePath(); }); fill(c, arc, can ? '#bfe6c4' : '#dcdccf'); for (let a = Math.ceil(W.min / 10) * 10; a <= W.max; a += 10) { const q = a * DEG + t, k = a % 30 ? 5 : 9; line(c, P((p) => { p.moveTo(Math.cos(q) * r0, -Math.sin(q) * r0); p.lineTo(Math.cos(q) * (r0 - k), -Math.sin(q) * (r0 - k)); }), '#5a8d6a', a % 30 ? 1.4 : 2.2); }
      c.save(); c.rotate(-t); line(c, svg(`M${-r0 + 3},0 H${r0 - 3}`), 'rgba(110,60,20,.5)', 2.6); c.restore();
      const q = u.aim * DEG + t; c.save(); c.rotate(-q); const n = poly([[-15, -4.4], [r0 + 7, -1.7], [r0 + 7, 1.7], [-15, 4.4]]); solid(c, n, '#e0402f', { shade: '#a02518', light: '#ff8a70', w: 2.4, s: [0, -1.6], l: [0, 1.2] }); fill(c, box(-15, -4.4, 8, 8.8), '#ffcf57'); line(c, n, INK, 2.4); c.restore(); c.restore();
      solid(c, oval(0, 0, 18.5), '#fff6e2', { w: 2.8 }); label(c, String(wa), 0, 1, 23, '#4a2618', { w: 0 });
    });
  }
  setGoal(p) { this.goal = p || 0; }
  drawPow(p, last, can) {
    const c = this.pg, w = this.pw, hh = this.ph, y = 3, H = hh - 6, x0 = 6, L = w - 12; c.clearRect(0, 0, w, hh);
    const tube = box(x0 - 3, y, L + 6, H, H / 2); fill(c, tube, '#f8e7bf'); inside(c, tube, () => {
      fill(c, box(x0 - 3, y + H * .62, L + 6, H), '#ecd094'); if (p > 0) { const g = lg(c, x0, 0, x0 + L, 0, [[0, '#4fae6a'], [.42, '#a4c64a'], [.62, '#f2b434'], [.82, '#ee7d2c'], [1, '#e0321f']]); fill(c, box(x0 - 3, y, L * p / 100 + 3, H), g); fill(c, box(x0 - 3, y + H * .6, L * p / 100 + 3, H), 'rgba(110,30,10,.2)'); fill(c, box(x0 - 3, y + 3, L * p / 100 + 3, H * .2), 'rgba(255,255,255,.42)'); }
      for (let i = 1; i < 20; i++) { const x = x0 + L * i / 20, k = i % 2 ? .26 : .46; line(c, P((q) => { q.moveTo(x, y + H); q.lineTo(x, y + H * (1 - k)); }), 'rgba(90,45,15,.5)', i % 2 ? 1.2 : 2); }
    }); line(c, tube, INK, 3);
    for (let i = 1; i < 5; i++) { const x = x0 + L * i / 5; line(c, svg(`M${x},${y} V${y + H}`), 'rgba(90,45,15,.34)', 1.6); }
    if (w > 300) for (const n of [20, 40, 60, 80]) label(c, String(n), x0 + L * n / 100 + 3, y + H * .34, 13, 'rgba(90,45,15,.72)', { w: 0, align: 'left' });
    if (last && !(p > 0 && Math.abs(p - last) < 4)) { const x = x0 + L * last / 100, t = poly([[x - 7, 0], [x + 7, 0], [x, 11]]); fill(c, t, '#2d5da8'); line(c, t, '#fff', 1.6); line(c, svg(`M${x},8 V${hh - 4}`), '#2d5da8', 2); }
    if (this.goal) { const x = x0 + L * this.goal / 100; c.fillStyle = 'rgba(47,158,126,.42)'; c.fillRect(x - L * .022, y + 2, L * .044, H - 4); line(c, svg(`M${x},${hh - 3} V2`), INK, 4.4); line(c, svg(`M${x},${hh - 3} V2`), '#fff', 2); const f = poly([[x, 1], [x + 17, 7], [x, 13]]); fill(c, f, '#2f9e7e'); line(c, f, INK, 2); }
    if (p > 0) { const x = clamp(x0 + L * p / 100, 26, w - 26); label(c, String(Math.round(p)), x, hh / 2 + 1, 23, '#fff', { ink: INK, w: 5.4 }); }
  }
  drawUlt(heat, full, used) {
    this.ultC.redraw((c) => { c.translate(42, 42); solid(c, oval(0, 0, 38), full ? '#ffcf57' : '#f3e2bd', { shade: full ? '#e08a22' : '#cbb283', light: '#fff6cf', w: 3.4 }); line(c, oval(0, 0, 30), 'rgba(90,45,15,.28)', 8); if (heat > 0) line(c, P((p) => p.arc(0, 0, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(.999, heat / 100))), full ? '#e0321f' : '#ee7d2c', 8);
      const f = svg('M0,-19 C4,-11 15,-6 13,6 C11.400,15 5,18 0,18 C-6,18 -13,14 -13,5 C-13,0 -9,-3 -8,-8 C-5,-6 -4,-4 -4,-2 C-1,-6 -1,-13 0,-19 Z'); solid(c, f, full ? '#e5452e' : '#c4a474', { shade: full ? '#a92518' : '#a08254', light: full ? '#ff9a5c' : '#e0c79a', w: 2.6 }); fill(c, svg('M1,1 C4,5 7,8 5,13 C3,16 -3,16 -5,13 C-7,8 -2,6 1,1 Z'), full ? '#ffe07a' : '#e9d6b0'); if (!full) label(c, Math.round(heat) + '%', 0, 6, 17, '#fff', { w: 4.6 }); else if (used) label(c, '已点火', 0, 4, 17, '#fff', { w: 5 }); });
  }
  drawWind(w) {
    this.windL.textContent = w ? `${w > 0 ? '向右' : '向左'}的风，${Math.abs(w).toFixed(1)} 级` : '无风';
    this.windC.redraw((c) => {
      const s = this.view.windS, d = s < 0 ? -1 : 1, k = Math.min(1, Math.abs(s) / 4.5), t = this.view.t, L = 20 + k * 26, px = 59; line(c, svg(`M${px},6 V56`), INK, 6.4); line(c, svg(`M${px},6 V56`), '#b9793c', 3); solid(c, oval(px, 6, 4.4), '#ffcf57', { w: 2 });
      const y0 = 10, H = 25, pts = (yy, o) => { const a = []; for (let i = 0; i <= 8; i++) { const q = i / 8; a.push([px + d * (3 + q * L), yy + (1 - k) * q * q * 13 + Math.sin(t * (5 + k * 6) - q * 5 + o) * (1.4 + k * 3) * q]); } return a; }; const A = pts(y0, 0), B = pts(y0 + H, .3).reverse(), f = poly([...A, ...B]); solid(c, f, '#e0402f', { shade: '#a92518', light: '#ff8a70', w: 2.6, s: [-2, -3] });
      const m = A[4], n = B[4]; label(c, '茶', (m[0] + n[0]) / 2, (m[1] + n[1]) / 2, 17, '#ffe7b0', { w: 0 });
      label(c, w ? Math.abs(w).toFixed(1) : '无风', px - d * 27, 26, w ? 23 : 19, '#fff', { w: 5 }); if (w) { const x = px - d * 27, ar = P((p) => { p.moveTo(x - d * 12, 46); p.lineTo(x + d * 11, 46); p.moveTo(x + d * 4, 40); p.lineTo(x + d * 11, 46); p.lineTo(x + d * 4, 52); }); line(c, ar, INK, 6.4); line(c, ar, '#fff', 3); }
    });
  }
  drawTime(tl, live, b) {
    this.timeC.redraw((c) => {
      const T = b.cfg.turnTime; const f = T ? clamp(b.timeLeft / T, 0, 1) : 1, low = T && tl <= 5 && live; if (!T) { label(c, '不限时', 59, 30, 20, '#fff', { w: 5 }); return; }
      const x0 = 46, x1 = 108, y = 31, x = x0 + (x1 - x0) * f; solid(c, box(x0 - 6, y + 5, x1 - x0 + 12, 10, 4), '#fbfaf2', { shade: '#c3cee6', light: '#fff', w: 2.6 }); line(c, svg(`M${x0},${y + 10} H${x1}`), '#2d5da8', 1.4); line(c, svg(`M${x0},${y} H${x1}`), 'rgba(90,45,15,.28)', 3); if (f > .01) { line(c, svg(`M${x0},${y} H${x}`), INK, 6.6); line(c, svg(`M${x0},${y} H${x}`), '#c7743a', 3.4); fill(c, oval(x, y, 4.6 + Math.sin(this.view.t * 9) * .7), '#ff6a3c'); fill(c, oval(x, y, 2.2), '#fff0a0'); const t = this.view.t; line(c, svg(`M${x},${y - 5} c-5,-4 6,-8 ${Math.sin(t * 2) * 4},-17`), 'rgba(255,255,255,.75)', 2.4); }
      label(c, String(Math.max(0, tl)), 21, 31, low ? 35 : 30, low ? '#ffdc4a' : '#fff', { ink: low ? '#a01f14' : INK, w: 6.4 });
    });
  }
  drawOrder(od) {
    this.order.innerHTML = ''; od.forEach((u, i) => { const el = h('div.od', { class: (i ? '' : 'now ') + (u.team ? 't1' : 't0'), title: u.name }, portrait({ id: u.id, hat: u.hat }, i ? 38 : 50)); this.order.append(el); });
  }
  banner(txt, sub, cls = '') { this.ban.className = 'banner ' + cls; this.ban.innerHTML = ''; this.ban.append(h('b', null, txt), sub ? h('span', null, sub) : ''); void this.ban.offsetWidth; this.ban.classList.add('on'); clearTimeout(this.bt); this.bt = setTimeout(() => this.ban.classList.remove('on'), 1250); }
  cutin(u) { const n = WEAPONS[u.weapon].ult?.name || '大招'; this.cut.className = 'cut ' + (u.team ? 'r' : 'l'); this.cut.innerHTML = ''; this.cut.append(h('div.band'), portrait({ id: u.id, hat: u.hat }, 190, 'strain'), h('strong', null, n)); void this.cut.offsetWidth; this.cut.classList.add('on'); clearTimeout(this.ct); this.ct = setTimeout(() => this.cut.classList.remove('on'), 1150); }
  dialog(look, name, txt, onOk) { this.talk.innerHTML = ''; this.talk.append(portrait(look, 76, 'happy'), h('div', null, h('b', null, name), h('p', null, txt)), h('button.btn.sm', { type: 'button', on: { click: () => { this.talk.classList.remove('on'); onOk?.(); } } }, '知道了')); this.talk.classList.add('on'); }
  dispose() { clearTimeout(this.bt); clearTimeout(this.ct); this.root.innerHTML = ''; }
}
