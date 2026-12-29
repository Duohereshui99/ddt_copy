// 开笼大吉 自托管服务器：静态文件 + WebSocket 房间转发。零依赖，Node 18 以上。
//   node server/server.mjs            默认 8080 端口
//   PORT=3000 node server/server.mjs
// 服务器不懂游戏规则，只把每个人公开的在线信息转给同房间的人；规则由各端的确定性模拟保证一致。
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createHash, randomBytes } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../web'), PORT = +(process.env.PORT || 8080), MAX_MSG = 6000, MAX_ROOM = 12, MAX_ROOMS = 2000, MAX_CONN = 5000, RATE = 60;
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

const server = http.createServer((q, s) => {
  if (q.method !== 'GET' && q.method !== 'HEAD') { s.writeHead(405); return s.end(); }
  let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { s.writeHead(400); return s.end(); } if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, path.normalize(p)); if (f !== ROOT && !f.startsWith(ROOT + path.sep)) { s.writeHead(403); return s.end(); }
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return s.end('没有这个文件'); } s.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'cache-control': f.endsWith('.woff2') ? 'public, max-age=604800' : 'no-cache', 'x-content-type-options': 'nosniff' }); s.end(q.method === 'HEAD' ? undefined : d); });
});

// ───────── WebSocket（RFC 6455 里用得到的那部分：文本帧、ping/pong、关闭、分片）
const rooms = new Map(); let conns = 0;
const frame = (op, data) => { const n = data.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : null; return h ? Buffer.concat([h, data]) : null; };
server.on('upgrade', (q, sock) => {
  let u; try { u = new URL(q.url, 'http://x'); } catch { return sock.destroy(); } const key = q.headers['sec-websocket-key'], room = u.searchParams.get('room'), ping = u.searchParams.has('ping');
  if (u.pathname !== '/ws' || !key || conns >= MAX_CONN || (!ping && !/^klg-[a-z0-9]{4}$/.test(room || ''))) { sock.end('HTTP/1.1 400 Bad Request\r\n\r\n'); return; }
  // 只接受本站页面发起的连接
  const o = q.headers.origin; if (o) { let host; try { host = new URL(o).host; } catch { } if (host !== q.headers.host) { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; } }
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`); sock.setNoDelay(true); conns++;
  const me = { id: randomBytes(8).toString('hex'), d: {}, sock, alive: true, tok: RATE, at: Date.now() }; let R = null, buf = Buffer.alloc(0), part = null, shut = false;
  const send = (o) => { const b = frame(1, Buffer.from(JSON.stringify(o))); if (b && !sock.destroyed && sock.writableLength < 1 << 20) sock.write(b); }; me.send = send;
  const cast = (o) => { if (R) for (const c of R.values()) if (c !== me) c.send(o); };
  const bye = () => { if (shut) return; shut = true; conns--; if (R) { R.delete(me.id); cast({ t: 'x', id: me.id }); if (!R.size) rooms.delete(room); } sock.destroy(); };
  sock.on('close', bye); sock.on('error', bye); sock.on('end', bye);
  if (!ping) { R = rooms.get(room); if ((R && R.size >= MAX_ROOM) || (!R && rooms.size >= MAX_ROOMS)) { R = null; send({ t: 'full' }); sock.end(frame(8, Buffer.alloc(0))); return; } if (!R) rooms.set(room, R = new Map()); send({ t: 'hi', id: me.id, peers: [...R.values()].map((c) => ({ id: c.id, d: c.d })) }); R.set(me.id, me); cast({ t: 'u', id: me.id, d: me.d }); }
  const text = (b) => { // 限速 + 限长；内容原样转发，由客户端校验
    const n = Date.now(); me.tok = Math.min(RATE, me.tok + (n - me.at) / 1000 * RATE); me.at = n; if (--me.tok < 0) return; if (b.length > MAX_MSG) return; let m; try { m = JSON.parse(b.toString('utf8')); } catch { return; } if (m?.t !== 'set' || !m.d || typeof m.d !== 'object' || Array.isArray(m.d)) return; me.d = m.d; cast({ t: 'u', id: me.id, d: me.d }); };
  sock.on('data', (chunk) => {
    buf = buf.length ? Buffer.concat([buf, chunk]) : chunk; if (buf.length > 1 << 17) return bye();
    while (buf.length >= 2) {
      const fin = buf[0] & 128, op = buf[0] & 15, masked = buf[1] & 128; let n = buf[1] & 127, i = 2; if (!masked) return bye(); if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); i = 4; } else if (n === 127) return bye(); if (buf.length < i + 4 + n) return;
      const k = buf.subarray(i, i + 4), d = Buffer.from(buf.subarray(i + 4, i + 4 + n)); for (let j = 0; j < n; j++) d[j] ^= k[j & 3]; buf = buf.subarray(i + 4 + n);
      if (op === 8) { sock.write(frame(8, Buffer.alloc(0))); return bye(); } if (op === 9) { sock.write(frame(10, d.subarray(0, 125))); continue; } if (op === 10) { me.alive = true; continue; }
      if (op === 1) part = []; else if (op !== 0 || !part) return bye(); part.push(d); if (part.reduce((a, x) => a + x.length, 0) > MAX_MSG * 4) return bye(); if (fin) { const all = Buffer.concat(part); part = null; me.alive = true; text(all); }
    }
  });
  me.bye = bye;
});
const beat = setInterval(() => { for (const R of rooms.values()) for (const c of [...R.values()]) { if (!c.alive) { c.bye(); continue; } c.alive = false; if (!c.sock.destroyed) c.sock.write(frame(9, Buffer.alloc(0))); } }, 20000); beat.unref();
server.listen(PORT, () => console.log(`开笼大吉 http://localhost:${PORT}`));
