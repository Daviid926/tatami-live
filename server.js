// SPDX-License-Identifier: AGPL-3.0-only
'use strict';
// Tatami Live — cuadros, marcador y pantalla en vivo para torneos de BJJ. Sin dependencias (solo Node 16+).
// Uso:  node server.js        (opcional: PORT=8080 TORNEO_PIN=1234 node server.js)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');

const PORT = +process.env.PORT || 3000;
const PIN = process.env.TORNEO_PIN || '';
const TDIR = process.env.TORNEOS_DIR || path.join(__dirname, 'torneos');
const PUB = path.join(__dirname, 'public');

fs.mkdirSync(path.join(TDIR, '_papelera'), { recursive: true });
const torneos = new Map(); // id -> torneo {id,title,created,categories}
const files = new Map();   // id -> ruta del archivo
const clients = new Set();
const lives = new Map(); // marcadores en vivo (solo en memoria): 'torneo|cat|combate' -> estado
function broadcastLive(obj) {
  const d = JSON.stringify(obj);
  for (const r of clients) r.write('event: live\ndata: ' + d + '\n\n');
}
const nint = (v, max) => Math.max(0, Math.min(max, parseInt(v, 10) || 0));
const nstr = (v, n) => String(v == null ? '' : v).slice(0, n);
const ncol = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;

const uid = () => crypto.randomBytes(4).toString('hex');
const slug = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'torneo';
function persist(t) {
  const f = path.join(TDIR, slug(t.title) + '_' + t.id + '.json');
  fs.writeFileSync(f + '.tmp', JSON.stringify(t, null, 1));
  fs.renameSync(f + '.tmp', f);
  const old = files.get(t.id);
  if (old && old !== f) { try { fs.unlinkSync(old); } catch (e) {} }
  files.set(t.id, f);
  for (const r of clients) r.write('event: change\ndata: ' + Date.now() + '\n\n');
}
// Carga de todos los torneos de la carpeta
for (const f of fs.readdirSync(TDIR)) {
  if (!f.endsWith('.json')) continue;
  try {
    const t = JSON.parse(fs.readFileSync(path.join(TDIR, f), 'utf8'));
    if (t && t.id && Array.isArray(t.categories)) { torneos.set(t.id, t); files.set(t.id, path.join(TDIR, f)); }
  } catch (e) { console.warn('No se pudo leer', f); }
}
// Migración desde la versión de un solo torneo (data.json)
const OLD = path.join(__dirname, 'data.json');
if (!torneos.size && fs.existsSync(OLD)) {
  try {
    const o = JSON.parse(fs.readFileSync(OLD, 'utf8'));
    const t = { id: uid(), title: o.title || 'Torneo BJJ', created: Date.now(), categories: o.categories || [] };
    torneos.set(t.id, t); persist(t); fs.renameSync(OLD, OLD + '.migrado');
  } catch (e) {}
}
const err = (status, message) => Object.assign(new Error(message), { status });
const int = v => Math.max(0, Math.min(999, parseInt(v, 10) || 0));

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const pow2 = n => { let s = 2; while (s < n) s *= 2; return s; };
// Orden de siembra estándar: 1 vs último, etc. Los cabezas de serie reciben los byes.
function seedOrder(n) { let o = [1]; while (o.length < n) { const m = o.length * 2 + 1; o = o.flatMap(x => [x, m - x]); } return o; }
function roundLabel(r, total) {
  const left = total - r;
  return left === 1 ? 'Final' : left === 2 ? 'Semifinal' : left === 3 ? 'Cuartos de final' : left === 4 ? 'Octavos de final' : 'Ronda ' + (r + 1);
}
function mk(round, idx, a, b, label) {
  return { id: `r${round}m${idx}`, round, idx, label, a: a || null, b: b || null, winner: null, reason: null, score: null, done: false, bye: false, num: 0 };
}
function advance(rounds, m) {
  const nx = rounds[m.round + 1];
  if (!nx) return;
  nx[m.idx >> 1][m.idx % 2 ? 'b' : 'a'] = m.winner;
}

