# Horizon Electrical – site de leads (React + Node)

## Correr em desenvolvimento
    npm run install:all
    cp .env.example .env     # (ou exporta as variáveis no terminal)
    npm run dev:server       # terminal 1 → http://localhost:3001
    npm run dev:client       # terminal 2 → http://localhost:5173

## Produção
    npm run build
    ADMIN_TOKEN=a-tua-chave npm start     # serve site + API na porta 3001

## Ver os leads
    curl -H "Authorization: Bearer a-tua-chave" http://localhost:3001/api/leads

Os leads ficam em `server/data/leads.json`. Para receber email a cada pedido, preenche as variáveis SMTP_* e NOTIFY_TO.
Dados do negócio (telefone, WhatsApp, email): topo de `client/src/App.jsx`.

## Deploy no Railway
1. Colocar o projeto num repositório GitHub.
2. Railway → New Project → Deploy from GitHub repo. O build corre `npm run build` e o arranque `npm start` (a porta vem da variável PORT, automática).
3. Serviço → Volumes → adicionar um volume com mount path `/data`.
4. Serviço → Variables: `ADMIN_TOKEN` (chave longa), `DATA_DIR=/data` e, opcionalmente, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `NOTIFY_TO`.
5. Settings → Networking → Generate Domain (ou Custom Domain).
6. Em Settings, definir o Healthcheck Path como `/health`.

Sem o volume, os leads perdem-se a cada novo deploy.
