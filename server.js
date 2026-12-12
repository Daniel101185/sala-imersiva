// Sala Imersiva: servidor da sala de aula em 3D (presença ao vivo, painéis, códigos de aluno).
'use strict';
const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const PORT = Number(process.env.PORT || 3000);
const DATA = process.env.DATA_DIR || path.join(__dirname, 'dados');
const UPLOADS = path.join(DATA, 'arquivos');
const SENHA = process.env.SENHA_PROFESSOR || '';
const MAX_UPLOAD = 100 * 1024 * 1024;
if (SENHA.length < 8) { console.error('Defina SENHA_PROFESSOR com 8 caracteres ou mais no arquivo .env'); process.exit(1); }
fs.mkdirSync(UPLOADS, { recursive: true });

// Segredo para assinar as sessões, guardado em disco para sobreviver a reinícios.
const secretFile = path.join(DATA, 'segredo.txt');
if (!fs.existsSync(secretFile)) fs.writeFileSync(secretFile, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
const SECRET = fs.readFileSync(secretFile, 'utf8').trim();

/* ---------- banco de dados ---------- */
const db = new DatabaseSync(path.join(DATA, 'sala.db'));
db.exec(`
CREATE TABLE IF NOT EXISTS alunos (rotulo TEXT PRIMARY KEY, codigo TEXT UNIQUE NOT NULL, turma TEXT, criado INTEGER);
CREATE TABLE IF NOT EXISTS paineis (id TEXT PRIMARY KEY, dados TEXT NOT NULL, atualizado INTEGER);
CREATE TABLE IF NOT EXISTS ajustes (chave TEXT PRIMARY KEY, valor TEXT);
CREATE TABLE IF NOT EXISTS eventos (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, rotulo TEXT, tipo TEXT, detalhe TEXT);
`);
const getAjuste = (k, d) => { const r = db.prepare('SELECT valor FROM ajustes WHERE chave=?').get(k); return r ? r.valor : d; };
const setAjuste = (k, v) => db.prepare('INSERT INTO ajustes(chave,valor) VALUES(?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor').run(k, String(v));
const salaAberta = () => getAjuste('aberta', '0') === '1';
const registroAtivo = () => getAjuste('registro', '0') === '1';
const logEvento = (rotulo, tipo, detalhe = '') => { if (registroAtivo()) db.prepare('INSERT INTO eventos(ts,rotulo,tipo,detalhe) VALUES(?,?,?,?)').run(Date.now(), rotulo, tipo, String(detalhe).slice(0, 200)); };

/* ---------- sessões assinadas ---------- */
const sign = s => s + '.' + crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
function verify(tok) {
  if (typeof tok !== 'string') return null;
  const i = tok.lastIndexOf('.'); if (i < 0) return null;
  const body = tok.slice(0, i);
  const a = Buffer.from(sign(body)), b = Buffer.from(tok);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const parts = body.split(':');
  if (Number(parts[parts.length - 1]) < Date.now()) return null;
  return parts;
}
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(p => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
const isProf = req => { const p = verify(cookies(req).prof); return !!(p && p[0] === 'prof'); };
function aluno(tok) { const p = verify(tok); if (!p || p[0] !== 'aluno') return null; const r = db.prepare('SELECT rotulo FROM alunos WHERE rotulo=?').get(p[1]); return r ? r.rotulo : null; }

/* ---------- utilidades ---------- */
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const novoCodigo = () => { let s = ''; const b = crypto.randomBytes(6); for (let i = 0; i < 6; i++) s += CODE_CHARS[b[i] % CODE_CHARS.length]; return s.slice(0, 3) + '-' + s.slice(3); };
const PANEL_IDS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];
const limpaPainel = d => ({
  title: String(d && d.title || '').slice(0, 80),
  text: String(d && d.text || '').slice(0, 1500),
  media: typeof (d && d.media) === 'string' && /^[a-f0-9]{24}\.(mp4|webm|png|jpg|webp|gif|pdf)$/.test(d.media) ? d.media : '',
  kind: d && ['video', 'image', 'pdf'].includes(d.kind) ? d.kind : '',
  pg: Math.max(1, Math.min(999, Math.floor(Number(d && d.pg) || 1)))
});
const todosPaineis = () => Object.fromEntries(db.prepare('SELECT id,dados FROM paineis').all().map(r => [r.id, JSON.parse(r.dados)]));
const TIPOS = { 'video/mp4': ['mp4', 'video'], 'video/webm': ['webm', 'video'], 'image/png': ['png', 'image'], 'image/jpeg': ['jpg', 'image'], 'image/webp': ['webp', 'image'], 'image/gif': ['gif', 'image'], 'application/pdf': ['pdf', 'pdf'] };

/* ---------- HTTP ---------- */
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 'loopback, uniquelocal');
app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); res.set('Referrer-Policy', 'same-origin'); next(); });
app.use(express.json({ limit: '64kb' }));
const soProf = (req, res, next) => isProf(req) ? next() : res.status(401).json({ erro: 'Entre como professor.' });