function build(cat) {
  const ids = shuffle(cat.athletes.map(a => a.id));
  const rounds = [];
  if (cat.format === 'rr') {
    // Todos contra todos (método del círculo)
    const L = ids.slice();
    if (L.length % 2) L.push(null);
    const n = L.length;
    for (let r = 0; r < n - 1; r++) {
      const ms = [];
      for (let i = 0; i < n / 2; i++) {
        const a = L[i], b = L[n - 1 - i];
        if (a && b) ms.push(mk(r, ms.length, a, b, 'Ronda ' + (r + 1)));
      }
      rounds.push(ms);
      L.splice(1, 0, L.pop());
    }
  } else {
    // Eliminatoria directa con byes
    const size = pow2(ids.length), total = Math.log2(size);
    const slots = seedOrder(size).map(s => ids[s - 1] || null);
    for (let r = 0; r < total; r++) {
      const ms = [];
      for (let i = 0; i < size / 2 ** (r + 1); i++)
        ms.push(mk(r, i, r === 0 ? slots[2 * i] : null, r === 0 ? slots[2 * i + 1] : null, roundLabel(r, total)));
      rounds.push(ms);
    }
    rounds[0].forEach(m => {
      if (!m.a !== !m.b) { m.bye = true; m.done = true; m.winner = m.a || m.b; m.reason = 'BYE'; advance(rounds, m); }
    });
    // Combate por el bronce: los perdedores de las semifinales combaten entre sí (misma ronda que la final)
    if (cat.bronze && ids.length >= 4) {
      const bz = mk(total - 1, 1, null, null, 'Bronce'); bz.bronze = true;
      rounds[total - 1].push(bz);
    }
  }
  cat.rounds = rounds;
  number(cat);
}
function number(cat) {
  let n = 0;
  cat.rounds.forEach((r, ri) => {
    // el combate por el bronce se numera antes que la final
    const arr = cat.format === 'elim' && cat.bronze && ri === cat.rounds.length - 1 && r.length > 1 ? [r[1], r[0]] : r;
    arr.forEach(m => { m.num = m.bye ? 0 : ++n; });
  });
}

const cleanSide = s => ({ pts: int(s && s.pts), adv: int(s && s.adv), pen: int(s && s.pen) });
const cleanScore = sc => sc ? { a: cleanSide(sc.a), b: cleanSide(sc.b) } : null;

function findMatch(cat, mid) {
  const m = cat.rounds.flat().find(x => x.id === mid);
  if (!m) throw err(404, 'Combate no encontrado');
  return m;
}
function setResult(cat, m, b) {
  if (m.done) throw err(409, 'Este combate ya tiene resultado. Reábrelo para cambiarlo.');
  if (!m.a || !m.b) throw err(400, 'El combate todavía no tiene los dos luchadores');
  const w = b.winner || null;
  if (w && w !== m.a && w !== m.b) throw err(400, 'Ganador no válido');
  if (!w && cat.format !== 'rr') throw err(400, 'En eliminatoria tiene que haber un ganador');
  m.winner = w;
  m.reason = String(b.reason || '').slice(0, 40);
  m.score = cleanScore(b.score);
  m.done = true;
  m.at = Date.now();
  if (cat.format === 'elim') {
    advance(cat.rounds, m);
    if (cat.bronze && m.round === cat.rounds.length - 2) {
      const bz = cat.rounds[cat.rounds.length - 1][1];
      bz[m.idx % 2 ? 'b' : 'a'] = m.winner === m.a ? m.b : m.a;
    }
  }
}
function reopen(cat, m) {
  if (m.bye) throw err(400, 'Un BYE no se puede reabrir');
  if (!m.done) throw err(400, 'El combate no tiene resultado');
  if (cat.format === 'elim') {
    const nx = cat.rounds[m.round + 1];
    const bz = cat.bronze && m.round === cat.rounds.length - 2 ? cat.rounds[cat.rounds.length - 1][1] : null;
    if (nx && nx[m.idx >> 1].done) throw err(409, 'El siguiente combate ya se ha jugado: reábrelo primero');
    if (bz && bz.done) throw err(409, 'El combate por el bronce ya se ha jugado: reábrelo primero');
    if (nx) nx[m.idx >> 1][m.idx % 2 ? 'b' : 'a'] = null;
    if (bz) bz[m.idx % 2 ? 'b' : 'a'] = null;
  }
  m.done = false; m.winner = null; m.reason = null; m.score = null; delete m.at;
}

