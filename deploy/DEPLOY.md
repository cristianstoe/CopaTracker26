# CopaTracker26 — Deploy

Guia de deploy self-hosted com Caddy + Cloudflare Tunnel (estilo Unstable).

---

## 1. Pré-requisitos no servidor

- Node.js 20+
- npm
- Docker + Docker Compose
- Caddy instalado (`apt install caddy`)
- Cloudflared instalado (`cloudflared --version`)
- Tunnel já criado e autorizado no Cloudflare (você já tem isso)
- Opcional: `postgresql-client` se quiser rodar `pg_dump` no host. Sem ele, o backup local usa `docker compose exec postgres pg_dump`.

---

## 2. Configurar variáveis de ambiente

```bash
sudo mkdir -p /etc/copatracker26
sudo cp apps/server/.env.production /etc/copatracker26/server.env
sudo chmod 600 /etc/copatracker26/server.env
```

Edite `/etc/copatracker26/server.env` e defina:

```
POSTGRES_DB=copatracker26
POSTGRES_USER=copatracker26
POSTGRES_PASSWORD=<senha-postgres>
POSTGRES_PORT=5433
DATABASE_URL=postgres://copatracker26:<senha>@127.0.0.1:5433/copatracker26
DATABASE_SSL=false
DATABASE_POOL_SIZE=10
BACKUP_DIR=/home/cristianstoe/projects/CopaTracker26/apps/server/data/backups
SESSION_SECRET=<gerar um hash aleatório de 64 chars>
BETTER_AUTH_SECRET=<gerar outro hash aleatório de 64 chars>
BETTER_AUTH_URL=https://copatracker.app
CLIENT_ORIGIN=https://copatracker.app
```

> **Nunca versione este arquivo.** Ele está no `.gitignore`.

Google OAuth é opcional. Para deixar o login por Google desligado, mantenha as duas variáveis abaixo vazias ou ausentes:

```
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

Para habilitar login Google, configure as duas juntas no `/etc/copatracker26/server.env` e cadastre no Google Cloud o redirect URI:

```
https://copatracker.app/api/auth/callback/google
```

TikTok Ads tracking é opcional no frontend. Para habilitar o Pixel, defina o ID antes do build do web app:

```
VITE_TIKTOK_PIXEL_ID=<pixel-id-do-tiktok>
```

Sem essa variável, o código de tracking fica inativo.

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
4. Subir o Postgres Docker somente quando `DATABASE_URL` for local (`127.0.0.1`, `localhost` ou `postgres`)
5. Rodar migrations do Postgres
6. Restart do serviço systemd
7. Health check

Para usar Neon/Supabase/Railway/Render, troque `DATABASE_URL` no `/etc/copatracker26/server.env` e defina `DATABASE_SSL=true` quando o provedor exigir SSL. O deploy detecta banco remoto automaticamente e não tenta subir o Postgres local.

---

## 6.1. Migrar dados do SQLite antigo

Depois de rodar as migrations no Postgres, importe os dados atuais:

```bash
npm run db:migrate:sqlite -- --force
```

O script lê `apps/server/data/album.sqlite` e escreve no Postgres configurado em `DATABASE_URL`.

Se precisar apontar manualmente:

```bash
npm run db:migrate:sqlite -- --sqlite=apps/server/data/album.sqlite --postgres=postgres://copatracker26:<senha>@127.0.0.1:5433/copatracker26 --force
```

Usuários antigos recebem IDs textuais estáveis no formato `legacy_<id>`, e o script também cria registros em `account` para facilitar a adoção do Better Auth.

---

## 7. Verificar

- App: https://copatracker.app
- Health: https://copatracker.app/api/v1/health

---

## 8. Backup

```bash
npm run backup
```

Ou via endpoint admin (requer login):

```bash
curl -X POST https://copatracker.app/api/v1/admin/backup
```

Backups agora são dumps PostgreSQL (`*.dump`). Para restaurar:

```bash
pg_restore --clean --if-exists --no-owner --dbname "$DATABASE_URL" apps/server/data/backups/<arquivo>.dump
```