// limite simples de tentativas de senha/código por IP
const tentativas = new Map();
function limitar(req, res, next) {
  const k = req.ip, now = Date.now(), t = (tentativas.get(k) || []).filter(x => now - x < 60000);
  if (t.length >= 15) return res.status(429).json({ erro: 'Muitas tentativas. Espere um minuto.' });
  t.push(now); tentativas.set(k, t); next();
}

app.get('/api/eu', (req, res) => res.json({ professor: isProf(req), aberta: salaAberta() }));

app.post('/api/professor/login', limitar, (req, res) => {
  const s = String(req.body && req.body.senha || '');
  const a = crypto.createHash('sha256').update(s).digest(), b = crypto.createHash('sha256').update(SENHA).digest();
  if (!crypto.timingSafeEqual(a, b)) return res.status(401).json({ erro: 'Senha incorreta.' });
  const tok = sign('prof:' + (Date.now() + 12 * 3600e3));
  const secure = req.secure ? '; Secure' : '';
  res.set('Set-Cookie', `prof=${encodeURIComponent(tok)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200${secure}`).json({ ok: true });
});
app.post('/api/professor/logout', (req, res) => res.set('Set-Cookie', 'prof=; Path=/; Max-Age=0').json({ ok: true }));

app.get('/api/professor/estado', soProf, (req, res) => res.json({
  aberta: salaAberta(), registro: registroAtivo(),
  alunos: db.prepare('SELECT rotulo,codigo,turma FROM alunos ORDER BY turma,rotulo').all(),
  online: [...pessoas.values()].map(p => p.rotulo),
  eventos: db.prepare('SELECT COUNT(*) n FROM eventos').get().n
}));
app.post('/api/professor/sala', soProf, (req, res) => {
  const abrir = !!(req.body && req.body.aberta);
  setAjuste('aberta', abrir ? '1' : '0');
  if (!abrir) for (const p of pessoas.values()) if (!p.prof) p.ws.close(4003, 'sala fechada');
  res.json({ aberta: abrir });
});
app.post('/api/professor/registro', soProf, (req, res) => { setAjuste('registro', req.body && req.body.ativo ? '1' : '0'); broadcast({ t: 'registro', ativo: registroAtivo() }); res.json({ registro: registroAtivo() }); });
app.post('/api/professor/alunos', soProf, (req, res) => {
  const turma = String(req.body && req.body.turma || 'T1').replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase() || 'T1';
  const n = Math.max(1, Math.min(60, Number(req.body && req.body.quantidade) || 1));
  const existentes = db.prepare('SELECT rotulo FROM alunos WHERE turma=?').all(turma).map(r => Number(r.rotulo.split('-').pop()) || 0);
  let next = existentes.length ? Math.max(...existentes) + 1 : 1;
  const ins = db.prepare('INSERT INTO alunos(rotulo,codigo,turma,criado) VALUES(?,?,?,?)');
  for (let i = 0; i < n; i++) {
    let ok = false;
    while (!ok) { try { ins.run(`${turma}-${String(next).padStart(2, '0')}`, novoCodigo(), turma, Date.now()); ok = true; } catch (e) { if (!/UNIQUE/.test(e.message)) throw e; } }
    next++;
  }
  res.json({ ok: true });
});
app.delete('/api/professor/alunos/:rotulo', soProf, (req, res) => {
  db.prepare('DELETE FROM alunos WHERE rotulo=?').run(req.params.rotulo);
  for (const p of pessoas.values()) if (p.rotulo === req.params.rotulo) p.ws.close(4003, 'código removido');
  res.json({ ok: true });
});
app.get('/api/professor/eventos.csv', soProf, (req, res) => {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = db.prepare('SELECT ts,rotulo,tipo,detalhe FROM eventos ORDER BY id').all();
  const csv = 'data_hora,aluno,tipo,detalhe\n' + rows.map(r => [new Date(r.ts).toISOString(), r.rotulo, r.tipo, r.detalhe].map(q).join(',')).join('\n');
  res.set('Content-Type', 'text/csv; charset=utf-8').set('Content-Disposition', 'attachment; filename="registro-sala.csv"').send('﻿' + csv);
});
app.delete('/api/professor/eventos', soProf, (req, res) => { db.exec('DELETE FROM eventos'); res.json({ ok: true }); });