// Intercambia dos luchadores (clic en uno y clic en otro).
// Eliminatoria: solo posiciones de la primera ronda cuyos combates no se hayan jugado (un BYE también se puede mover).
// Todos contra todos: dos luchadores que aún no hayan combatido.
function swap(cat, b) {
  const x = b.x || {}, y = b.y || {};
  if (cat.format === 'rr') {
    const ia = x.id, ib = y.id;
    if (!ia || !ib || ia === ib) throw err(400, 'Elige dos luchadores distintos');
    const ms = cat.rounds.flat();
    if (ms.some(m => m.done && [m.a, m.b].some(v => v === ia || v === ib))) throw err(409, 'Uno de los dos ya ha combatido');
    ms.forEach(m => { for (const k of ['a', 'b']) { if (m[k] === ia) m[k] = ib; else if (m[k] === ib) m[k] = ia; } });
    return;
  }
  const r0 = cat.rounds[0];
  const mx = r0.find(m => m.id === x.m), my = r0.find(m => m.id === y.m);
  if (!mx || !my || !['a', 'b'].includes(x.side) || !['a', 'b'].includes(y.side)) throw err(400, 'Solo se pueden mover luchadores de la primera ronda');
  if (mx === my && x.side === y.side) throw err(400, 'Elige dos posiciones distintas');
  const inv = [...new Set([mx, my])];
  for (const m of inv) {
    if (m.done && !m.bye) throw err(409, 'Uno de esos combates ya está jugado');
    if (m.bye) { const nx = cat.rounds[1] && cat.rounds[1][m.idx >> 1]; if (nx && nx.done) throw err(409, 'El combate siguiente ya se ha jugado'); }
  }
  const before = inv.map(m => [m.a, m.b]);
  const tmp = mx[x.side]; mx[x.side] = my[y.side]; my[y.side] = tmp;
  if (inv.some(m => !m.a && !m.b)) {
    inv.forEach((m, i) => { m.a = before[i][0]; m.b = before[i][1]; });
    throw err(400, 'Ese movimiento dejaría un combate sin luchadores');
  }
  inv.forEach(m => {
    if (m.bye) { const nx = cat.rounds[1] && cat.rounds[1][m.idx >> 1]; if (nx) nx[m.idx % 2 ? 'b' : 'a'] = null; }
    m.bye = false; m.done = false; m.winner = null; m.reason = null; m.score = null;
    if (!m.a !== !m.b) { m.bye = true; m.done = true; m.winner = m.a || m.b; m.reason = 'BYE'; advance(cat.rounds, m); }
  });
  number(cat);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', c => { d += c; if (d.length > 1e6) { reject(err(413, 'Cuerpo demasiado grande')); req.destroy(); } });
    req.on('end', () => { try { resolve(d ? JSON.parse(d) : {}); } catch (e) { reject(err(400, 'JSON no válido')); } });
  });
}
function send(res, status, obj) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(obj));
}
const getCat = (t, id) => { const c = t.categories.find(x => x.id === id); if (!c) throw err(404, 'Categoría no encontrada'); return c; };

