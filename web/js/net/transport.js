// 传输层：同一套接口两种实现。
//   Claude 页面里：打开页面的人本来就都在平台的同一个大厅，用在线信息里的 rm 字段区分房号（不依赖"具名房间"，那个不是处处开放）。
//   自己架服务器时：server/server.mjs 的 WebSocket，每个房号一间。
// 接口：link.join(code) → { list() → [{id, me, d, at}], on(fn), set(patch), connected(), leave() }；大厅另有 rooms() 和 watch(fn)。
const wait = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]), CODE = /^[a-z0-9]{4}$/;

export function claudeLink(room) {
  const people = () => room.peers().filter((p) => p.kind === 'viewer');
  const up = () => room.connected() ? Promise.resolve(true) : new Promise((ok, no) => { let off = null, T = setTimeout(() => { off?.(); no(Object.assign(new Error('offline'), { code: 'upstream_error' })); }, 12000); off = room.onConnection((c) => { if (c) { clearTimeout(T); setTimeout(() => off?.()); ok(true); } }, (e) => { clearTimeout(T); no(Object.assign(new Error(e.code), { code: e.code })); }); });
  return { kind: 'claude', up,
    async join(code) {
      await up(); const subs = new Set(), keys = new Set(['rm']), fire = (e) => { for (const f of [...subs]) f(e); }; const a = room.onPeers(() => fire(), (e) => fire({ end: e.code })), b = room.onConnection(() => fire()); room.presence({ rm: code }).catch(() => {});
      return { list: () => people().filter((p) => p.sameTab || p.presence.rm === code).map((p) => ({ id: p.peer, me: p.sameTab, d: p.presence, at: p.updatedAt })), on(f) { subs.add(f); return () => subs.delete(f); }, set(q) { for (const k in q) keys.add(k); room.presence(q).catch(() => {}); }, connected: () => room.connected(), leave() { a(); b(); subs.clear(); room.presence(Object.fromEntries([...keys].map((k) => [k, null]))).catch(() => {}); } };
    },
    rooms() { const m = new Map(); for (const p of people()) { const c = p.presence.rm; if (p.sameTab || typeof c !== 'string' || !CODE.test(c)) continue; m.has(c) || m.set(c, []); m.get(c).push(p.presence); } return [...m].map(([code, ds]) => ({ code, ds })); },
    watch: (f) => room.onPeers(() => f()),
  };
}

export function wsLink(url, WS = globalThis.WebSocket) {
  return { kind: 'ws', async join(code) {
    let ws, id = '', open = false, gone = false, tries = 0, mine = {}; const peers = new Map(), subs = new Set(), fire = (e) => { for (const f of [...subs]) f(e); };
    const dial = () => new Promise((ok, no) => {
      ws = new WS(`${url}?room=klg-${code}`); const T = setTimeout(() => { ws.close(); no(new Error('timeout')); }, 8000);
      ws.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch { return; } if (m.t === 'hi') { clearTimeout(T); id = m.id; open = true; tries = 0; peers.clear(); for (const p of m.peers) peers.set(p.id, { d: p.d, at: Date.now() }); if (Object.keys(mine).length) ws.send(JSON.stringify({ t: 'set', d: mine })); ok(); } else if (m.t === 'u') peers.set(m.id, { d: m.d, at: Date.now() }); else if (m.t === 'x') peers.delete(m.id); else if (m.t === 'full') { gone = true; no(Object.assign(new Error('full'), { code: 'limit_reached' })); return; } fire(); };
      ws.onclose = () => { clearTimeout(T); const was = open; open = false; no(new Error('closed')); if (gone) return; fire(); if (was || tries) { if (++tries > 40) return fire({ end: 'upstream_error' }); setTimeout(() => !gone && dial().catch(() => {}), Math.min(8000, 400 * 1.5 ** tries)); } }; ws.onerror = () => {};
    });
    await dial();
    return { list: () => [{ id, me: true, d: mine, at: Date.now() }, ...[...peers].filter(([k]) => k !== id).map(([k, p]) => ({ id: k, me: false, d: p.d, at: p.at }))], on(f) { subs.add(f); return () => subs.delete(f); }, set(q) { mine = { ...mine }; for (const k in q) if (q[k] === null) delete mine[k]; else mine[k] = q[k]; if (open) ws.send(JSON.stringify({ t: 'set', d: mine })); }, connected: () => open, leave() { gone = true; subs.clear(); ws.close(); } };
  } };
}

let cached = null;
// 返回 null 表示这里没有联机服务
export function openLink() {
  return cached ||= (async () => {
    if (globalThis.claude?.use) { const room = await wait(globalThis.claude.use('room').catch(() => null), 75000); if (room) return claudeLink(room); cached = null; return null; }
    if (!/^https?:$/.test(location.protocol)) return null; const base = location.origin.replace(/^http/, 'ws') + '/ws';
    const ok = await wait(new Promise((r) => { try { const w = new WebSocket(base + '?ping=1'); w.onopen = () => { w.close(); r(true); }; w.onerror = () => r(false); } catch { r(false); } }), 6000); if (!ok) { cached = null; return null; } return wsLink(base);
  })();
}
