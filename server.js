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
CREATE TABLE IF NOT EXISTS posicoes (ts INTEGER, rotulo TEXT, x REAL, z REAL);
`);
// colunas acrescentadas depois da primeira versão
for (const [t, c] of [['eventos', 'alvo TEXT'], ['eventos', 'papel TEXT'], ['eventos', 'duracao REAL'], ['alunos', 'avatar TEXT'], ['eventos', 'grupo TEXT']]) { try { db.exec(`ALTER TABLE ${t} ADD COLUMN ${c}`); } catch {} }
const getAjuste = (k, d) => { const r = db.prepare('SELECT valor FROM ajustes WHERE chave=?').get(k); return r ? r.valor : d; };
const setAjuste = (k, v) => db.prepare('INSERT INTO ajustes(chave,valor) VALUES(?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor').run(k, String(v));
const salaAberta = () => getAjuste('aberta', '0') === '1';
const registroAtivo = () => getAjuste('registro', '0') === '1';
// texto do chat: só com o registro ligado e esta opção marcada (precisa estar previsto no TCLE/TALE)
const chatGravado = () => registroAtivo() && getAjuste('registro_chat', '0') === '1';
// tipo: entrou, saiu, reacao, cartao, mensagem, proximidade, ajuda_atendida, chamar_turma, atencao, aviso, rotina, quadro...
// alvo: com quem (rótulo, TURMA ou vazio); papel: iniciativa, resposta, aproximou-se; duracao em segundos
const logEvento = (rotulo, tipo, detalhe = '', alvo = '', papel = '', duracao = null, ts = Date.now(), grupo = null) => {
  const g = grupo == null ? (typeof grupoDe === 'function' ? grupoDe(rotulo) : 0) : grupo;
  if (registroAtivo()) db.prepare('INSERT INTO eventos(ts,rotulo,tipo,detalhe,alvo,papel,duracao,grupo) VALUES(?,?,?,?,?,?,?,?)').run(ts, rotulo, tipo, String(detalhe).slice(0, 240), alvo || '', papel || '', duracao, g ? 'Grupo ' + g : '');
};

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
// papel do adulto: professora regente ou pesquisador (mesma senha, rótulos diferentes no registro)
const PAPEIS = { professora: 'PROFESSORA', pesquisador: 'PESQUISADOR' };
const profPapel = req => { const p = verify(cookies(req).prof); if (!p || p[0] !== 'prof') return null; return p.length === 3 && PAPEIS[p[1]] ? p[1] : 'professora'; };
const isProf = req => !!profPapel(req);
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
// código de aluno: a turma inteira entra pela mesma internet da escola, então só contam os códigos errados
const codigosErrados = new Map();
const recentes = k => { const now = Date.now(), t = (codigosErrados.get(k) || []).filter(x => now - x < 60000); if (t.length) codigosErrados.set(k, t); else codigosErrados.delete(k); return t; };
function limitar(req, res, next) {
  const k = req.ip, now = Date.now(), t = (tentativas.get(k) || []).filter(x => now - x < 60000);
  if (t.length >= 15) return res.status(429).json({ erro: 'Muitas tentativas. Espere um minuto.' });
  t.push(now); tentativas.set(k, t); next();
}

app.get('/api/eu', (req, res) => { const p = profPapel(req); res.json({ professor: !!p, papel: p, aberta: salaAberta() }); });

app.post('/api/professor/login', limitar, (req, res) => {
  const s = String(req.body && req.body.senha || '');
  const a = crypto.createHash('sha256').update(s).digest(), b = crypto.createHash('sha256').update(SENHA).digest();
  if (!crypto.timingSafeEqual(a, b)) return res.status(401).json({ erro: 'Senha incorreta.' });
  const papel = PAPEIS[req.body && req.body.papel] ? req.body.papel : 'professora';
  const tok = sign('prof:' + papel + ':' + (Date.now() + 12 * 3600e3));
  const secure = req.secure ? '; Secure' : '';
  res.set('Set-Cookie', `prof=${encodeURIComponent(tok)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200${secure}`).json({ ok: true });
});
app.post('/api/professor/logout', (req, res) => res.set('Set-Cookie', 'prof=; Path=/; Max-Age=0').json({ ok: true }));

app.get('/api/professor/estado', soProf, (req, res) => res.json({
  aberta: salaAberta(), registro: registroAtivo(), chat: getAjuste('registro_chat', '0') === '1',
  alunos: db.prepare('SELECT rotulo,codigo,turma FROM alunos ORDER BY turma,rotulo').all(),
  online: [...pessoas.values()].map(p => p.rotulo),
  rotina: lerJSON('rotina', ROTINA_PADRAO), quadro: lerJSON('quadro', QUADRO_PADRAO), posicoes: db.prepare('SELECT COUNT(*) n FROM posicoes').get().n,
  eventos: db.prepare('SELECT COUNT(*) n FROM eventos').get().n
}));
app.post('/api/professor/sala', soProf, (req, res) => {
  const abrir = !!(req.body && req.body.aberta);
  setAjuste('aberta', abrir ? '1' : '0');
  if (!abrir) for (const p of pessoas.values()) if (!p.prof) p.ws.close(4003, 'sala fechada');
  res.json({ aberta: abrir });
});
app.post('/api/professor/registro', soProf, (req, res) => {
  if (req.body && 'ativo' in req.body) setAjuste('registro', req.body.ativo ? '1' : '0');
  if (req.body && 'chat' in req.body) setAjuste('registro_chat', req.body.chat ? '1' : '0');
  broadcast({ t: 'registro', ativo: registroAtivo(), chat: chatGravado() }); res.json({ registro: registroAtivo(), chat: getAjuste('registro_chat', '0') === '1' });
});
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
// planilhas para a análise: separador ponto e vírgula e vírgula decimal, como o Excel em português espera
const csvq = v => typeof v === 'number' ? String(v).replace('.', ',') : '"' + String(v ?? '').replace(/"/g, '""') + '"';
const dataBR = ts => new Date(ts).toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' });
function enviarCSV(res, nome, cab, linhas) { res.set('Content-Type', 'text/csv; charset=utf-8').set('Content-Disposition', `attachment; filename="${nome}"`).send('\ufeff' + [cab.join(';'), ...linhas.map(l => l.map(csvq).join(';'))].join('\r\n')); }
app.get('/api/professor/eventos.csv', soProf, (req, res) => {
  const rows = db.prepare('SELECT ts,rotulo,tipo,alvo,papel,duracao,detalhe,grupo FROM eventos ORDER BY ts,id').all();
  enviarCSV(res, 'registro-eventos.csv', ['data_hora', 'participante', 'grupo', 'tipo', 'com_quem', 'papel', 'duracao_s', 'detalhe'],
    rows.map(r => [dataBR(r.ts), r.rotulo, r.grupo || '', r.tipo, r.alvo || '', r.papel || '', r.duracao == null ? '' : Math.round(r.duracao * 10) / 10, r.detalhe || '']));
});
// resumo por par: tempo juntos, episódios de proximidade, iniciativas e respostas em cada direção
app.get('/api/professor/interacoes.csv', soProf, (req, res) => {
  const pares = new Map();
  const par = (a, b) => { const [x, y] = [a, b].sort(); const k = x + '|' + y; if (!pares.has(k)) pares.set(k, { a: x, b: y, ep: 0, tempo: 0, apA: 0, apB: 0, iniA: 0, resA: 0, iniB: 0, resB: 0 }); return pares.get(k); };
  for (const r of db.prepare("SELECT rotulo,tipo,alvo,papel,duracao FROM eventos WHERE alvo<>'' AND alvo<>'TURMA' AND alvo<>'ADULTOS' AND alvo NOT LIKE 'GRUPO %'").all()) {
    const p = par(r.rotulo, r.alvo), deA = r.rotulo === p.a;
    if (r.tipo === 'proximidade') { p.ep++; p.tempo += r.duracao || 0; if (deA) p.apA++; else p.apB++; }
    else if (['mensagem', 'reacao', 'cartao'].includes(r.tipo)) { if (r.papel === 'resposta') { if (deA) p.resA++; else p.resB++; } else { if (deA) p.iniA++; else p.iniB++; } }
  }
  enviarCSV(res, 'resumo-interacoes.csv', ['participante_A', 'participante_B', 'episodios_proximidade', 'tempo_proximos_s', 'A_se_aproximou', 'B_se_aproximou', 'A_iniciou', 'A_respondeu', 'B_iniciou', 'B_respondeu'],
    [...pares.values()].sort((x, y) => (x.a + x.b).localeCompare(y.a + y.b)).map(p => [p.a, p.b, p.ep, Math.round(p.tempo), p.apA, p.apB, p.iniA, p.resA, p.iniB, p.resB]));
});
app.get('/api/professor/posicoes.csv', soProf, (req, res) => {
  const rows = db.prepare('SELECT ts,rotulo,x,z FROM posicoes ORDER BY ts').all();
  enviarCSV(res, 'registro-posicoes.csv', ['data_hora', 'participante', 'x_m', 'z_m'], rows.map(r => [dataBR(r.ts), r.rotulo, r.x, r.z]));
});
app.delete('/api/professor/eventos', soProf, (req, res) => { db.exec('DELETE FROM eventos; DELETE FROM posicoes;'); res.json({ ok: true }); });
// rotina da aula e quadro de atividade (também editáveis de dentro da sala)
app.post('/api/professor/rotina', soProf, (req, res) => { const r = definirRotina(req.body, profPapel(req)); res.json(r); });
app.post('/api/professor/quadro', soProf, (req, res) => { const q = definirQuadro(req.body, profPapel(req)); res.json(q); });

app.post('/api/entrar', (req, res) => {
  const errados = recentes(req.ip);
  if (errados.length >= 40) return res.status(429).json({ erro: 'Muitos códigos errados. Espere um minuto.' });
  const codigo = String(req.body && req.body.codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const fmt = codigo.slice(0, 3) + '-' + codigo.slice(3, 6);
  const r = db.prepare('SELECT rotulo FROM alunos WHERE codigo=?').get(fmt);
  if (!r) { errados.push(Date.now()); codigosErrados.set(req.ip, errados); }
  if (!r) return res.status(401).json({ erro: 'Código não encontrado. Confira com o professor.' });
  if (!salaAberta()) return res.status(403).json({ erro: 'A sala ainda está fechada. Aguarde o professor abrir.' });
  res.json({ token: sign('aluno:' + r.rotulo + ':' + (Date.now() + 8 * 3600e3)), rotulo: r.rotulo, lugar: lugarDe(r.rotulo), avatar: avatarDe(r.rotulo) });
});
// avatar guardado (só a aparência; o nome que aparece na sala fica no navegador do aluno)
app.get('/api/meu-avatar', (req, res) => {
  const p = profPapel(req); if (p) return res.json({ rotulo: PAPEIS[p], lugar: 0, avatar: avatarDe(PAPEIS[p]) });
  const rot = aluno(String(req.headers['x-token'] || '')); if (!rot) return res.status(401).json({ erro: 'Sem acesso.' });
  res.json({ rotulo: rot, lugar: lugarDe(rot), avatar: avatarDe(rot) });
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

/* ---------- estado da aula ---------- */
const lerJSON = (k, d) => { try { return JSON.parse(getAjuste(k, '')) || d; } catch { return d; } };
const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const ROTINA_PADRAO = { itens: ['Chegada e boas-vindas', 'Atividade nos painéis', 'Pausa na roda', 'Conversa final'], atual: 0 };
const QUADRO_PADRAO = { titulo: 'Separe os objetos', colunas: ['Levo na mochila', 'Fica em casa'], cartoes: ['Caderno', 'Lápis', 'Travesseiro', 'Garrafa de água', 'Televisão', 'Estojo'].map((t, i) => ({ id: 'c' + i, t, col: -1 })) };
function definirRotina(b, papel) {
  const atual = lerJSON('rotina', ROTINA_PADRAO);
  const itens = Array.isArray(b && b.itens) ? b.itens.map(x => txt(x, 60)).filter(Boolean).slice(0, 10) : atual.itens;
  const r = { itens, atual: Math.max(0, Math.min(itens.length - 1, Math.floor(Number(b && b.atual)) || 0)) };
  setAjuste('rotina', JSON.stringify(r)); broadcast({ t: 'rotina', rotina: r });
  logEvento(PAPEIS[papel] || 'PROFESSORA', 'rotina', `etapa ${r.atual + 1}: ${r.itens[r.atual] || ''}`, 'TURMA');
  return r;
}
function definirQuadro(b, papel) {
  const colunas = (Array.isArray(b && b.colunas) ? b.colunas : []).map(x => txt(x, 30)).filter(Boolean).slice(0, 4);
  const cartoes = (Array.isArray(b && b.cartoes) ? b.cartoes : []).map(x => txt(typeof x === 'object' ? x.t : x, 40)).filter(Boolean).slice(0, 16).map((t, i) => ({ id: 'c' + i, t, col: -1 }));
  const q = { titulo: txt(b && b.titulo, 60) || 'Atividade', colunas: colunas.length ? colunas : ['Grupo 1', 'Grupo 2'], cartoes };
  setAjuste('quadro', JSON.stringify(q)); broadcast({ t: 'quadro', quadro: q });
  logEvento(PAPEIS[papel] || 'PROFESSORA', 'quadro_novo', q.titulo, 'TURMA');
  return q;
}
// lugar na sala: T1-01 senta na carteira 1, T1-02 na 2... até 30; do 31 em diante o aluno entra sem carteira fixa (0), para dois não ficarem no mesmo lugar
// as posições têm de ser as mesmas de DESKS, RODA e CALMO em public/index.html
const CARTEIRAS_X = [-9.4, -6.2, -3, 3, 6.2, 9.4], CARTEIRAS_Z = [-4.2, -1.2, 1.8, 4.8, 7.8], RODA = { x: 0, z: 14.4 }, CALMO = { x: -11.2, z: 14.2 };
const N_CARTEIRAS = CARTEIRAS_X.length * CARTEIRAS_Z.length, MAX_GRUPOS = 15;
const lugarDe = rot => { const n = Number(String(rot).split('-').pop()); return n > 0 && n <= N_CARTEIRAS ? n : 0; };
const AV_CAMPOS = ['t', 'g', 'h', 'c', 'l', 'f', 'k', 'hc', 'cc', 'lc', 'a', 'rb', 'rl', 'rt', 'rp', 'rs', 'fc', 's', 'rc'];
const soAparencia = av => Object.fromEntries(AV_CAMPOS.map(k => [k, txt(av && av[k], 40)]));
function avatarDe(rot) {
  if (PAPEIS[String(rot).toLowerCase()] || rot === 'PROFESSORA' || rot === 'PESQUISADOR') return lerJSON('avatar_' + rot, null);
  const r = db.prepare('SELECT avatar FROM alunos WHERE rotulo=?').get(rot); try { return r && r.avatar ? JSON.parse(r.avatar) : null; } catch { return null; }
}
function salvarAvatar(rot, av) {
  const j = JSON.stringify(soAparencia(av));
  if (rot === 'PROFESSORA' || rot === 'PESQUISADOR') setAjuste('avatar_' + rot, j); else db.prepare('UPDATE alunos SET avatar=? WHERE rotulo=?').run(j, rot);
}

/* ---------- tempo real ---------- */
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16384 });
const pessoas = new Map(); // id -> {ws, rotulo, prof, av, ...}
function broadcast(msg, exceto) { const s = JSON.stringify(msg); for (const [id, p] of pessoas) if (id !== exceto && p.ws.readyState === 1) p.ws.send(s); }
function paraAdultos(msg) { const s = JSON.stringify(msg); for (const p of pessoas.values()) if (p.prof && p.ws.readyState === 1) p.ws.send(s); }
let atencao = false;
// gravação da tela: o vídeo é feito e salvo no computador do pesquisador; o servidor só guarda quem está gravando, para avisar a turma
const gravando = new Set(); // ids de conexão
const msgGravacao = () => ({ t: 'gravacao', ativo: gravando.size > 0, agora: Date.now() });
function marcarGravacao(id, eu, on) {
  if (gravando.has(id) === on) return;
  if (on) gravando.add(id); else gravando.delete(id);
  broadcast(msgGravacao()); logEvento(eu.rotulo, 'gravacao', on ? 'gravação da tela iniciada' : 'gravação da tela encerrada', 'TURMA');
}
const ajudas = new Map(); // id do pedido -> {id, de (id da conexão), rotulo, nome, ts}
const listaAjudas = () => [...ajudas.values()].map(a => ({ id: a.id, de: a.de, nome: a.nome, ts: a.ts }));
function pedirAjuda(id, eu, via = 'reação') {
  logEvento(eu.rotulo, 'pedido_ajuda', 'pelo botão de ' + via, 'ADULTOS', 'iniciativa');
  for (const a of ajudas.values()) if (a.de === id) return; // um pedido aberto por pessoa
  const a = { id: crypto.randomBytes(4).toString('hex'), de: id, rotulo: eu.rotulo, nome: txt(eu.av && eu.av.n, 20) || eu.rotulo, ts: Date.now() };
  ajudas.set(a.id, a); paraAdultos({ t: 'ajudas', lista: listaAjudas() });
}

/* atos de comunicação: a quem se dirigem e se iniciam ou respondem uma troca */
const JANELA_RESPOSTA = 30000;
const ultimoAto = new Map(); // 'A>B' -> ts do último ato de A dirigido a B
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function alvoDoAto(id, eu, para) {
  if (para && pessoas.has(para) && para !== id && pessoas.get(para).av) return pessoas.get(para);
  let melhor = null, md = 3;
  for (const [k, p] of pessoas) { if (k === id || !p.av || p.x == null) continue; const d = dist(eu, p); if (d < md) { md = d; melhor = p; } }
  return melhor;
}
/* grupos de conversa: rótulo -> número do grupo (0 = sem grupo); a professora define, e o chat de quem tem grupo só chega ao grupo e aos adultos */
let grupos = lerJSON('grupos', {});
const grupoDe = rot => Number(grupos[rot]) || 0;
const ultimaFalaGrupo = new Map(); // grupo -> {rotulo, ts}
function listaGrupos() { const o = {}; for (const [k, p] of pessoas) o[k] = p.prof ? 0 : grupoDe(p.rotulo); return o; }
function salvarGrupos(papel, detalhe) { setAjuste('grupos', JSON.stringify(grupos)); broadcast({ t: 'grupos', lista: listaGrupos() }); if (detalhe) logEvento(PAPEIS[papel] || 'PROFESSORA', 'grupos', detalhe, 'TURMA', '', null, Date.now(), 0); }
function registrarAto(id, eu, tipo, detalhe, para) {
  const g = eu.prof ? 0 : grupoDe(eu.rotulo);
  if (tipo === 'mensagem' && g && !(para && pessoas.has(para))) {
    const ult = ultimaFalaGrupo.get(g), agora = Date.now();
    const resposta = ult && ult.rotulo !== eu.rotulo && agora - ult.ts < JANELA_RESPOSTA;
    ultimaFalaGrupo.set(g, { rotulo: eu.rotulo, ts: agora });
    logEvento(eu.rotulo, tipo, detalhe, 'GRUPO ' + g, resposta ? 'resposta' : 'iniciativa');
    return;
  }
  const alvo = alvoDoAto(id, eu, para), agora = Date.now();
  if (!alvo) { logEvento(eu.rotulo, tipo, detalhe, 'TURMA', 'iniciativa'); return; }
  const resposta = agora - (ultimoAto.get(alvo.rotulo + '>' + eu.rotulo) || 0) < JANELA_RESPOSTA;
  ultimoAto.set(eu.rotulo + '>' + alvo.rotulo, agora);
  logEvento(eu.rotulo, tipo, detalhe + (para && pessoas.has(para) ? '' : ' (alvo: quem estava mais perto)'), alvo.rotulo, resposta ? 'resposta' : 'iniciativa');
}

/* proximidade: episódios com 2 m ou menos por pelo menos 3 s; quem andou mais na aproximação "aproximou-se" */
const PERTO = 2, LONGE = 2.5, MIN_EP = 3000;
const pares = new Map(); // 'idA|idB' -> {ini, ativo, quem, ultimoPerto}
// quanto a pessoa andou nos últimos ms: posição agora menos a posição que ela tinha ms atrás
function deslocamento(p, ms) { const h = p.hist || [], lim = Date.now() - ms; if (!h.length) return 0; let velho = h[0]; for (const e of h) { if (e.t <= lim) velho = e; else break; } const u = h[h.length - 1]; return Math.hypot(u.x - velho.x, u.z - velho.z); }
function fecharPar(k, st, agora) {
  if (st.ativo) { const [a, b] = k.split('|'), pa = st.ra, pb = st.rb; const quem = st.quem === a ? pa : pb, outro = st.quem === a ? pb : pa;
    logEvento(quem, 'proximidade', 'até 2 m de distância', outro, 'aproximou-se', (st.ultimoPerto - st.ini) / 1000, st.ini); }
  pares.delete(k);
}
setInterval(() => {
  const agora = Date.now(), vivos = [...pessoas].filter(([, p]) => p.av && p.x != null);
  const vistos = new Set();
  for (let i = 0; i < vivos.length; i++) for (let j = i + 1; j < vivos.length; j++) {
    const [ia, a] = vivos[i], [ib, b] = vivos[j]; const k = ia < ib ? ia + '|' + ib : ib + '|' + ia; vistos.add(k);
    const d = dist(a, b); let st = pares.get(k);
    if (d <= PERTO) {
      if (!st) { const [x, y] = k.split('|'); const px = pessoas.get(x), py = pessoas.get(y); st = { ini: agora, ativo: false, ra: px.rotulo, rb: py.rotulo, quem: deslocamento(px, 2000) >= deslocamento(py, 2000) ? x : y }; pares.set(k, st); }
      st.ultimoPerto = agora; if (!st.ativo && agora - st.ini >= MIN_EP) st.ativo = true;
    } else if (st && (d > LONGE || agora - st.ultimoPerto > 2000)) fecharPar(k, st, agora);
  }
  for (const [k, st] of pares) if (!vistos.has(k)) fecharPar(k, st, agora);
}, 1000);
// posição de cada participante a cada 10 s, para mapas de ocupação da sala
setInterval(() => { if (!registroAtivo()) return; const ins = db.prepare('INSERT INTO posicoes(ts,rotulo,x,z) VALUES(?,?,?,?)'), agora = Date.now();
  for (const p of pessoas.values()) if (p.av && p.x != null) ins.run(agora, p.rotulo, Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100); }, 10000);

// nome do lugar onde a pessoa sentou, pela posição (as mesmas coordenadas da sala)
function lugarSentado(p) {
  if (dist(p, RODA) < 2.8) return 'roda de conversa';
  if (dist(p, CALMO) < 2.6) return 'cantinho calmo';
  const xs = CARTEIRAS_X, zs = CARTEIRAS_Z;
  for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) if (Math.abs(p.x - xs[i]) < 0.4 && Math.abs(p.z - (zs[j] + 0.6)) < 0.4) return 'carteira ' + (j * xs.length + i + 1);
  return 'chão';
}
// presença para cada pessoa; a fala do chat de quem está num grupo só vai ao grupo, aos adultos e a quem foi chamado pelo nome
function enviarPresenca(id, eu) {
  const g = eu.prof ? 0 : grupoDe(eu.rotulo), say = eu.av && eu.av.say;
  const cheio = JSON.stringify({ t: 'p', id, av: eu.av, lugar: eu.lugar, grupo: g, adulto: eu.prof });
  let semFala = null, comRotulo = null; // o rótulo (T1-03) só vai ao pesquisador: na gravação ele aparece no lugar do nome
  for (const [k, q] of pessoas) {
    if (k === id || q.ws.readyState !== 1) continue;
    const ve = !g || !say || q.prof || grupoDe(q.rotulo) === g || (say && say.to === k);
    if (q.papel === 'pesquisador') { if (!comRotulo) comRotulo = JSON.stringify({ t: 'p', id, av: eu.av, lugar: eu.lugar, grupo: g, adulto: eu.prof, rot: eu.rotulo }); q.ws.send(comRotulo); }
    else if (ve) q.ws.send(cheio);
    else { if (!semFala) { const av = Object.assign({}, eu.av); delete av.say; semFala = JSON.stringify({ t: 'p', id, av, lugar: eu.lugar, grupo: g, adulto: eu.prof }); } q.ws.send(semFala); }
  }
}
const num = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0; };
const DESTINOS = ['roda', 'calmo', 'lugares', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://x');
  const papel = profPapel(req), prof = !!papel;
  const rotulo = prof ? PAPEIS[papel] : aluno(url.searchParams.get('token'));
  if (!rotulo) return ws.close(4001, 'sem acesso');
  if (!prof && !salaAberta()) return ws.close(4003, 'sala fechada');
  const id = crypto.randomBytes(6).toString('hex');
  const eu = { ws, rotulo, prof, papel, av: null, emoTs: 0, sayTs: 0, cardTs: 0, vivo: true, lugar: prof ? 0 : lugarDe(rotulo), avJson: '', hist: [] };
  pessoas.set(id, eu);
  logEvento(rotulo, 'entrou');
  ws.send(JSON.stringify({ t: 'oi', id, professor: prof, papel, registro: registroAtivo(), chat: chatGravado(), gravacao: gravando.size > 0, paineis: todosPaineis(), atencao,
    rotina: lerJSON('rotina', ROTINA_PADRAO), quadro: lerJSON('quadro', QUADRO_PADRAO), ajudas: prof ? listaAjudas() : [],
    meuGrupo: prof ? 0 : grupoDe(rotulo), grupos: listaGrupos(),
    pessoas: [...pessoas].filter(([k, p]) => k !== id && p.av).map(([k, p]) => ({ id: k, av: p.av, lugar: p.lugar, grupo: p.prof ? 0 : grupoDe(p.rotulo), adulto: p.prof, rot: papel === 'pesquisador' ? p.rotulo : undefined })) }));
  broadcast({ t: 'grupos', lista: listaGrupos() }, id);
  ws.on('pong', () => { eu.vivo = true; });
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'p') {
      if (!m.av || typeof m.av !== 'object' || Array.isArray(m.av)) return;
      eu.av = m.av; eu.x = num(m.av.x, -20, 20); eu.z = num(m.av.z, -20, 20);
      const agora = Date.now(); eu.hist.push({ t: agora, x: eu.x, z: eu.z }); while (eu.hist.length > 1 && agora - eu.hist[1].t > 6000) eu.hist.shift();
      const aj = JSON.stringify(soAparencia(m.av)); if (aj !== eu.avJson) { eu.avJson = aj; salvarAvatar(rotulo, m.av); }
      const e = m.av.emo, s = m.av.say, c = m.av.card;
      // pedido de ajuda é dirigido aos adultos, não ao colega mais próximo
      if (e && typeof e === 'object' && e.ts !== eu.emoTs) { eu.emoTs = e.ts; if (e.k === 'ajuda') pedirAjuda(id, eu); else registrarAto(id, eu, 'reacao', txt(e.k, 20), e.to); }
      if (s && typeof s === 'object' && s.ts !== eu.sayTs) { eu.sayTs = s.ts; registrarAto(id, eu, 'mensagem', chatGravado() ? txt(s.t, 120) : 'texto não gravado', s.to); }
      if (c && typeof c === 'object' && c.ts !== eu.cardTs) { eu.cardTs = c.ts; if (c.k === 'ajuda') pedirAjuda(id, eu, 'cartão'); else registrarAto(id, eu, 'cartao', txt(c.k, 20) + ': ' + txt(c.txt, 40), c.to); }
      const g = m.av.ges;
      if (g && typeof g === 'object' && g.ts !== eu.gesTs) { eu.gesTs = g.ts; if (g.k === 'acenar') registrarAto(id, eu, 'gesto', 'acenou', g.to); else if (g.k === 'pular') logEvento(rotulo, 'pulou'); }
      const st = typeof m.av.st === 'number' ? m.av.st : null;
      if ((st != null) !== !!eu.sentado) { eu.sentado = st != null; logEvento(rotulo, eu.sentado ? 'sentou' : 'levantou', eu.sentado ? lugarSentado(eu) : ''); }
      enviarPresenca(id, eu);
      return;
    }
    if (m.t === 'quadro-mover') {
      const q = lerJSON('quadro', QUADRO_PADRAO), c = q.cartoes.find(x => x.id === m.id); if (!c) return;
      const col = Math.floor(Number(m.col)); c.col = col >= 0 && col < q.colunas.length ? col : -1; c.por = txt(eu.av && eu.av.n, 20);
      setAjuste('quadro', JSON.stringify(q)); broadcast({ t: 'quadro', quadro: q });
      logEvento(rotulo, 'quadro_mover', `${c.t} → ${c.col >= 0 ? q.colunas[c.col] : 'fora das colunas'}`, 'TURMA');
      return;
    }
    if (!prof) return; // daqui para baixo, só professora e pesquisador
    if (m.t === 'grupo-def') { const q = pessoas.get(m.id); if (!q || q.prof) return; const n = Math.max(0, Math.min(MAX_GRUPOS, Math.floor(Number(m.g)) || 0));
      if (n) grupos[q.rotulo] = n; else delete grupos[q.rotulo]; salvarGrupos(papel, `${q.rotulo} → ${n ? 'Grupo ' + n : 'sem grupo'}`); return; }
    if (m.t === 'grupos-sortear') { const tam = Math.max(2, Math.min(6, Math.floor(Number(m.tamanho)) || 3));
      const al = [...pessoas.values()].filter(p => !p.prof && p.av).map(p => p.rotulo).sort(() => Math.random() - 0.5);
      grupos = {}; al.forEach((r, i) => { grupos[r] = Math.min(MAX_GRUPOS, Math.floor(i / tam) + 1); });
      // grupo final com uma pessoa só: junta ao anterior
      const ng = Math.ceil(al.length / tam); if (al.length > tam && al.length % tam === 1) grupos[al[al.length - 1]] = ng - 1;
      salvarGrupos(papel, 'sorteio em grupos de ' + tam + ': ' + al.map(r => r + '=' + grupos[r]).join(', ')); return; }
    if (m.t === 'grupos-limpar') { grupos = {}; salvarGrupos(papel, 'grupos desfeitos'); return; }
    if (m.t === 'gravar') { if (papel === 'pesquisador') marcarGravacao(id, eu, !!m.ativo); return; }
    if (m.t === 'sumir') { if (eu.av) { eu.av = null; broadcast({ t: 'saiu', id }, id); } return; }
    if (m.t === 'atendido') { const a = ajudas.get(m.id); if (!a) return; ajudas.delete(m.id); paraAdultos({ t: 'ajudas', lista: listaAjudas() });
      logEvento(rotulo, 'ajuda_atendida', 'espera até ser atendido', a.rotulo, '', (Date.now() - a.ts) / 1000); return; }
    if (m.t === 'chamar' && DESTINOS.includes(m.destino)) { broadcast({ t: 'chamar', destino: m.destino, em: 5 }); logEvento(rotulo, 'chamar_turma', m.destino, 'TURMA'); return; }
    if (m.t === 'atencao') { atencao = !!m.ativo; broadcast({ t: 'atencao', ativo: atencao }); logEvento(rotulo, 'atencao', atencao ? 'ligado' : 'desligado', 'TURMA'); return; }
    if (m.t === 'aviso') { const t = txt(m.texto, 120); if (!t) return; broadcast({ t: 'aviso', texto: t }); logEvento(rotulo, 'aviso', t, 'TURMA'); return; }
    if (m.t === 'rotina') { definirRotina(m.rotina, papel); return; }
    if (m.t === 'quadro-def') { definirQuadro(m.quadro, papel); return; }
    if (m.t === 'quadro-limpar') { const q = lerJSON('quadro', QUADRO_PADRAO); q.cartoes.forEach(c => { c.col = -1; delete c.por; }); setAjuste('quadro', JSON.stringify(q)); broadcast({ t: 'quadro', quadro: q }); return; }
  });
  ws.on('close', () => {
    marcarGravacao(id, eu, false);
    pessoas.delete(id); broadcast({ t: 'saiu', id }); logEvento(rotulo, 'saiu');
    for (const a of [...ajudas.values()]) if (a.de === id) ajudas.delete(a.id);
    paraAdultos({ t: 'ajudas', lista: listaAjudas() });
    const agora = Date.now(); for (const [k, st] of [...pares]) if (k.split('|').includes(id)) fecharPar(k, st, agora);
  });
});
setInterval(() => { for (const p of pessoas.values()) { if (!p.vivo) { p.ws.terminate(); continue; } p.vivo = false; try { p.ws.ping(); } catch {} } }, 30000);

server.listen(PORT, () => console.log(`Sala Imersiva rodando na porta ${PORT}`));
