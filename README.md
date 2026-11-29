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

## Receber os pedidos
- **Pedidos:** chegam por email e ficam guardados em `DATA_DIR/leads.json`. Consulta protegida: `curl -H "Authorization: Bearer $ADMIN_TOKEN" https://O-TEU-DOMINIO/api/leads`.
- **Email (recomendado: Resend):** criar conta em resend.com, gerar API key e definir `RESEND_API_KEY` e `NOTIFY_TO`. Para enviar a partir do teu domínio, adicionar o domínio no Resend, criar os registos DNS indicados e definir `MAIL_FROM`. Sem domínio verificado, o Resend só envia para o email da própria conta (suficiente para testar).
- O Railway pode bloquear SMTP em planos gratuitos/Hobby, por isso o Resend é a opção mais segura.

## Testar
    curl -X POST http://localhost:3001/api/leads -H "Content-Type: application/json" \
      -d '{"nome":"Teste","tel":"912345678","concelho":"Bragança","tipo":"Iluminação","urgencia":"Esta semana"}'
Deve responder `{"ok":true}`, aparecer em `/admin` e chegar por email.
