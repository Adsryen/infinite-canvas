
const http = require('http');
const crypto = require('crypto');
const USER = process.env.AUTH_USER || 'ryen';
const PASS = process.env.AUTH_PASS || '';
const SECRET = process.env.AUTH_SECRET || '';
const COOKIE = 'ic_session';
const TTL = 7 * 24 * 3600;
const PORT = Number(process.env.AUTH_PORT || 18080);
if (!PASS || !SECRET) { console.error('AUTH_PASS and AUTH_SECRET are required'); process.exit(1); }
function hmac(exp) { return crypto.createHmac('sha256', SECRET).update(USER + ':' + exp).digest('base64url'); }
function makeToken() { const exp = Math.floor(Date.now() / 1000) + TTL; return exp + '.' + hmac(exp); }
function safeEqual(a, b) { const ba = Buffer.from(String(a)), bb = Buffer.from(String(b)); return ba.length === bb.length && crypto.timingSafeEqual(ba, bb); }
function checkCookie(req) {
  const h = req.headers.cookie || '';
  const m = h.split(/;\s*/).find(x => x.startsWith(COOKIE + '='));
  if (!m) return false;
  const val = decodeURIComponent(m.slice(COOKIE.length + 1));
  const i = val.lastIndexOf('.');
  if (i < 0) return false;
  const exp = val.slice(0, i), sig = val.slice(i + 1);
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return false;
  return safeEqual(sig, hmac(exp));
}
function loginPage(error) {
  const err = error ? '<div class="err">' + error + '</div>' : '';
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>登录 · 无限画布</title><style>' +
    '*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0e1014;color:#e7e8ea;font:15px/1.6 "Noto Sans SC","Microsoft YaHei",system-ui,sans-serif}' +
    '.card{width:min(92vw,380px);background:#161a20;border:1px solid #272d37;border-radius:16px;padding:34px 30px 28px;box-shadow:0 20px 60px rgba(0,0,0,.45)}' +
    '.brand{display:flex;align-items:center;gap:10px;margin-bottom:22px}.dot{width:26px;height:26px;border-radius:8px;background:linear-gradient(135deg,#8ab4ff,#b78cff)}h1{font-size:19px;margin:0;font-weight:700}' +
    '.sub{color:#8b93a1;font-size:13px;margin:0 0 22px}label{display:block;font-size:13px;color:#aab1bd;margin:14px 0 6px}' +
    'input{width:100%;height:42px;padding:0 12px;border-radius:9px;border:1px solid #2e3642;background:#0f1319;color:#e7e8ea;font:inherit;outline:none}input:focus{border-color:#7b9cff}' +
    'button{width:100%;height:44px;margin-top:24px;border:0;border-radius:10px;background:#e7e8ea;color:#101318;font:inherit;font-weight:700;cursor:pointer}button:hover{background:#fff}' +
    '.err{margin:14px 0 0;padding:9px 12px;border-radius:8px;background:#3a1c1f;border:1px solid #6b2c31;color:#ffb4b4;font-size:13px}.foot{margin-top:18px;color:#636b78;font-size:12px;text-align:center}</style></head><body>' +
    '<form class="card" method="post" action="/login"><div class="brand"><span class="dot"></span><h1>无限画布</h1></div><p class="sub">本地工作台 · 请登录后继续</p>' +
    '<label for="user">用户名</label><input id="user" name="user" autocomplete="username" autofocus required>' +
    '<label for="pass">密码</label><input id="pass" name="pass" type="password" autocomplete="current-password" required>' +
    err + '<button type="submit">登 录</button><div class="foot">你的作品与渠道配置保存在 134 服务器上</div></form></body></html>';
}
const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET' && url === '/auth') {
    if (checkCookie(req)) { res.writeHead(200); res.end('ok'); } else { res.writeHead(401); res.end('unauthorized'); }
    return;
  }
  if (req.method === 'GET' && url === '/login') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(loginPage('')); return;
  }
  if (req.method === 'POST' && url === '/login') {
    let body = ''; let tooBig = false;
    req.on('data', c => { body += c; if (body.length > 8192) { tooBig = true; req.destroy(); } });
    req.on('end', () => {
      if (tooBig) return;
      const p = new URLSearchParams(body);
      const u = p.get('user') || '', pw = p.get('pass') || '';
      if (safeEqual(u, USER) && safeEqual(pw, PASS)) {
        res.writeHead(302, { 'Location': '/', 'Set-Cookie': COOKIE + '=' + encodeURIComponent(makeToken()) + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + TTL });
        res.end();
      } else {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(loginPage('用户名或密码不正确'));
      }
    });
    return;
  }

  if (req.method === 'POST' && url === '/ic-upload') {
    const TOKEN = process.env.UPLOAD_TOKEN || '';
    if (!TOKEN || req.headers['x-migrate-token'] !== TOKEN) { res.writeHead(403, {'Content-Type':'application/json'}); res.end('{"ok":false,"error":"forbidden"}'); return; }
    const fs = require('fs'), path = require('path');
    const dir = '/incoming'; try { fs.mkdirSync(dir, { recursive: true }); } catch (e) {}
    const name = 'backup-' + Date.now() + '.json';
    const out = fs.createWriteStream(path.join(dir, name));
    let size = 0;
    req.on('data', c => { size += c.length; if (size > 800 * 1024 * 1024) { req.destroy(); } });
    req.pipe(out);
    out.on('finish', () => { res.writeHead(200, {'Content-Type':'application/json'}); res.end(JSON.stringify({ ok: true, file: name, bytes: size })); });
    out.on('error', () => { try { res.writeHead(500, {'Content-Type':'application/json'}); res.end('{"ok":false,"error":"write error"}'); } catch (e) {} });
    return;
  }
  if (url === '/logout') {
    res.writeHead(302, { 'Location': '/login', 'Set-Cookie': COOKIE + '=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0' }); res.end(); return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found');
});
server.listen(PORT, '0.0.0.0');
