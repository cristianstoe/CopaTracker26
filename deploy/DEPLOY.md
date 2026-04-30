# CopaTracker26 — Deploy

Guia de deploy self-hosted com Caddy + Cloudflare Tunnel (estilo Unstable).

---

## 1. Pré-requisitos no servidor

- Node.js 20+
- npm
- Caddy instalado (`apt install caddy`)
- Cloudflared instalado (`cloudflared --version`)
- Tunnel já criado e autorizado no Cloudflare (você já tem isso)

---

## 2. Configurar variáveis de ambiente

```bash
sudo mkdir -p /etc/copatracker26
sudo cp apps/server/.env.production /etc/copatracker26/server.env
sudo chmod 600 /etc/copatracker26/server.env
```

Edite `/etc/copatracker26/server.env` e defina:

```
SESSION_SECRET=<gerar um hash aleatório de 64 chars>
```

> **Nunca versione este arquivo.** Ele está no `.gitignore`.

---

## 3. Instalar serviço systemd

```bash
sudo cp apps/server/copatracker26-server.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable copatracker26-server
```

---

## 4. Configurar Caddy

Adicione o snippet ao `/etc/caddy/Caddyfile`:

```bash
sudo cat deploy/Caddyfile.snippet >> /etc/caddy/Caddyfile
# Ou edite manualmente
```

Recarregue o Caddy:

```bash
sudo systemctl reload caddy
```

---

## 5. Configurar Cloudflare Tunnel

Adicione o snippet ao `/etc/cloudflared/config.yml` (antes do `service: http_status:404` final):

```bash
sudo nano /etc/cloudflared/config.yml
```

Reinicie o tunnel:

```bash
sudo systemctl restart cloudflared
```

---

## 6. Deploy

Execute o script de deploy:

```bash
npm run deploy
```

O que ele faz:
1. `npm install`
2. Typecheck do backend (`npm run build:server`)
3. Build do frontend (`VITE_API_URL=/api/v1 vite build`)
4. Rodar migrations do SQLite
5. Restart do serviço systemd
6. Health check

---

## 7. Verificar

- App: https://copa.shbz.qzz.io
- Health: https://copa.shbz.qzz.io/api/v1/health

---

## 8. Backup

```bash
npm run backup
```

Ou via endpoint admin (requer login):

```bash
curl -X POST https://copa.shbz.qzz.io/api/v1/admin/backup
```
