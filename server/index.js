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
  const subject = `Novo pedido: ${lead.tipo} (${lead.concelho})`;
  const text = [
    `Nome: ${lead.nome}`, `Telemóvel: ${lead.tel}`, `Concelho: ${lead.concelho}`, `Serviço: ${lead.tipo}`,
    `Prazo: ${lead.urgencia}`, `Descrição: ${lead.descricao || '-'}`,
    `WhatsApp: https://wa.me/${lead.tel.replace(/^\+/, '').replace(/^(?!351)/, '351')}`,
  ].join('\n');
  const to = (process.env.NOTIFY_TO || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (!to.length) return;
  try {
    if (process.env.RESEND_API_KEY) { // recomendado no Railway (HTTP, sem SMTP)
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.MAIL_FROM || 'Horizon Electrical <onboarding@resend.dev>', to, subject, text }),
      });
      if (!r.ok) console.error('Resend falhou:', r.status, await r.text());
      else console.log('Email enviado via Resend para', to.join(', '));
    } else if (process.env.SMTP_HOST) {
      const { default: nodemailer } = await import('nodemailer');
      const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: +process.env.SMTP_PORT || 587, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
      await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
    }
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

app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));
app.get('/health', (req, res) => res.send('ok'));
app.use(express.static(DIST));
app.use((req, res) => res.sendFile(path.join(DIST, 'index.html')));
app.listen(PORT, () => {
  console.log(`Horizon Electrical a correr na porta ${PORT}`);
  console.log('Email:', process.env.RESEND_API_KEY ? 'Resend ativo' : process.env.SMTP_HOST ? 'SMTP ativo' : 'DESATIVADO (sem RESEND_API_KEY)', '| NOTIFY_TO:', process.env.NOTIFY_TO ? 'definido' : 'EM FALTA');
});