async function api(req, res, p) {
  const method = req.method;
  let m;
  if (method === 'GET' && p === '/api/torneos') {
    const list = [...torneos.values()].sort((a, b) => a.created - b.created).map(t => ({
      id: t.id, title: t.title, created: t.created, categorias: t.categories.length,
      luchadores: t.categories.reduce((n, c) => n + c.athletes.length, 0) }));
    return send(res, 200, { pinRequired: !!PIN, torneos: list });
  }
  if (method === 'GET' && p === '/api/live') {
    const now = Date.now();
    for (const [k, v] of lives) if (now - v.updated > 15 * 60e3) lives.delete(k);
    return send(res, 200, { now, live: [...lives.values()].sort((a, b) => b.updated - a.updated) });
  }
  if (method === 'GET' && p === '/api/events') {
    req.socket.setTimeout(0); req.socket.setNoDelay(true);
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive', 'x-accel-buffering': 'no' });
    res.write('retry: 2000\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (method !== 'GET' && PIN && req.headers['x-pin'] !== PIN) throw err(401, 'PIN incorrecto');

  if (method === 'POST' && p === '/api/torneos') {
    const b = await parseBody(req);
    const t = { id: uid(), title: String(b.title || '').trim().slice(0, 80) || 'Torneo BJJ', created: Date.now(), categories: [] };
    torneos.set(t.id, t); persist(t);
    return send(res, 200, { ok: true, id: t.id });
  }
  if ((m = p.match(/^\/api\/torneos\/(\w+)$/)) && method === 'DELETE') {
    if (!torneos.has(m[1])) throw err(404, 'Torneo no encontrado');
    const f = files.get(m[1]);
    try { fs.renameSync(f, path.join(TDIR, '_papelera', Date.now() + '_' + path.basename(f))); } catch (e) {}
    torneos.delete(m[1]); files.delete(m[1]);
    for (const r of clients) r.write('event: change\ndata: ' + Date.now() + '\n\n');
    return send(res, 200, { ok: true });
  }

  const tm = p.match(/^\/api\/t\/(\w+)(\/.*)$/);
  if (!tm) throw err(404, 'Ruta no encontrada');
  const t = torneos.get(tm[1]);
  if (!t) throw err(404, 'Torneo no encontrado');
  p = tm[2];

  if (method === 'GET' && p === '/state') return send(res, 200, Object.assign({ pinRequired: !!PIN }, t));
  if (method === 'GET' && p === '/live') {
    const now = Date.now();
    for (const [k, v] of lives) if (now - v.updated > 15 * 60e3) lives.delete(k);
    return send(res, 200, { now, live: [...lives.values()].filter(x => x.t === t.id).sort((a, b) => b.updated - a.updated) });
  }
  if (method === 'POST' && p === '/live') {
    const b = await parseBody(req);
    const cat = getCat(t, String(b.c)), mt = findMatch(cat, String(b.m));
    if (mt.done || !mt.a || !mt.b) throw err(409, 'Combate no activo');
    const th = b.theme || {}, D = { lead: '#fdd835', leadtext: '#1b8a3a', trail: '#000000', trailtext: '#ffffff', adv: '#2ecc71', pen: '#e53935', stall: '#b8960b', accent: '#fdd835', bg: '#1c1c1c' };
    const theme = {}; for (const k in D) theme[k] = ncol(th[k], D[k]);
    const key = t.id + '|' + cat.id + '|' + mt.id, now = Date.now(), prev = lives.get(key);
    // 'since' = momento en que se seleccionó el combate (se conserva mientras siga habiendo actividad)
    const since = prev && now - prev.updated < 30000 ? prev.since : now;
    const q = { t: t.id, c: cat.id, m: mt.id, updated: now, since, dur: cat.duration * 60, title: t.title, cat: cat.name, round: mt.label, num: mt.num,
      time: nint(b.time, 36000), running: !!b.running, stdur: nint(b.stdur, 120) || 20, theme,
      rows: [0, 1].map(i => { const r = (b.rows || [])[i] || {}; return { name: nstr(r.name, 60), club: nstr(r.club, 60), pts: nint(r.pts, 999), adv: nint(r.adv, 99), pen: nint(r.pen, 99), st: nint(r.st, 120), stOn: !!r.stOn, color: ncol(r.color, i ? '#1565c0' : '#d32f2f') }; }) };
    lives.set(key, q);
    broadcastLive(q);
    return send(res, 200, { ok: true });
  }
  if (method === 'POST' && p === '/title') {
    const b = await parseBody(req);
    t.title = String(b.title || '').trim().slice(0, 80) || 'Torneo BJJ';
    persist(t); return send(res, 200, { ok: true });
  }
  if (method === 'POST' && p === '/cat') {
    const b = await parseBody(req);
    const name = String(b.name || '').trim().slice(0, 80);
    if (!name) throw err(400, 'Falta el nombre de la categoría');
    const athletes = (Array.isArray(b.athletes) ? b.athletes : [])
      .map(a => ({ id: uid(), name: String(a.name || '').trim().slice(0, 60), club: String(a.club || '').trim().slice(0, 60) }))
      .filter(a => a.name);
    if (athletes.length < 2) throw err(400, 'Hacen falta al menos 2 luchadores');
    if (athletes.length > 128) throw err(400, 'Máximo 128 luchadores por categoría');
    const cat = { id: uid(), name, format: b.format === 'rr' ? 'rr' : 'elim', bronze: b.format !== 'rr' && !!b.bronze && athletes.length >= 4, duration: Math.min(30, Math.max(1, +b.duration || 5)), athletes, rounds: [] };
    build(cat);
    t.categories.push(cat);
    persist(t); return send(res, 200, { ok: true, id: cat.id });
  }
  if ((m = p.match(/^\/cat\/(\w+)$/)) && method === 'DELETE') {
    getCat(t, m[1]);
    t.categories = t.categories.filter(c => c.id !== m[1]);
    persist(t); return send(res, 200, { ok: true });
  }
  if ((m = p.match(/^\/cat\/(\w+)\/reshuffle$/)) && method === 'POST') {
    const cat = getCat(t, m[1]);
    if (cat.rounds.flat().some(x => x.done && !x.bye)) throw err(409, 'Ya hay combates jugados: no se puede volver a sortear');
    build(cat);
    persist(t); return send(res, 200, { ok: true });
  }
  if ((m = p.match(/^\/cat\/(\w+)\/swap$/)) && method === 'POST') {
    const cat = getCat(t, m[1]);
    swap(cat, await parseBody(req));
    persist(t); return send(res, 200, { ok: true });
  }
  if ((m = p.match(/^\/cat\/(\w+)\/match\/(\w+)\/(result|reopen)$/)) && method === 'POST') {
    const cat = getCat(t, m[1]), mt = findMatch(cat, m[2]);
    if (m[3] === 'result') {
      setResult(cat, mt, await parseBody(req));
      const lkey = t.id + '|' + cat.id + '|' + mt.id, last = lives.get(lkey);
      lives.delete(lkey);
      const A = cat.athletes.find(a => a.id === mt.a), B = cat.athletes.find(a => a.id === mt.b);
      const W = mt.winner && (mt.winner === mt.a ? A : B);
      broadcastLive({ t: t.id, c: cat.id, m: mt.id, ended: true, title: t.title, cat: cat.name, round: mt.label,
        names: [A.name, B.name], winner: W ? { name: W.name, club: W.club } : null, reason: mt.reason, score: mt.score,
        rows: last ? last.rows : null });
    } else reopen(cat, mt);
    persist(t); return send(res, 200, { ok: true });
  }
  throw err(404, 'Ruta no encontrada');
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
function serveStatic(res, p) {
  if (p === '/') p = '/index.html';
  if (p === '/match') p = '/match.html';
  if (p === '/live') p = '/live.html';
  if (p === '/overlay') p = '/overlay.html';
  const f = path.join(PUB, path.normalize(decodeURIComponent(p)));
  if (!f.startsWith(PUB + path.sep)) return send(res, 403, { error: 'Prohibido' });
  fs.readFile(f, (e, buf) => {
    if (e) return send(res, 404, { error: 'No encontrado' });
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(buf);
  });
}

// Latido para que ningún router/antivirus corte las conexiones en tiempo real por inactividad
setInterval(() => { for (const r of clients) r.write(': ping\n\n'); }, 15000);

http.createServer(async (req, res) => {
  try {
    const p = new URL(req.url, 'http://x').pathname;
    if (p.startsWith('/api/')) await api(req, res, p); else serveStatic(res, p);
  } catch (e) {
    if (!res.headersSent) send(res, e.status || 500, { error: e.message });
    else res.end();
  }
}).listen(PORT, '0.0.0.0', () => {
  console.log('\nTatami Live en marcha' + (PIN ? ' (con PIN de organizador)' : ' (sin PIN)'));
  console.log('  Torneos en:   ' + TDIR + '  (' + torneos.size + ' guardados)');
  console.log('  Este equipo:  http://localhost:' + PORT);
  for (const list of Object.values(os.networkInterfaces()))
    for (const i of list) if (i.family === 'IPv4' && !i.internal) console.log('  En tu red:    http://' + i.address + ':' + PORT + '   (público: añade /?view=1)');
  console.log('');
});