app.post('/api/entrar', limitar, (req, res) => {
  const codigo = String(req.body && req.body.codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const fmt = codigo.slice(0, 3) + '-' + codigo.slice(3, 6);
  const r = db.prepare('SELECT rotulo FROM alunos WHERE codigo=?').get(fmt);
  if (!r) return res.status(401).json({ erro: 'Código não encontrado. Confira com o professor.' });
  if (!salaAberta()) return res.status(403).json({ erro: 'A sala ainda está fechada. Aguarde o professor abrir.' });
  res.json({ token: sign('aluno:' + r.rotulo + ':' + (Date.now() + 8 * 3600e3)), rotulo: r.rotulo });
});

app.post('/api/paineis/:id', soProf, (req, res) => {
  if (!PANEL_IDS.includes(req.params.id)) return res.status(404).end();
  const d = limpaPainel(req.body);
  db.prepare('INSERT INTO paineis(id,dados,atualizado) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET dados=excluded.dados, atualizado=excluded.atualizado').run(req.params.id, JSON.stringify(d), Date.now());
  broadcast({ t: 'painel', id: req.params.id, dados: d });
  res.json({ ok: true });
});
// troca só a página do PDF (slides), sem reenviar o resto do painel
app.post('/api/paineis/:id/pagina', soProf, (req, res) => {
  if (!PANEL_IDS.includes(req.params.id)) return res.status(404).end();
  const r = db.prepare('SELECT dados FROM paineis WHERE id=?').get(req.params.id);
  if (!r) return res.status(404).json({ erro: 'Painel sem conteúdo.' });
  const d = limpaPainel(Object.assign(JSON.parse(r.dados), { pg: req.body && req.body.pg }));
  db.prepare('UPDATE paineis SET dados=?, atualizado=? WHERE id=?').run(JSON.stringify(d), Date.now(), req.params.id);
  broadcast({ t: 'painel', id: req.params.id, dados: d });
  res.json({ ok: true, pg: d.pg });
});
app.delete('/api/paineis/:id', soProf, (req, res) => {
  db.prepare('DELETE FROM paineis WHERE id=?').run(req.params.id);
  broadcast({ t: 'painel', id: req.params.id, dados: null });
  res.json({ ok: true });
});

app.put('/api/upload', soProf, (req, res) => {
  const tipo = TIPOS[String(req.headers['content-type'] || '').split(';')[0]];
  if (!tipo) return res.status(415).json({ erro: 'Use PDF, MP4, WebM, PNG, JPG, WebP ou GIF.' });
  if (Number(req.headers['content-length'] || 0) > MAX_UPLOAD) return res.status(413).json({ erro: 'O arquivo passa de 100 MB.' });
  const nome = crypto.randomBytes(12).toString('hex') + '.' + tipo[0];
  const destino = path.join(UPLOADS, nome), tmp = destino + '.parte';
  const out = fs.createWriteStream(tmp);
  let total = 0, falhou = false;
  const abortar = (code, msg) => { if (falhou) return; falhou = true; out.destroy(); fs.rm(tmp, { force: true }, () => {}); if (!res.headersSent) res.status(code).json({ erro: msg }); };
  req.on('data', ch => { total += ch.length; if (total > MAX_UPLOAD) { abortar(413, 'O arquivo passa de 100 MB.'); req.destroy(); } });
  req.on('error', () => abortar(400, 'Envio interrompido.'));
  out.on('error', () => abortar(500, 'Não foi possível gravar o arquivo.'));
  out.on('finish', () => { if (falhou) return; fs.rename(tmp, destino, e => e ? abortar(500, 'Falha ao salvar.') : res.json({ id: nome, kind: tipo[1] })); });
  req.pipe(out);
});

app.use('/arquivos', express.static(UPLOADS, { maxAge: '7d', index: false, fallthrough: false }));
app.get('/professor', (req, res) => res.sendFile(path.join(__dirname, 'public', 'professor.html')));
app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html', maxAge: '1h' }));

/* ---------- tempo real ---------- */
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8192 });
const pessoas = new Map(); // id -> {ws, rotulo, prof, av}
function broadcast(msg, exceto) { const s = JSON.stringify(msg); for (const [id, p] of pessoas) if (id !== exceto && p.ws.readyState === 1) p.ws.send(s); }

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://x');
  const prof = isProf(req);
  const rotulo = prof ? 'PROFESSOR' : aluno(url.searchParams.get('token'));
  if (!rotulo) return ws.close(4001, 'sem acesso');
  if (!prof && !salaAberta()) return ws.close(4003, 'sala fechada');
  const id = crypto.randomBytes(6).toString('hex');
  const eu = { ws, rotulo, prof, av: null, emoTs: 0, vivo: true };
  pessoas.set(id, eu);
  logEvento(rotulo, 'entrou');
  ws.send(JSON.stringify({ t: 'oi', id, professor: prof, registro: registroAtivo(), paineis: todosPaineis(),
    pessoas: [...pessoas].filter(([k, p]) => k !== id && p.av).map(([k, p]) => ({ id: k, av: p.av })) }));
  ws.on('pong', () => { eu.vivo = true; });
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || m.t !== 'p' || !m.av || typeof m.av !== 'object' || Array.isArray(m.av)) return;
    eu.av = m.av;
    const e = m.av.emo;
    if (e && typeof e === 'object' && e.ts !== eu.emoTs) { eu.emoTs = e.ts; logEvento(rotulo, 'reacao', String(e.k || '')); }
    broadcast({ t: 'p', id, av: m.av }, id);
  });
  ws.on('close', () => { pessoas.delete(id); broadcast({ t: 'saiu', id }); logEvento(rotulo, 'saiu'); });
});
setInterval(() => { for (const p of pessoas.values()) { if (!p.vivo) { p.ws.terminate(); continue; } p.vivo = false; try { p.ws.ping(); } catch {} } }, 30000);

server.listen(PORT, () => console.log(`Sala Imersiva rodando na porta ${PORT}`));
