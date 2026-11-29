import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB = path.join(DATA_DIR, 'leads.json');
const DIST = path.join(__dirname, '..', 'client', 'dist');
const PORT = process.env.PORT || 3001;
const CONCELHOS = ['Alfândega da Fé','Bragança','Carrazeda de Ansiães','Freixo de Espada à Cinta','Macedo de Cavaleiros','Miranda do Douro','Mirandela','Mogadouro','Torre de Moncorvo','Vila Flor','Vimioso','Vinhais'];
const URGENCIAS = ['Urgente (hoje)', 'Esta semana', 'Sem pressa'];

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }));

// limite simples: 5 pedidos por hora por IP
const hits = new Map();
const limiter = (req, res, next) => {
  const now = Date.now();
  const recent = (hits.get(req.ip) || []).filter((t) => now - t < 3600e3);
  if (recent.length >= 5) return res.status(429).json({ error: 'Demasiados pedidos. Tente mais tarde ou ligue-nos.' });
  hits.set(req.ip, [...recent, now]);
  next();
};

let queue = Promise.resolve();
const saveLead = (lead) => (queue = queue.then(async () => {
  await fs.mkdir(DATA_DIR, { recursive: true });
  let all = [];
  try { all = JSON.parse(await fs.readFile(DB, 'utf8')); } catch {}
  all.push(lead);
  await fs.writeFile(DB, JSON.stringify(all, null, 2));
}));

async function notify(lead) {
  if (!process.env.SMTP_HOST || !process.env.NOTIFY_TO) return;
  try {
    const { default: nodemailer } = await import('nodemailer');
    const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: +process.env.SMTP_PORT || 587, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
    await t.sendMail({
      from: process.env.SMTP_USER, to: process.env.NOTIFY_TO,
      subject: `Novo pedido Horizon Electrical: ${lead.tipo} (${lead.concelho})`,
      text: Object.entries(lead).map(([k, v]) => `${k}: ${v}`).join('\n'),
    });
  } catch (e) { console.error('Email falhou:', e.message); }
}

app.post('/api/leads', limiter, async (req, res) => {
  const b = req.body || {};
  if (b.website) return res.status(201).json({ ok: true }); // honeypot anti-spam
  const lead = {
    id: Date.now().toString(36),
    criadoEm: new Date().toISOString(),
    nome: String(b.nome || '').trim().slice(0, 80),
    tel: String(b.tel || '').replace(/[\s.-]/g, ''),
    concelho: String(b.concelho || ''),
    tipo: String(b.tipo || '').slice(0, 80),
    urgencia: String(b.urgencia || ''),
    descricao: String(b.descricao || '').trim().slice(0, 1000),
    estado: 'novo',
  };
  if (lead.nome.length < 2) return res.status(400).json({ error: 'Indique o seu nome.' });
  if (!/^(\+351)?[29]\d{8}$/.test(lead.tel)) return res.status(400).json({ error: 'Número de telefone inválido.' });
  if (!CONCELHOS.includes(lead.concelho)) return res.status(400).json({ error: 'Escolha um concelho.' });
  if (!lead.tipo) return res.status(400).json({ error: 'Escolha o tipo de problema.' });
  if (!URGENCIAS.includes(lead.urgencia)) lead.urgencia = 'Esta semana';
  try {
    await saveLead(lead);
    notify(lead);
    res.status(201).json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao guardar o pedido. Ligue-nos, por favor.' });
  }
});

// lista de leads: curl -H "Authorization: Bearer $ADMIN_TOKEN" localhost:3001/api/leads
app.get('/api/leads', async (req, res) => {
  const token = process.env.ADMIN_TOKEN;
  if (!token || req.get('authorization') !== `Bearer ${token}`) return res.sendStatus(401);
  try { res.json(JSON.parse(await fs.readFile(DB, 'utf8')).reverse()); } catch { res.json([]); }
});

app.get('/health', (req, res) => res.send('ok'));
app.use(express.static(DIST));
app.use((req, res) => res.sendFile(path.join(DIST, 'index.html')));
app.listen(PORT, () => console.log(`HZN a correr em http://localhost:${PORT}`));
