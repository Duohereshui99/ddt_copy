// 入口：界面切换、开局、结算、主循环。
import { store, starCount, cleared, gainExp } from './core/store.js';
import { initAudio, setVolume, playMusic, sfx, suspendAudio } from './core/audio.js';
import { HEROES, WEAPONS, HERO_WEAPONS, STAGES, MAP_LIST, AI_NAMES, FOES, easeOf, upgradeCost } from './game/data.js';
import { HomeScene } from './ui/scene.js';
import { Session } from './ui/session.js';
import * as UI from './ui/screens.js';
import { $, h, btn, toast } from './ui/dom.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)], seed = () => 1 + Math.floor(Math.random() * 2e9);
const hot = window.claude?.hot;

class App {
  constructor() { this.canvas = $('#stage'); this.hud = $('#hud'); this.screen = $('#screen'); this.mel = $('#modal'); this.modal = false; this.page = 'home'; }
  start(saved) {
    store.load(saved?.save); this.applySettings(); this.scene = new HomeScene(this.canvas, store.s.set);
    const wake = () => initAudio(); for (const t of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(t, wake, { passive: true, capture: true });
    window.addEventListener('resize', () => this.resize()); new ResizeObserver(() => this.resize()).observe($('#app'));
    document.addEventListener('visibilitychange', () => { this.ses?.net?.hide(document.hidden); this.lobby?.hide(document.hidden); if (document.hidden) { if (this.ses && !this.ses.net && !this.ses.dead && !this.modal) this.pause(); suspendAudio(true); } else suspendAudio(false); });
    this.mel.addEventListener('pointerdown', (e) => { if (e.target === this.mel && !$('.won,.lost', this.mel)) this.closeModal(); }); window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !this.ses) { if (this.modal) this.closeModal(); else if (this.page !== 'home') (this.backFn || (() => this.go('home')))(); } if (e.code === 'Tab' && this.modal) this.trap(e); });
    const go = () => { this.go(saved?.page && ['world', 'gear', 'free', 'duo', 'online'].includes(saved.page) ? saved.page : 'home'); $('#boot').classList.add('off'); };
    (document.fonts?.load ? Promise.race([document.fonts.load('20px Kailong', '开'), new Promise((r) => setTimeout(r, 1800))]).catch(() => {}) : Promise.resolve()).then(go); this.last = performance.now(); requestAnimationFrame((t) => this.loop(t));
    import('./net/cloud.js').then((m) => m.connectCloud(this)).catch(() => {});
  }
  loop(t) {
    const dt = Math.min(.1, Math.max(0, (t - this.last) / 1000)); this.last = t;
    try { if (this.ses) this.ses.frame(dt); else { this.scene?.frame(dt); this.anim?.(t / 1000); } } catch (e) { if (!this.err) { this.err = 1; console.error(e); toast('画面出错了，刷新页面可以恢复'); } } requestAnimationFrame((q) => this.loop(q));
  }
  resize() { if (this.ses) { this.ses.view.resize(); this.ses.hud.layout(); this.trayh(); } else this.scene?.resize(); }
  trayh() { const r = this.ses?.hud.tray.getBoundingClientRect(); if (r) this.hud.style.setProperty('--trayh', Math.round($('#app').clientHeight - r.top) + 'px'); }
  applySettings() { const s = store.s.set; setVolume({ music: s.music, sfx: s.sfx }); if (this.scene) this.scene.set = s; if (this.ses) { this.ses.view.set = s; this.ses.view.fx.low = s.lowFx; this.ses.view.resize(); } }

  // ───────── 界面
  show(el, back) { this.anim = null; this.backFn = back || null; this.screen.replaceChildren(el); }
  go(p, ...a) { this.closeModal(); this.page = p; if (this.scene) this.scene.full = p === 'home'; if (p !== 'online' && !this.keepRoom) this.leaveRoom?.(); playMusic('home'); if (p === 'online') { import('./ui/online.js').then((m) => m.online(this, ...a)); return; } UI[p](this, ...a); }
  openModal(el) { this.back = this.modal ? this.back : document.activeElement; this.modal = true; this.mel.replaceChildren(el); this.mel.hidden = false; this.mel.scrollTop = 0; ($('footer .btn, .btn', el) || $('button', el))?.focus({ preventScroll: true }); }
  closeModal() { if (!this.modal) return; this.modal = false; this.mel.hidden = true; this.mel.replaceChildren(); if (this.ses) { this.ses.setPaused(false); this.canvas.focus?.(); } this.back?.isConnected && this.back.focus?.({ preventScroll: true }); this.back = null; }
  trap(e) { const f = [...this.mel.querySelectorAll('button:not(:disabled),input')]; if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
  settings() { UI.settings(this); }
  help() { UI.help(this); }

  // ───────── 开局
  hero(o = {}) { const s = store.s; return { kind: 'hero', id: s.hero, name: HEROES[s.hero].name, weapon: s.weapon, hat: s.hat, items: s.items, lv: s.lv, wlv: s.wlv[s.weapon] || 0, team: 0, ctrl: 'human', ...o }; }
  bot(team, ai, lv, not = [], o = {}) { const id = pick(Object.keys(HEROES).filter((k) => !not.includes(k))); not.push(id); return { kind: 'hero', id, name: HEROES[id].name, team, ctrl: 'ai', ai, lv, wlv: Math.max(0, Math.floor((lv - 1) / 2)), weapon: pick(HERO_WEAPONS), hat: pick(['none', 'none', 'scallion', 'douli', 'chef', 'flower', 'bunny', 'tiger']), items: ['encore', 'triple', 'oil', 'tea', 'umbrella', 'lid'], ...o }; }
  begin(o) {
    this.closeModal(); this.leaveSes(); this.screen.replaceChildren(); this.anim = null; this.ses = new Session(this, { settings: store.s.set, onMenu: () => this.pause(), ...o }); this.trayh(); this.canvas.tabIndex = -1; this.canvas.focus(); return this.ses;
  }
  leaveSes() { this.ses?.dispose(); this.ses = null; }
  quit(to = 'home', ...a) { this.leaveSes(); this.scene.resize(); this.go(to, ...a); }
  pause() {
    const s = this.ses; if (!s || s.dead) return; s.setPaused(true); const net = !!s.net;
    UI.settings(this, h('div.two', null, btn(net ? '回到对局' : '继续', () => this.closeModal(), 'ok', { icon: 'play' }), net ? null : btn('重来', () => { this.closeModal(); s.o.again?.(); }, 'alt', { icon: 'retry' }), btn(net ? '认输离开' : '退出', () => { this.closeModal(); s.o.leave?.(); }, 'alt', { icon: 'home' })));
  }

  playStage(g) {
    const s = store.s, ally = UI.allyId(), units = [this.hero({ x: g.xs?.[0] })]; if (g.ally) units.push({ kind: 'hero', id: ally, name: HEROES[ally].name, team: 0, ctrl: 'ai', ai: 3, lv: s.lv, wlv: Math.max(0, (s.wlv[s.weapon] || 0) - 1), weapon: ally === 'mai' ? 'chili' : 'steamer', items: ['oil', 'triple', 'tea'] });
    g.foes.forEach(([id, lv]) => units.push({ kind: 'foe', id, name: FOES[id].name, team: 1, ctrl: 'ai', ai: g.ai, lv, atkMul: (g.soft || 1) * easeOf(s.fail[g.id]), x: g.xs?.[1] }));
    this.begin({ mode: 'stage', stage: g, tutor: g.tutorial && !cleared(g.id), say: s.seen['s' + g.id] ? '' : g.say, cfg: { map: g.map, seed: seed(), windMax: g.wind, turnTime: g.tutorial ? 0 : 30, noBox: !!g.tutorial, units }, again: () => this.playStage(g), leave: () => this.quit('world', STAGES.indexOf(g)), onEnd: (r) => this.endStage(g, r) }); s.seen['s' + g.id] = 1; store.save();
  }
  endStage(g, r) {
    const s = store.s, was = s.stars[g.id] || 0, first = !cleared(g.id), v = r.win ? 1 | (r.teamShots <= g.par ? 2 : 0) | (r.hp >= .5 ? 4 : 0) : 0, fresh = starCount(v & ~was); let gold = 0, exp = Math.round(g.exp * (r.win ? (first ? 1 : .5) : .25));
    if (r.win) { gold = (first ? g.gold : Math.round(g.gold * .4)) + fresh * 30; s.stars[g.id] = was | v; delete s.fail[g.id]; } else { gold = Math.min(30, Math.round(r.dmg / 60)); s.fail[g.id] = Math.min(9, (s.fail[g.id] || 0) + 1); } s.gold += gold; this.tally(r); const up = gainExp(exp); store.save();
    const i = STAGES.indexOf(g), nx = STAGES[i + 1], end = r.win && first && !nx; const foot = [r.win && nx ? btn('下一关', () => { this.quit('world', i + 1); UI.stageSlip(this, nx); }, 'go lg') : btn(r.win ? '再打一次' : '再来一笼', () => this.playStage(g), 'go lg'), btn(r.win ? '回地图' : '去备战', () => r.win ? this.quit('world', i) : this.quit('gear', 'weapon', () => this.go('world', i)), 'alt')];
    UI.result(this, r, { stars: v || (r.win ? 1 : 0), par: g.par, gold, exp, up, foot, title: end ? '头笼夺回！' : '', say: r.win ? '' : pick(['失败的蒸笼也冒热气。', '火候差一点点。', '下回把锅盖扣紧。']), tip: end ? '冰柜门开了，头一笼蒸汽重新飘满了码头。谢谢你把故事打完。去补齐剩下的红印，或者开个房间找朋友打一局。' : r.win ? '' : (s.fail[g.id] <= 3 ? `再打这一关，对手火力减${'一二三'[s.fail[g.id] - 1]}成。` : '对手火力已经减了三成。') + (s.gold >= upgradeCost(s.wlv[s.weapon] || 0) ? '铜板够了，也可以去强化武器。' : '') });
  }
  tally(r) { const t = store.s.stat; t[r.win ? 'win' : 'lose']++; t.shots += r.shots; t.hits += r.hits; t.kills += r.kills; t.best = Math.max(t.best, r.best); }
  playFree(o) {
    const used = [store.s.hero], lv = Math.max(1, store.s.lv + [0, -2, -1, 0, 1, 2][o.ai]), units = [this.hero()]; for (let i = 1; i < o.size; i++) units.push(this.bot(0, Math.max(2, o.ai), store.s.lv, used)); const ub = []; for (let i = 0; i < o.size; i++) units.push(this.bot(1, o.ai, lv, ub));
    this.begin({ mode: 'free', cfg: { map: o.map === 'rand' ? pick(MAP_LIST) : o.map, seed: seed(), windMax: 4, turnTime: o.time, units }, again: () => this.playFree(o), leave: () => this.quit('free'), onEnd: (r) => { const gold = r.win ? 40 + o.ai * 22 + o.size * 14 : 12, up = gainExp(r.win ? 20 + o.ai * 12 : 10); store.s.gold += gold; this.tally(r); store.save(); UI.result(this, r, { gold, exp: r.win ? 20 + o.ai * 12 : 10, up, say: `${o.size} 对 ${o.size}，${AI_NAMES[o.ai]}难度`, foot: [btn('再来一局', () => this.playFree(o), 'go lg'), btn('换个设置', () => this.quit('free'), 'alt')] }); } });
  }
  playPractice(map) {
    this.begin({ mode: 'practice', cfg: { map: map === 'rand' ? 'pier' : map, seed: seed(), windMax: 4, turnTime: 0, noBox: true, units: [this.hero({ heat: 100 }), { kind: 'foe', id: 'mold', name: '靶子一号', team: 1, ctrl: 'dummy', lv: 30 }, { kind: 'foe', id: 'tofu', name: '靶子二号', team: 1, ctrl: 'dummy', lv: 30 }] }, say: '随便打。每回合火候、佐料都补满，靶子也会自己回血。', again: () => this.playPractice(map), leave: () => this.quit('free'), onEnd: () => this.quit('free') });
  }
  playDuo(o) {
    const mk = (i) => ({ kind: 'hero', id: o.p[i].id, name: HEROES[o.p[i].id].name + (o.p[0].id === o.p[1].id ? (i ? '乙' : '甲') : ''), weapon: o.p[i].weapon, hat: o.p[i].hat, items: ['encore', 'triple', 'oil', 'fan', 'umbrella', 'tea'], lv: 5, wlv: 2, team: i, ctrl: 'human' });
    this.begin({ mode: 'hotseat', cfg: { map: o.map === 'rand' ? pick(MAP_LIST) : o.map, seed: seed(), windMax: 4, turnTime: o.time, units: [mk(0), mk(1)] }, again: () => this.playDuo(o), leave: () => this.quit('duo'), onEnd: (r) => { const w = r.units.find((u) => u.team === r.winner); UI.result(this, { ...r, ...(w || {}), win: !!w }, { title: w ? `${w.name} 获胜` : '同归于尽', look: w ? { id: w.id, hat: w.hat } : null, say: w ? `${w.team ? '二号' : '一号'}玩家赢了这一局` : '', foot: [btn('再来一局', () => this.playDuo(o), 'go lg'), btn('换人换图', () => this.quit('duo'), 'alt')] }); } });
  }
}

const app = new App(); window.__app = app;
hot?.snapshot?.(() => ({ save: store.s, page: app.ses ? 'home' : app.page }));
if (hot?.ready) hot.ready((d) => app.start(d)); else app.start(hot?.data);
