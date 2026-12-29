// 骨架：把头、身、手、脚、武器、帽子拼成会动的角色。原点在脚底中心，朝右为正。
import { INK, P, oval, svg, box, fill, line, inside, solid, rg, lg, bake, put } from './draw.js';
import { face, MOODS } from './faces.js';
import { HERO_ART } from './heroes.js';
import { FOE_ART, BOSS_ART } from './foes.js';
import { WEAPON_ART, PROJ_ART } from './weapons.js';
import { HATS } from './hats.js';
import { pivotAt } from '../game/pose.js';

const cache = new Map();
const once = (k, f) => { let v = cache.get(k); if (!v) cache.set(k, v = f()); return v; };
export const clearRigCache = () => cache.clear();

export const artOf = (id) => HERO_ART[id] || FOE_ART[id];
const headSprite = (id) => once('h:' + id, () => bake(-44, -58, 90, 100, artOf(id).head));
const bodySprite = (id) => once('b:' + id, () => bake(-24, -36, 48, 40, artOf(id).body));
const hatSprite = (id) => once('t:' + id, () => bake(-46, -56, 94, 84, HATS[id].draw));
export const projSprite = (id) => once('p:' + id, () => bake(-36, -32, 72, 64, PROJ_ART[id]));
const weaponSprite = (id) => once('w:' + id, () => bake(-42, -40, 108, 80, (c) => WEAPON_ART[id].draw(c, {})));

export function drawProj(c, id, x, y, rot = 0, s = 1) {
  c.save(); c.translate(x, y); c.rotate(rot); if (s !== 1) c.scale(s, s); put(c, projSprite(id)); c.restore();
}
export function drawWeapon(c, id, o = {}) {
  const live = (o.charge > 0 || o.empty) && (id === 'sling' || id === 'stick' || id === 'durian');
  if (live) WEAPON_ART[id].draw(c, o); else put(c, weaponSprite(id));
}

function limb(c, x0, y0, x1, y1, bend, col, dark, w = 7) {
  const mx = (x0 + x1) / 2 + bend * (y1 - y0) * .25, my = (y0 + y1) / 2 + Math.abs(bend) * 4;
  const p = P((q) => { q.moveTo(x0, y0); q.quadraticCurveTo(mx, my, x1, y1); });
  line(c, p, INK, w + 4); line(c, p, col, w);
}
function hand(c, x, y, skin) { const h = oval(x, y, 5, 4.7); solid(c, h, skin, { shade: 'rgba(120,60,30,.28)', w: 2, s: [-1.3, -1.6] }); }

// 角色身上的关键点（世界坐标换算用）
export const RIG = { headY: -50 };

export function drawUnit(c, look, p) {
  if (BOSS_ART[look.id]) return drawBoss(c, look, p);
  const A = artOf(look.id), t = p.t || 0, big = A.big || 1;
  const wk = p.walk || 0, bob = wk ? Math.abs(Math.sin(wk)) * 3.4 : 0, breath = Math.sin(t * 3 + (look.seed || 0)) * .018;
  const ch = p.charge || 0, rec = p.recoil || 0, hurt = p.hurt || 0;
  const shake = ch > .02 ? Math.sin(t * 60) * ch * 1.1 : 0;
  c.save();
  const sq = 1 + (p.squash || 0);
  c.scale(big * (2 - sq) * .5 + big * .5, big * sq);
  c.rotate((-ch * .1) + rec * -.16 + (hurt ? Math.sin(t * 42) * .07 * hurt : 0));
  const aim = p.aim || 0;
  // 披风
  if (A.cape) {
    const s = Math.sin(t * 4 + 1) * 2.6 + (wk ? 5 : 0);
    solid(c, svg(`M-7,-29 C-17,-22 ${-25 - s},-10 ${-24 - s},-1 C-18,-4 -15,1 -10,-2 L3,-26 Z`), '#d5372a', { shade: '#98211a', light: '#ff7f66', w: 2.3 });
  }
  // 脚
  const fa = wk ? Math.sin(wk) * 7 : 0, fb = -fa;
  const foot = (x, lift) => solid(c, svg(`M${x - 7},${-1 - lift} C${x - 8},${-7.6 - lift} ${x},${-9 - lift} ${x + 4},${-6 - lift} C${x + 9.4},${-5 - lift} ${x + 10},${-lift + .4} ${x + 7},${.4 - lift} L${x - 5},${.6 - lift} Z`), A.shoe, { shade: 'rgba(20,8,8,.32)', light: 'rgba(255,255,255,.3)', w: 2.1, s: [-1.5, -1.8], l: [1.1, 1.2] });
  foot(-7 + fb, wk ? Math.max(0, Math.cos(wk)) * 4 : 0);
  // 后手（在身体后面）
  const [px, py0] = pivotAt(aim), py = py0 - bob, ca = Math.cos(aim), sa = -Math.sin(aim);
  const kick = -rec * 9 - ch * 3 + shake;
  const W = look.weapon && WEAPON_ART[look.weapon];
  const wpt = (x, y) => [px + (x + kick) * ca - y * sa, py + (x + kick) * sa + y * ca];
  if (W && !p.noWeapon) { const [bx, by] = wpt(-14, 5); limb(c, -8, -23 - bob, bx, by, -1, A.sleeveD || A.sleeve); hand(c, bx, by, A.skin); }
  else { const sw = wk ? Math.sin(wk) * 7 : Math.sin(t * 3) * 1.4, up = p.cheer ? -30 : 0; const ax = up ? -31 : -17, ay = up ? -50 - Math.sin(t * 9) * 5 : -11 + sw * .4; limb(c, -9, -24 - bob, ax, ay - bob, -.4, A.sleeveD || A.sleeve); hand(c, ax, ay - bob, A.skin); }
  foot(8 + fa, wk ? Math.max(0, -Math.cos(wk)) * 4 : 0);
  c.save(); c.translate(0, -bob); c.scale(1.1, 1.12); put(c, bodySprite(look.id)); c.restore();
  // 头
  const hx = 1 + ch * -2 - rec * 3 + Math.sin(wk) * .8 - Math.max(0, Math.sin(aim)) * 5, hy = RIG.headY - bob * 1.15 - breath * 60;
  c.save(); c.translate(hx, hy); c.rotate(-aim * .12 + (p.nod || 0) + Math.sin(t * 1.6 + (look.seed || 0)) * .014); c.scale(1 + breath * .6, 1 - breath);
  put(c, headSprite(look.id));
  let m = MOODS[p.mood || 'idle'];
  if (A.mood && (!p.mood || p.mood === 'idle' || p.mood === 'aim')) m = { ...A.mood };
  if (m.eye === 'open' || m.eye === 'half') { const bl = (t * .37 + (look.seed || 0) * .13) % 1; if (bl > .965) m = { ...m, eye: 'blink' }; }
  c.save(); c.translate(A.face.x, A.face.y); face(c, { ...m, t, look: p.look || [aim > .9 ? 0.4 : 0.8, aim > .5 ? -1 : 0] }, A.face);
  if (look.hat && HATS[look.hat]?.face) { c.translate(0, -1.4); put(c, hatSprite(look.hat)); }
  c.restore();
  if (look.hat && look.hat !== 'none' && !HATS[look.hat]?.face) { c.translate(A.top[0], A.top[1]); c.scale(A.top[2], A.top[2]); put(c, hatSprite(look.hat)); }
  c.restore();
  // 武器
  if (W && !p.noWeapon) {
    c.save(); c.translate(px, py); c.rotate(-aim); c.translate(kick, 0); if (p.flipWeapon) c.scale(1, -1);
    drawWeapon(c, look.weapon, { charge: ch, empty: p.empty }); c.restore();
  }
  // 前手握把
  if (W && !p.noWeapon) { const [fx, fy] = wpt(W.hold[0], W.hold[1]); limb(c, 10, -24 - bob, fx, fy, 1, A.sleeve); hand(c, fx, fy, A.skin); }
  else { const sw = wk ? -Math.sin(wk) * 7 : Math.sin(t * 3 + 1) * 1.4, up = p.cheer ? -30 : 0; const ax = up ? 33 : 17, ay = up ? -50 + Math.sin(t * 9) * 5 : -11 + sw * .4; limb(c, 9, -24 - bob, ax, ay - bob, .4, A.sleeve); hand(c, ax, ay - bob, A.skin); }
  if (p.frozen) iceBlock(c, 34, 82);
  c.restore();
}

function iceBlock(c, w, h) {
  const p = svg(`M${-w},2 L${-w - 3},${-h * .7} L${-w * .5},${-h - 6} L${w * .6},${-h - 2} L${w + 4},${-h * .6} L${w},2 Z`);
  c.globalAlpha = .62; fill(c, p, lg(c, -w, -h, w, 0, ['#ffffff', '#b6e8fb', '#63b8e6'])); c.globalAlpha = 1;
  line(c, p, '#2f7fb4', 2.4); c.globalAlpha = .85; line(c, svg(`M${-w * .8},${-h * .3} L${-w * .3},${-h * .75} M${-w * .5},${-h * .25} L${-w * .1},${-h * .6} M${w * .3},${-h * .2} L${w * .7},${-h * .5}`), '#fff', 3); c.globalAlpha = 1;
}

function drawBoss(c, look, p) {
  const B = BOSS_ART[look.id], t = p.t || 0, wk = p.walk || 0;
  c.save(); const sq = 1 + (p.squash || 0) + Math.sin(t * 2) * .008;
  c.scale(2 - sq, sq); c.rotate((wk ? Math.sin(wk) * .04 : 0) + (p.hurt ? Math.sin(t * 40) * .03 * p.hurt : 0) - (p.charge || 0) * .04); c.translate(0, wk ? -Math.abs(Math.sin(wk)) * 5 : 0);
  B.draw(c, { t, attack: Math.max(p.charge || 0, p.recoil || 0), hurt: p.hurt > .1 || p.mood === 'dizzy', blink: (t * .3) % 1 > .97, lcd: p.lcd });
  if (p.frozen) iceBlock(c, B.w * .42, B.h * .92);
  c.restore();
}

// 头像（UI 用）
export function drawPortrait(c, look, size, mood = 'idle') {
  c.save();
  if (BOSS_ART[look.id]) { const B = BOSS_ART[look.id], k = size / (B.w * .8); c.translate(size / 2, size * .56); c.scale(k, k); c.translate(0, -B.eyeY); B.draw(c, { t: 0 }); }
  else {
    const A = artOf(look.id), k = size / 80; c.translate(size / 2, size * .56); c.scale(k, k);
    put(c, headSprite(look.id)); c.save(); c.translate(A.face.x, A.face.y); face(c, { ...(A.mood && mood === 'idle' ? A.mood : MOODS[mood]), look: [.6, 0] }, A.face);
    if (look.hat && HATS[look.hat]?.face) { c.translate(0, -1.4); put(c, hatSprite(look.hat)); } c.restore();
    if (look.hat && look.hat !== 'none' && !HATS[look.hat]?.face) { c.translate(A.top[0], A.top[1]); c.scale(A.top[2], A.top[2]); put(c, hatSprite(look.hat)); }
  }
  c.restore();
}
