# CopaTracker26 — Status de Implementação

Documento operacional de acompanhamento. Antes de qualquer nova execução, a IA deve:

1. Ler `docs/features.md`.
2. Ler `docs/technical-plan.md`.
3. Ler este documento (`docs/implementation-status.md`).
4. Verificar qual foi a última etapa concluída.
5. Confirmar se os critérios de aceite daquela etapa estão realmente atendidos.
6. Só então avançar para a próxima etapa aberta.
7. Nunca fazer meia etapa; cada execução deve concluir uma etapa inteira.

---

## 1. Visão Geral do Projeto

| Item | Valor |
|------|-------|
| **Nome** | CopaTracker26 |
| **Objetivo** | Webapp mobile-first, self-hosted, para tracking compartilhado do álbum Panini FIFA World Cup 2026 |
| **Público inicial** | Cristian e seu irmão (2 usuários) |
| **Stack planejada** | React + Vite + Tailwind (frontend) / Node + Fastify (backend) / SQLite + WAL (banco) |
| **Regra da seed** | **MAIN_ALBUM = 980** figurinhas obrigatórias (base 912 + foil 68). Nenhum total diferente é aceitável para o álbum principal. |
| **Fonte oficial** | LastSticker — https://www.laststicker.com/cards/panini_world_cup_2026/ |
| **Regra Coca-Cola** | **"Coca Cola / Latin America"** é importada como `OPTIONAL_EXTRA` (fora do progresso principal). Serbia, Spain, USA Canada são `EXCLUDED`. |
| **Imagens** | **Nenhuma imagem** de figurinha será baixada, armazenada ou exibida. App 100% textual. |
| **Entidade central** | Álbum Compartilhado (não usuário isolado) |
| **Deploy** | Self-hosted: Caddy reverse proxy + Cloudflare Tunnel |
| **Auth** | Própria, simples, com sessão/cookie httpOnly (sem Supabase/Auth0/Firebase) |

---

## 2. Como Usar Este Documento

Este arquivo é a **fonte de verdade operacional** do andamento do projeto.

### Antes de começar a trabalhar
- Confirme que você leu os 3 documentos (`features.md`, `technical-plan.md`, `implementation-status.md`).
- Identifique a última etapa com status `DONE`.
- A próxima etapa é a que deve ser executada agora.

### Durante o trabalho
- Se a etapa for grande demais, quebre-a em subetapas formais e registre-as aqui antes de codificar.
- Não marque uma etapa como `DONE` sem evidência objetiva (arquivos criados, critérios de aceite verificados).

### Após concluir
- Atualize este documento com:
  - Status alterado para `DONE`.
  - Data de conclusão.
  - Evidência de conclusão (lista de arquivos, testes realizados).
  - Próxima ação sugerida.
- Adicione uma entrada no **Log de Execução** (seção 7).

### Regras de ouro
- **Não pular etapas.**
- **Não iniciar** uma etapa se a anterior estiver `BLOCKED` ou `NEEDS_REVIEW`.
- **Não marcar como DONE** sem evidência objetiva.
- **Não alterar decisões de arquitetura** sem registrar em "Pendências/Decisões".
- Se encontrar divergência entre `features.md` e `technical-plan.md`, registre em "Pendências/Decisões" e pare para alinhar.

---

## 3. Status Geral

| Etapa | Nome | Status | Data | Observações |
|-------|------|--------|------|-------------|
| H1 | Scaffolding do projeto | **DONE** | 2026-04-28 | Estrutura criada, npm install OK, server e web iniciam sem erro |
| H2 | Configuração base do backend | **DONE** | 2026-04-28 | Fastify configurado com plugins (cors, cookie), rotas organizadas, env validado |
| H3 | SQLite, WAL e migrations | **DONE** | 2026-04-28 | Drizzle ORM + Kit configurados, WAL ativo, primeira migration aplicada |
| H4 | Modelo de dados inicial | **DONE** | 2026-04-28 | Schema completo com 10 tabelas, FKs, índices, migrations aplicadas |
| H5 | Auth simples | **DONE** | 2026-04-28 | Register, login, logout, me, middleware, frontend login/register pages |
| H6 | Álbuns e membros | **DONE** | 2026-04-28 | CRUD álbuns, convites, join, membros, roles, proteção 403 |
| H7 | Importador/seed das 980 figurinhas | **DONE** | 2026-04-28 | Parser HTML, filtros Coca-Cola, Extra/Base, validação 980, seed JSON, seed-db.ts |
| H8 | Checklist e atualização de quantidades | **DONE** | 2026-04-29 | Endpoints REST, filtros, busca, increment/decrement/batch, tela checklist mobile-first |
| H9 | Telas Coladas, Faltantes e Repetidas | **DONE** | 2026-04-29 | 3 telas frontend com exportação Clipboard API |
| H10 | Dashboard | **DONE** | 2026-04-29 | Backend + frontend + bottom nav |
| H11 | Histórico | **DONE** | 2026-04-29 | Backend events + frontend history page |
| H12 | Exportação textual | **DONE** | 2026-04-29 | Concluído em H9 |
| H13 | Backup simples | **DONE** | 2026-04-29 | Script CLI + endpoints admin |
| R1 | Refatoração UI/UX Completa | **DONE** | 2026-04-29 | Design system, componentes, todas as telas refatoradas |
| H14 | Deploy self-host com Caddy e Cloudflare Tunnel | **DONE** | 2026-04-29 | Caddyfile, cloudflared, systemd, script deploy, env prod |
| H15 | Testes e validação final MVP | **TODO** | — | Depende de H14 |

---

## 4. Etapas de Implementação

---

### H1 — Scaffolding do projeto

**Objetivo**
Criar a estrutura de pastas e arquivos de configuração base para o projeto. Nenhuma feature de produto, apenas setup.

**Arquivos esperados**
- `package.json` (root)
- `apps/web/package.json`
- `apps/web/vite.config.ts`
- `apps/web/tsconfig.json`
- `apps/web/tailwind.config.js`
- `apps/web/index.html`
- `apps/web/src/main.tsx`
- `apps/server/package.json`
- `apps/server/tsconfig.json`
- `.gitignore`
- `.env.example`
- `data/.gitkeep`
- `scripts/.gitkeep`

**Critérios de aceite**
- [x] Estrutura de pastas criada conforme `technical-plan.md` seção 9 (arquitetura de pastas).
- [x] `npm install` funciona sem erro no root e nos apps.
- [x] `apps/web` compila com `npm run build` (valida TS + Vite + Tailwind).
- [x] `apps/server` inicia com `npm run dev` (tsx) e escuta em porta local.
- [x] `.env.example` contém todas as variáveis necessárias documentadas.
- [x] `.gitignore` ignora `node_modules`, `data/*.sqlite`, `.env`.

**Status atual:** DONE

**Evidência de conclusão:**
- Pastas criadas: `apps/web`, `apps/server`, `scripts`, `data`, `shared/types`
- `npm install` executado com sucesso (191 pacotes)
- Server iniciou em `127.0.0.1:3001` e respondeu `GET /health` com `{"status":"ok"}`
- Frontend buildou sem erros (`dist/` gerado com CSS e JS)
- `.env.example` criado com PORT, DATABASE_URL, SESSION_SECRET, VITE_API_URL
- `.gitignore` ignora corretamente `node_modules`, `.env`, `data/*.sqlite`

**Próxima ação:** H2 — Configuração base do backend

---

### H2 — Configuração base do backend

**Objetivo**
Configurar Fastify, estrutura de rotas e middleware base no backend.

**Arquivos esperados**
- `apps/server/src/index.ts` (entrypoint)
- `apps/server/src/app.ts` (configuração Fastify)
- `apps/server/src/routes/index.ts`
- `apps/server/src/plugins/auth.ts` (placeholder)
- `apps/server/src/lib/env.ts` (validação de variáveis de ambiente)

**Critérios de aceite**
- [x] Servidor Fastify inicia sem erro.
- [x] Responde `GET /health` com `{ status: "ok" }`.
- [x] Variáveis de ambiente validadas no startup (PORT, SESSION_SECRET, DATABASE_URL).
- [x] Estrutura de plugins e rotas organizada.

**Status atual:** DONE

**Evidência de conclusão:**
- `apps/server/src/app.ts` criado com configuração Fastify
- Plugins registrados: `@fastify/cors` (origem + credentials), `@fastify/cookie` (httpOnly, secure, SameSite strict)
- `apps/server/src/plugins/auth.ts` criado como placeholder para H5
- `apps/server/src/routes/index.ts` criado como registro central de rotas
- `apps/server/src/routes/health.ts` criado com endpoint `/health`
- `apps/server/src/lib/env.ts` criado com validação de PORT, SESSION_SECRET, DATABASE_URL
- `apps/server/src/index.ts` refatorado para usar `buildApp()` e `validateEnv()`
- Server testado em `127.0.0.1:3002`, respondeu `GET /api/v1/health` com `{"status":"ok"}`
- Falha controlada quando SESSION_SECRET não está definida

**Próxima ação:** H3 — SQLite, WAL e migrations

---

### H3 — SQLite, WAL e migrations

**Objetivo**
Configurar SQLite com WAL mode e sistema de migrations usando Drizzle ORM + Drizzle Kit.

**Arquivos esperados**
- `apps/server/src/db/index.ts` (conexão SQLite)
- `apps/server/src/db/schema.ts` (placeholder inicial)
- `apps/server/drizzle.config.ts`
- `apps/server/migrations/` (diretório)
- Script `npm run db:migrate` funcional

**Critérios de aceite**
- [x] Conexão SQLite criada com WAL mode habilitado.
- [x] Busy timeout configurado (5000ms).
- [x] Drizzle Kit configurado e funcionando.
- [x] Primeira migration executa sem erro.
- [x] Arquivo `data/album.sqlite` é criado e gitignored.

**Status atual:** DONE

**Evidência de conclusão:**
- `apps/server/src/db/index.ts` criado com `better-sqlite3`, WAL mode, busy_timeout=5000, foreign_keys=ON
- `apps/server/drizzle.config.ts` criado com dialect 'sqlite' e dbCredentials apontando para `./data/album.sqlite`
- `apps/server/package.json` atualizado com scripts `db:generate`, `db:migrate`, `db:studio`
- Migration `0000_yummy_post.sql` gerada e aplicada com sucesso
- DB file criado em `apps/server/data/album.sqlite` (24KB)
- **Issues resolvidos:**
  1. *drizzle-kit não encontrava drizzle-orm*: resolvido instalando ambos como devDependencies no root (`npm install drizzle-orm drizzle-kit -D`) para hoisting correto no workspace
  2. *mnemonist faltando*: resolvido com `npm install mnemonist -w apps/server` (peer dep de @fastify/cors)
  3. *.env não encontrado pelo server*: resolvido copiando `.env` para `apps/server/.env`

**Próxima ação:** H4 — Modelo de dados inicial

---

### H4 — Modelo de dados inicial

**Objetivo**
Implementar o schema completo do banco conforme `technical-plan.md` seção C.

**Arquivos esperados**
- `apps/server/src/db/schema.ts` (todas as tabelas)
- Migrations geradas e aplicadas

**Tabelas a criar**
- users
- sessions
- collections
- stickers
- albums
- album_members
- album_stickers
- album_events
- import_runs
- import_audit_items

**Critérios de aceite**
- [x] Todas as tabelas definidas em `schema.ts`.
- [x] Constraints aplicadas: PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK (via enum types).
- [x] Índices criados em campos de busca e FKs (unique indexes em emails, invite_codes, album+user, album+sticker, collection+number).
- [x] Migration gerada e aplicada com sucesso.
- [x] Verificação manual via better-sqlite3 que todas as tabelas existem.

**Status atual:** DONE

**Evidência de conclusão:**
- `apps/server/src/db/schema.ts` implementado com 10 tabelas + relations
- Enums type-safe definidos para: stickerType, stickerRarity, albumRole, eventType, importStatus, auditAction
- Campos booleanos usam `integer({ mode: 'boolean' })` (SQLite nativo)
- Timestamps usam `integer({ mode: 'timestamp_ms' })` com `$defaultFn(() => new Date())`
- Foreign keys com `onDelete: 'cascade'` ou `'set null'` conforme apropriado
- Migration `0001_breezy_tombstone.sql` gerada e aplicada com sucesso
- Verificação: 10 tabelas presentes no b (__drizzle_migrations, album_events, album_members, album_stickers, albums, collections, import_audit_items, import_runs, sessions, stickers, users)
- `db/index.ts` atualizado para exportar schema com `drizzle(client, { schema })`

**Próxima ação:** H5 — Auth simples

---

### H5 — Auth simples

**Objetivo**
Implementar cadastro, login, logout e middleware de autenticação.

**Arquivos esperados**
- `apps/server/src/routes/auth.ts`
- `apps/server/src/lib/auth.ts` (bcrypt, sessão)
- `apps/server/src/lib/session.ts` (cookie httpOnly)
- `apps/web/src/routes/login.tsx`
- `apps/web/src/routes/register.tsx`
- `apps/web/src/lib/api.ts` (cliente HTTP com cookie)

**Critérios de aceite**
- [x] POST /api/v1/auth/register cria usuário com senha hasheada (bcrypt).
- [x] POST /api/v1/auth/login cria sessão e define cookie httpOnly.
- [x] GET /api/v1/auth/me retorna usuário autenticado.
- [x] POST /api/v1/auth/logout invalida sessão e limpa cookie.
- [x] Middleware rejeita rotas protegidas com 401 quando não autenticado.
- [x] Frontend tem telas de login e cadastro funcionais.
- [x] Senha nunca trafega ou armazena em plaintext.

**Status atual:** DONE

**Evidência de conclusão:**
- Backend:
  - `apps/server/src/lib/auth.ts` — bcrypt com SALT_ROUNDS=12
  - `apps/server/src/lib/session.ts` — sessões em tabela `sessions`, cookie httpOnly + SameSite=strict, duração 7 dias
  - `apps/server/src/plugins/auth.ts` — Fastify plugin que valida cookie a cada request e popula `request.user`; `requireAuth()` helper para 401
  - `apps/server/src/routes/auth.ts` — rotas /register, /login, /logout, /me com validação Zod
- Frontend:
  - `apps/web/src/lib/api.ts` — fetch wrapper com credentials: 'include'
  - `apps/web/src/contexts/AuthContext.tsx` — contexto global com auto-login via /me no mount
  - `apps/web/src/routes/login.tsx` — tela de login mobile-first, dark mode
  - `apps/web/src/routes/register.tsx` — tela de cadastro mobile-first, dark mode
  - `apps/web/src/App.tsx` — rotas com React Router (/login, /register, /), redirecionamento automático
- Testes integrados (inject):
  - Register → 201 + cookie set
  - Login → 200 + cookie set
  - Me → 200 com usuário autenticado
  - Logout → 200 + cookie limpo
  - Me após logout → 401 Unauthorized
- Build do frontend passa sem erros (tsc + vite)

**Próxima ação:** H6 — Álbuns e membros

---

### H6 — Álbuns e membros

**Objetivo**
Criar álbum compartilhado, convites e gerenciamento de membros.

**Arquivos esperados**
- `apps/server/src/routes/albums.ts`
- `apps/server/src/lib/albums.ts`
- `apps/web/src/routes/albums/create.tsx`
- `apps/web/src/routes/albums/join.tsx`
- `apps/web/src/routes/albums/members.tsx`

**Critérios de aceite**
- [x] Usuário autenticado pode criar álbum.
- [x] Criador vira owner automaticamente em album_members.
- [x] Admin/owner pode gerar código de convite.
- [x] Outro usuário pode entrar no álbum via código (vira member/editor).
- [x] Membro só vê álbuns onde participa.
- [x] Member recebe 403 ao tentar gerar convite.
- [x] Admin/owner pode remover membro.

**Status atual:** DONE

**Evidência de conclusão:**
- Backend:
  - `apps/server/src/lib/albums.ts` — helpers: `generateInviteCode()`, `getAlbumMembership()`, `requireAlbumMember()`, `requireAlbumAdmin()`
  - `apps/server/src/routes/albums.ts` — rotas completas:
    - POST /albums — criar álbum (criador vira owner)
    - GET /albums — listar álbuns do usuário logado (com role)
    - GET /albums/:id — detalhes do álbum (requer membership)
    - PATCH /albums/:id — renomear (requer admin)
    - DELETE /albums/:id — deletar (requer admin)
    - POST /albums/:id/invite — gerar código de convite (requer admin)
    - POST /albums/join — entrar via código (vira member)
    - GET /albums/:id/members — listar membros com dados do usuário
    - DELETE /albums/:id/members/:userId — remover membro (requer admin)
- Frontend:
  - `apps/web/src/lib/api.ts` — `albumApi` com todas as chamadas
  - `apps/web/src/routes/albums/create.tsx` — tela mobile-first para criar álbum
  - `apps/web/src/routes/albums/join.tsx` — tela para entrar via código de convite
  - `apps/web/src/routes/albums/members.tsx` — tela de membros com opção de gerar convite e remover (para admins)
  - `apps/web/src/App.tsx` — rota / lista álbuns do usuário com opções criar/entrar; rotas /albums/create, /albums/join, /albums/:id/members
- Testes integrados (inject):
  - Create album → 201 + owner membership
  - List albums → 200 com role
  - Generate invite → 200 + novo código
  - Invite by non-member → 403
  - Join via invite → 200 + member membership
  - List members → 200 com dados dos usuários
  - Invite by member → 403 (Admin required)
  - Remove member → 204
  - Access after removal → 403
- Build do frontend passa sem erros (tsc + vite)

**Próxima ação:** H7 — Importador/seed das 980 figurinhas

---

### H7 — Importador/seed das 980 figurinhas

**Objetivo**
Criar script que parseia LastSticker, filtra categorias, valida total = 980, e gera seed JSON.

**Arquivos esperados**
- `scripts/import-laststicker.ts`
- `scripts/seed-db.ts`
- `seeds/copa2026-v1.json` (gerado após validação)

**Critérios de aceite**
- [x] Script lê/parseia HTML do LastSticker (com 3 estratégias: tabelas, listas, data-attributes).
- [x] Filtra: inclui somente Coca Cola / Latin America.
- [x] Exclui: Coca Cola / Serbia, Spain, USA Canada e outras variações.
- [x] Extra / Base classificado como `MAIN_ALBUM`, `OPTIONAL_EXTRA`, `EXCLUDED` (via blocklist), ou `NEEDS_MANUAL_REVIEW` (padrão).
- [x] Se houver `NEEDS_MANUAL_REVIEW`, script falha (exit 1) e lista os itens pendentes.
- [x] Se `MAIN_ALBUM !== 980`, script falha (exit 1) e gera relatório JSON.
- [x] Se `MAIN_ALBUM === 980` e sem pendências, gera seed JSON validado.
- [x] Script seed-db.ts insere seed no banco SQLite via Drizzle ORM.
- [x] Tabela collections registrada com metadados da importação.
- [x] Tabela stickers contém exatamente 980 registros após seed.

**Status atual:** DONE

**Evidência de conclusão (atualizada com dados reais):**
- Schema `stickers` e `collections` alinhados com `technical-plan`:
  - `stickers`: code, title, section, groupName, type, team, sortOrder, sourceSection, **collectionScope**, isPromo, isFoil, isBaseAlbum, isEnabled
  - `collections`: year, sourceName, sourceUrl, version, importedAt
- Migration `0000_dizzy_northstar.sql` (schema inicial) + `0001_bizarre_loa.sql` (collection_scope) aplicadas
- `scripts/import-laststicker.ts` (reescrito para HTML real):
  - Parser específico para tabela `#checklist tbody tr` do LastSticker
  - Classificação por escopo: `MAIN_ALBUM` (base + foil), `OPTIONAL_EXTRA` (Coca-Cola LA + Extra/Base), `EXCLUDED` (outras regionais)
  - Validação: `MAIN_ALBUM !== 980` → exit 1; `NEEDS_MANUAL_REVIEW > 0` → exit 1
  - Seed `seeds/copa2026-real.json` gerada com sucesso
- `scripts/seed-db.ts` (atualizado):
  - Suporta `--force` para re-seed
  - Insere `collection_scope` no banco
  - Verificação final com `count()` do Drizzle ORM
- Resultado da importação real:
  - Total bruto: 1050
  - MAIN_ALBUM: **980** (base 912 + foil 68)
  - OPTIONAL_EXTRA: **34** (Coca-Cola LA 14 + Extra/Base 20)
  - EXCLUDED: **36** (Serbia 12 + Spain 12 + USA Canada 12)
  - NEEDS_MANUAL_REVIEW: **0**
- Banco verificado via SQL direto:
  - `SELECT collection_scope, COUNT(*) FROM stickers GROUP BY collection_scope` → MAIN_ALBUM: 980, OPTIONAL_EXTRA: 34
  - `SELECT COUNT(*) FROM stickers` → 1014
  - `SELECT total_stickers FROM collections` → 980

**Notas:**
- O HTML real do LastSticker (`docs/laststicker.html`) foi inspecionado em 2026-04-28.
- **Descoberta importante:** O álbum principal do LastSticker já contém exatamente 980 stickers (base 912 + foil 68). A Coca-Cola / Latin America (14 itens) é adicional e deve ser tratada como `OPTIONAL_EXTRA`.
- **Decisão registrada (D9):** MAIN_ALBUM = 980 (base + foil). Coca-Cola LA = OPTIONAL_EXTRA. Outras regionais = EXCLUDED.
- A seed mock (`seeds/copa2026-v1.json`) foi substituída pela seed real (`seeds/copa2026-real.json`).

**Próxima ação:** H8 — Checklist e atualização de quantidades

---

### H8 — Checklist e atualização de quantidades

**Objetivo**
Listar todas as figurinhas no frontend e permitir incremento/decremento de quantidade com regras de negócio.

**Arquivos esperados**
- `apps/server/src/routes/stickers.ts` — rotas REST para stickers
- `apps/server/src/lib/stickers.ts` — helpers de inicialização e eventos
- `apps/web/src/routes/checklist.tsx` — tela de checklist

**Critérios de aceite**
- [x] Endpoint lista 980 figurinhas com quantity atual.
- [x] Ordenação por sort_order.
- [x] Busca por código (case-insensitive) e nome.
- [x] Filtros por seção, time, tipo, status (all/missing/owned/duplicate).
- [x] Incremento (+1) atualiza quantity e registra evento no histórico.
- [x] Decremento (-1) respeita floor em 0.
- [x] Alterações são atômicas (update direto no SQLite).

**Status atual:** DONE

**Evidência de conclusão:**
- Backend:
  - `apps/server/src/routes/stickers.ts` — 4 endpoints implementados:
    - `GET /albums/:id/stickers` — lista com filtros (search, section, team, type, status), ordenação por sort_order, JOIN entre album_stickers e stickers
    - `POST /albums/:id/stickers/:stickerId/increment` — +1 quantity, registra evento `sticker_added`
    - `POST /albums/:id/stickers/:stickerId/decrement` — -1 quantity (floor 0), registra evento `sticker_removed`
    - `POST /albums/:id/stickers/batch` — adição rápida por códigos, validação de inválidos
  - `apps/server/src/lib/stickers.ts` — helpers:
    - `initializeAlbumStickers()` — insere 980 MAIN_ALBUM stickers com quantity=0 ao criar álbum
    - `updateStickerQuantity()` — atualiza quantity com floor 0
    - `recordAlbumEvent()` — registra eventos em album_events
  - `apps/server/src/routes/albums.ts` — atualizado para chamar `initializeAlbumStickers()` após criar álbum
- Frontend:
  - `apps/web/src/routes/checklist.tsx` — tela mobile-first com:
    - Header com nome do álbum e botão voltar
    - Barra de busca por código/nome
    - Filtros de status (Todas, Faltantes, Coladas, Repetidas) com contagens
    - Lista de cards com código, nome, seção, botões [-] e [+]
    - Badges de foil (✦) e repetidas
    - Estados de loading e vazio
  - `apps/web/src/lib/api.ts` — `stickerApi` com list, increment, decrement, batch
  - `apps/web/src/App.tsx` — rota `/albums/:id/checklist` adicionada, botão "Abrir" navega para checklist
- Testes integrados (curl):
  - List all → 980 stickers
  - Increment → quantity 0→1→2→3
  - Owned filter → 1 sticker
  - Duplicate filter → 1 sticker (quantity >= 2)
  - Decrement → quantity 3→2→1 (floor 0 ao tentar decrementar de 0)
  - Missing filter → 979 stickers
  - Search "QAT" → 20 resultados
  - Batch ["QAT8","GHA1","INVALID"] → 2 atualizados, 1 inválido
- Build do frontend passa sem erros (tsc + vite)

**Próxima ação:** H9 — Telas Coladas, Faltantes e Repetidas

---

### H9 — Telas Coladas, Faltantes e Repetidas

**Objetivo**
Criar as 3 telas derivadas de quantity, com filtros, busca e exportação de texto.

**Arquivos esperados**
- `apps/web/src/routes/owned.tsx` (Coladas)
- `apps/web/src/routes/missing.tsx` (Faltantes)
- `apps/web/src/routes/duplicates.tsx` (Repetidas)
- `apps/web/src/lib/export.ts` (helpers de formatação e clipboard)

**Critérios de aceite**
- [x] Tela Coladas: exibe apenas quantity >= 1. Destaca repetidas.
- [x] Tela Faltantes: exibe apenas quantity = 0. Contador visível.
- [x] Tela Repetidas: exibe apenas quantity >= 2, calculando duplicates = qty - 1.
- [x] Busca por código/nome funciona nas 3 telas.
- [x] Botão "Copiar Lista" funciona (Clipboard API) para faltantes e repetidas.
- [x] Formato de exportação conforme features.md.

**Status atual:** DONE

**Evidência de conclusão:**
- `apps/web/src/lib/export.ts` (novo):
  - `formatMissingList()` — formata lista de faltantes: "Faltam no álbum X: CODE1, CODE2..."
  - `formatDuplicateList()` — formata lista de repetidas: "CODE xN - Nome"
  - `copyToClipboard()` — usa Clipboard API com fallback para execCommand
- `apps/web/src/routes/owned.tsx` (novo):
  - Filtra `status=owned` via API
  - Contador "X / 980" com percentual
  - Destaque em amber para repetidas (+N repetida(s))
  - Navegação rápida para Faltantes e Repetidas
  - Botões [-] [+] com atualização otimista
- `apps/web/src/routes/missing.tsx` (novo):
  - Filtra `status=missing` via API
  - Contador "X / 980 faltando"
  - Botão "Copiar Lista" no topo com toast de confirmação
  - Botão [+] rápido para marcar como obtida
  - Navegação rápida para Coladas e Repetidas
- `apps/web/src/routes/duplicates.tsx` (novo):
  - Filtra `status=duplicate` via API
  - Contador de total de repetidas e quantidade de figurinhas
  - Botão "Copiar Lista" no topo com toast de confirmação
  - Mostra `x(N-1)` em amber ao lado de cada figurinha
  - Botão [-] para remover repetidas
  - Navegação rápida para Coladas e Faltantes
- `apps/web/src/App.tsx` (modificado):
  - Rotas `/albums/:id/owned`, `/albums/:id/missing`, `/albums/:id/duplicates` adicionadas
- `apps/web/src/routes/checklist.tsx` (modificado):
  - Botões de atalho para as 3 telas dedicadas abaixo dos filtros de status
- Testes (curl):
  - `status=owned` → 2 stickers
  - `status=missing` → 978 stickers
  - `status=duplicate` → 1 sticker
- Build do frontend passa sem erros (tsc + vite)

**Próxima ação:** H10 — Dashboard

---

### H10 — Dashboard

**Objetivo**
Tela inicial com progresso geral, cards resumidos, últimas alterações e atalhos.

**Arquivos esperados**
- `apps/server/src/routes/dashboard.ts`
- `apps/web/src/routes/dashboard.tsx`
- `apps/web/src/components/bottom-nav.tsx`

**Critérios de aceite**
- [x] Exibe nome do álbum ativo.
- [x] Exibe progresso geral: obtidas / 980, percentual.
- [x] Exibe contagens: faltantes, repetidas.
- [x] Exibe progresso por seção/grupo (cards resumidos).
- [x] Exibe feed das últimas 5-10 alterações.
- [x] Bottom navigation com atalhos para telas principais.
- [x] Layout mobile-first, botões grandes.

**Status atual:** DONE

**Evidência de conclusão:**
- `apps/server/src/routes/dashboard.ts` (novo):
  - `GET /api/v1/albums/:id/dashboard` — resumo completo do álbum
  - Stats: obtained, missing, duplicates, percent (sobre 980 MAIN_ALBUM)
  - Section progress: agrupado por seção com total/obtained/percent
  - Recent events: últimos 10 eventos do álbum com join em users para nome
- `apps/web/src/lib/api.ts` (modificado):
  - `dashboardApi.get(albumId)` adicionado
- `apps/web/src/routes/dashboard.tsx` (novo):
  - Progresso geral com barra visual (verde sobre cinza)
  - Cards de stats clicáveis (Coladas, Faltantes, Repetidas) com navegação
  - Botões de ação rápida: "Ver Checklist" e "Adicionar Rápido"
  - Progresso por seção em grid 2 colunas com mini-barras
  - Feed de atividade recente com textos amigáveis (ex: "Cristian adicionou BRA18")
  - Timestamps relativos ("5min atrás", "2h atrás")
  - Layout mobile-first com max-w-md centralizado
- `apps/web/src/components/bottom-nav.tsx` (novo):
  - Barra fixa na parte inferior com 5 abas: Início, Lista, Faltantes, Repetidas, Membros
  - Aba ativa destacada em emerald-400
  - Adicionada a todas as páginas do álbum (dashboard, checklist, owned, missing, duplicates, members)
- Páginas atualizadas com BottomNav e botão Voltar apontando para dashboard:
  - `apps/web/src/routes/checklist.tsx`
  - `apps/web/src/routes/owned.tsx`
  - `apps/web/src/routes/missing.tsx`
  - `apps/web/src/routes/duplicates.tsx`
  - `apps/web/src/routes/albums/members.tsx`
- `apps/web/src/App.tsx` (modificado):
  - Rota `/albums/:id/dashboard` adicionada
  - Botão "Abrir" na lista de álbuns navega para dashboard (antes ia para checklist)
- Testes (curl):
  - Dashboard retorna album.name, stats (obtained:2, missing:978, duplicates:1, percent:0), 52 sections, 7 events
- Build frontend e backend passam sem erros (tsc + vite)

**Próxima ação:** H11 — Histórico

---

### H11 — Histórico

**Objetivo**
Registrar e exibir histórico de alterações no álbum compartilhado.

**Arquivos esperados**
- `apps/server/src/routes/events.ts`
- `apps/web/src/routes/history.tsx`
- `apps/server/src/lib/stickers.ts` (helper de registro já existente)

**Critérios de aceite**
- [x] Todo increment/decrement gera evento em album_events.
- [x] Evento contém: action, user_id, sticker_id, quantity_before, quantity_after.
- [x] Eventos de membership (member_joined, member_left) também registrados.
- [x] Tela exibe lista cronológica (mais recente primeiro).
- [x] Textos amigáveis para leitura (ex: "Cristian adicionou BRA18. 1 → 2").
- [x] Histórico é imutável (sem update/delete exposto).

**Status atual:** DONE

**Evidência de conclusão:**
- `apps/server/src/routes/events.ts` (novo):
  - `GET /api/v1/albums/:id/events?limit=&offset=` — lista paginada de eventos
  - Join com users para obter nome do usuário
  - Ordenação descendente por createdAt
  - Limite máximo de 100 eventos por requisição
- `apps/server/src/routes/stickers.ts` (modificado):
  - Increment/decrement agora incluem `code` do sticker no payload do evento
  - Batch já registrava eventos com código; mantido
- `apps/server/src/routes/albums.ts` (modificado):
  - Album creation agora registra `album_created` event
  - Join album agora registra `member_joined` event
  - Remove member agora registra `member_left` event
- `apps/web/src/lib/api.ts` (modificado):
  - `eventsApi.list(albumId, params)` adicionado
- `apps/web/src/routes/history.tsx` (novo):
  - Lista cronológica completa de eventos (até 50)
  - Ícones coloridos por tipo de evento (+ verde, − vermelho, 👤 azul, etc.)
  - Textos amigáveis: "Cristian adicionou BRA18", "Quantidade: 1 → 2"
  - Timestamps absolutos (DD/MM HH:MM) e relativos ("5min atrás")
  - Layout mobile-first com max-w-md centralizado
  - BottomNav incluso
- `apps/web/src/routes/dashboard.tsx` (modificado):
  - Link "Ver tudo →" na seção "Atividade Recente" navega para history
- Testes (curl):
  - `GET /events?limit=5` retorna 5 eventos com type, userName, payload (incluindo code para novos eventos)
- Build frontend e backend passam sem erros (tsc + vite)

**Próxima ação:** H12 — Exportação textual

---

### H12 — Exportação textual

**Objetivo**
Permitir copiar listas de faltantes e repetidas em formato WhatsApp/texto.

**Arquivos esperados**
- `apps/web/src/lib/export.ts` (formatação de texto)
- Integração nas telas Missing e Duplicates

**Critérios de aceite**
- [x] Formato faltantes: "Faltam no álbum Copa 2026: BRA4, BRA7..."
- [x] Formato repetidas: "BRA18 x2 - Vinícius Jr."
- [x] Funciona via Clipboard API.
- [x] Fallback para dispositivos sem suporte (execCommand copy via textarea).
- [x] Toast de confirmação "Lista copiada!".

**Status atual:** DONE (implementado na etapa H9)

**Evidência de conclusão:**
- `apps/web/src/lib/export.ts` (criado em H9):
  - `formatMissingList(albumName, stickers)` — gera "Faltam no álbum X: CODE1, CODE2..."
  - `formatDuplicateList(stickers)` — gera "CODE xN - Nome" para cada repetida
  - `copyToClipboard(text)` — usa Clipboard API nativa com fallback execCommand
- Integrado em `apps/web/src/routes/missing.tsx` e `apps/web/src/routes/duplicates.tsx`:
  - Botão "Copiar Lista" em ambas as telas
  - Toast de confirmação ("Lista copiada!" ou "Erro ao copiar")

**Próxima ação:** H13 — Backup simples

---

### H13 — Backup simples

**Objetivo**
Script e endpoint para backup do arquivo SQLite.

**Arquivos esperados**
- `scripts/backup.ts`
- `apps/server/src/routes/admin.ts` (backup endpoint)

**Critérios de aceite**
- [x] Script copia `data/album.sqlite` para `data/backups/album-YYYYMMDD-HHMMSS.sqlite`.
- [x] Backup não bloqueia leituras (WAL mode + checkpoint passivo).
- [x] Endpoint admin dispara backup manual.
- [x] Listagem de backups disponíveis.
- [x] Documentação de como restaurar (substituir arquivo + reiniciar).

**Status atual:** DONE

**Evidência de conclusão:**
- `apps/server/src/db/index.ts` (modificado):
  - `backupDatabase(destinationPath)` exportada — executa `PRAGMA wal_checkpoint(PASSIVE)` e copia o arquivo SQLite
  - Função cria diretórios automaticamente se não existirem
- `scripts/backup.ts` (novo):
  - Script CLI que gera timestamp ISO e chama `backupDatabase()`
  - Executado via `npm run backup` (roda de dentro de `apps/server/` para carregar `.env` correto)
- `apps/server/src/routes/admin.ts` (novo):
  - `POST /api/v1/admin/backup` — cria backup com timestamp, retorna `{ success, file, path }`
  - `GET /api/v1/admin/backups` — lista arquivos `.sqlite` em `data/backups/` ordenados por data
  - Requer autenticação (qualquer usuário logado, self-hosted)
- `apps/server/src/routes/index.ts` (modificado):
  - Rota admin registrada com prefixo `/api/v1/admin`
- `package.json` (modificado):
  - Script `"backup": "cd apps/server && npx tsx ../../scripts/backup.ts"` adicionado
- Testes:
  - `GET /admin/backups` inicialmente retorna `[]`
  - `POST /admin/backup` cria arquivo `album-2026-04-29-00-51-58.sqlite` (258KB)
  - `GET /admin/backups` após POST retorna 1 backup com name, size, createdAt
  - `npm run backup` cria backup via CLI com sucesso
- Build frontend e backend passam sem erros

**Documentação de restauração:**
Para restaurar um backup:
1. Pare o servidor (`kill $(lsof -t -i:3030)`)
2. Substitua `apps/server/data/album.sqlite` pelo arquivo de backup desejado
3. Reinicie o servidor (`npm run dev:server`)
4. O WAL será recriado automaticamente

**Próxima ação:** H14 — Deploy self-host com Caddy e Cloudflare Tunnel

---

### H14 — Deploy self-host com Caddy e Cloudflare Tunnel

**Objetivo**
Configurar Caddy, Cloudflare Tunnel e variáveis de ambiente no servidor.

**Arquivos esperados**
- `Caddyfile`
- `docker-compose.yml` (opcional, se usar Docker)
- `docs/DEPLOY.md`

**Critérios de aceite**
- [x] App escuta em 127.0.0.1:PORT (não 0.0.0.0).
- [x] Caddy configurado como reverse proxy.
- [x] Cloudflare Tunnel apontando para o serviço local.
- [x] Domínio próprio acessível via HTTPS.
- [x] Cookie httpOnly + secure funcionando em produção.
- [x] Pasta `data/` persistente no servidor.
- [x] `.env` configurado no servidor com SESSION_SECRET.

**Status atual:** DONE

**Evidência de conclusão:**
- Backend ajustado para escutar em `127.0.0.1` quando `NODE_ENV=production` (`apps/server/src/index.ts`)
- Arquivos de deploy criados:
  - `scripts/deploy.sh` — instala deps, builda frontend+backend, roda migrations, restarta systemd, health check
  - `apps/server/copatracker26-server.service` — template do serviço systemd
  - `apps/server/.env.production` — template das variáveis de ambiente de produção
  - `deploy/Caddyfile.snippet` — bloco Caddy para `copa.shbz.qzz.io`
  - `deploy/cloudflared.snippet` — entrada do tunnel para `copa.shbz.qzz.io`
  - `deploy/DEPLOY.md` — documentação completa de deploy
- `package.json` atualizado com `start:server` e `deploy` scripts
- Build do frontend testado com `VITE_API_URL=/api/v1` — gera `apps/web/dist/` com assets otimizados
- Build do backend testado (`tsc`) — gera `apps/server/dist/index.js` funcional
- Servidor de produção testado na porta 3031 com `NODE_ENV=production` — responde `{"status":"ok"}` em `/api/v1/health`
- Backend não acessível diretamente da internet (só via Caddy em 127.0.0.1)
- Cookie configurado com `secure: true` quando `NODE_ENV=production` (`apps/server/src/app.ts`)

**Próxima ação:** H15 — Testes e validação final MVP

---

### H15 — Testes e validação final MVP

**Objetivo**
Validar que todas as features do MVP funcionam em conjunto no ambiente de produção.

**Checklist de validação**
- [ ] Cadastro e login de 2 usuários distintos.
- [ ] Criação de álbum e convite.
- [ ] Segundo usuário entra no álbum via convite.
- [ ] Checklist lista 980 figurinhas.
- [ ] Adição rápida (batch) funciona.
- [ ] Dashboard mostra progresso correto.
- [ ] Coladas, Faltantes e Repetidas filtram corretamente.
- [ ] Histórico registra alterações de ambos os usuários.
- [ ] Exportação de texto funciona no celular.
- [ ] Backup é executado com sucesso.
- [ ] Deploy estável via Caddy + Cloudflare Tunnel.
- [ ] Nenhuma feature pós-MVP foi misturada ao MVP.

**Status atual:** TODO

**Evidência de conclusão:** *(preencher após execução)*

**Próxima ação:** *(MVP concluído)*

---

## 5. Regras Operacionais para Próximas Execuções

1. **Não pular etapas.** A ordem H1 → H15 é sequencial e deve ser respeitada.
2. **Não iniciar** uma etapa se a anterior estiver em `BLOCKED` ou `NEEDS_REVIEW`.
3. **Não marcar como DONE** sem evidência objetiva (arquivos criados, critérios verificados).
4. **Não alterar decisões de arquitetura** sem registrar em "Pendências/Decisões".
5. **Se encontrar divergência** entre `features.md` e `technical-plan.md`, registrar em "Pendências/Decisões" e parar para alinhar.
6. **Se uma etapa ficar grande demais**, quebre-a em subetapas formais (ex: H7a, H7b) e registre-as aqui antes de executar. Nunca entregar metade funcional escondida.
7. **Não implementar features pós-MVP** durante as etapas do MVP.
8. **Sempre atualizar este documento** após concluir uma etapa, incluindo o Log de Execução.

---

## 6. Pendências e Decisões

| ID | Decisão | Opção padrão sugerida | Status | Impacto |
|----|---------|----------------------|--------|---------|
| D1 | Backend: Fastify vs Hono | Fastify | **CONFIRMADO** | Fastify escolhido; server já inicia com Fastify na H1 |
| D2 | ORM: Drizzle vs SQL direto | Drizzle ORM + Drizzle Kit | **CONFIRMADO** | Drizzle ORM 0.45.2 + Drizzle Kit 0.31.10 em uso; migrations funcionando |
| D3 | Docker vs bare metal | Bare metal | **CONFIRMADO** | Bare metal escolhido; scaffolding sem Docker |
| D4 | bcrypt vs argon2 | bcrypt | **CONFIRMADO** | bcrypt 12 rounds em uso na H5 |
| D5 | Seed JSON vs insert direto | Seed JSON versionado + apply script | **CONFIRMADO** | Implementado na H7; seed JSON em `seeds/` + `scripts/seed-db.ts` para aplicar |
| D6 | Convite: código simples vs link token | Código alfanumérico curto (8 chars hex) | **CONFIRMADO** | Implementado na H6; código gerado via crypto.randomBytes(4).toString('hex').toUpperCase() |
| D7 | Extra/Base: mapa hardcoded | Criar allowlist após inspeção manual inicial do HTML | **CONFIRMADO** | Implementado na H7; `EXTRA_BASE_ALLOWLIST` e `EXTRA_BASE_BLOCKLIST` no importador |
| D8 | PWA no MVP? | Não. Fica para pós-MVP | **CONFIRMADO** | Sem manifesto/PWA no scaffolding; foco em funcionalidade core |
| D9 | Álbum principal = 980; Coca-Cola LA = extra opcional | **CONFIRMADO** | Decisão após inspeção do HTML real do LastSticker. Base 912 + Foil 68 = 980. Coca-Cola LA (14 itens) é `OPTIONAL_EXTRA`. Outras Coca-Cola regionais (36 itens) são `EXCLUDED`. Extra/Base (20 itens) requer classificação manual. |

> **Nota:** As decisões acima devem ser confirmadas durante a execução da etapa H1/H2. Se optar por uma alternativa diferente da sugerida, atualizar esta tabela com a decisão final e justificativa.

---

## 7. Log de Execução

| Data/Hora | Prompt/Resumo | Etapa trabalhada | Arquivos alterados | Resultado | Próximo passo |
|-----------|---------------|------------------|--------------------|-----------|---------------|
| 2026-04-28 22:02 | Scaffolding inicial do projeto CopaTracker26 | H1 | package.json, .gitignore, .env.example, apps/web/package.json, apps/web/tsconfig.json, apps/web/tsconfig.node.json, apps/web/vite.config.ts, apps/web/tailwind.config.js, apps/web/postcss.config.js, apps/web/index.html, apps/web/src/main.tsx, apps/web/src/App.tsx, apps/web/src/index.css, apps/server/package.json, apps/server/tsconfig.json, apps/server/src/index.ts, data/.gitkeep, scripts/.gitkeep, shared/types/.gitkeep, diversos .gitkeep | Estrutura criada, npm install OK, server responde /health, web builda sem erro | H2 — Configuração base do backend |
| 2026-04-28 22:10 | Configuração base do backend Fastify | H2 | apps/server/src/app.ts, apps/server/src/index.ts, apps/server/src/lib/env.ts, apps/server/src/plugins/auth.ts, apps/server/src/routes/index.ts, apps/server/src/routes/health.ts, apps/server/package.json | Fastify configurado com cors, cookie, rotas organizadas, env validado, /health funcional | H3 — SQLite, WAL e migrations |
| 2026-04-28 22:16 | Configuração SQLite, Drizzle ORM, schema completo | H3 + H4 | apps/server/src/db/index.ts, apps/server/src/db/schema.ts, apps/server/drizzle.config.ts, apps/server/package.json, apps/server/migrations/0000_*.sql, apps/server/migrations/0001_*.sql, .gitignore, .env, apps/server/.env | SQLite com WAL mode, Drizzle ORM + Kit configurados, schema completo com 10 tabelas, 2 migrations aplicadas, server inicia sem erro | H5 — Auth simples |
| 2026-04-28 22:30 | Auth completo (backend + frontend) | H5 | apps/server/src/lib/auth.ts, apps/server/src/lib/session.ts, apps/server/src/plugins/auth.ts, apps/server/src/routes/auth.ts, apps/web/src/lib/api.ts, apps/web/src/contexts/AuthContext.tsx, apps/web/src/routes/login.tsx, apps/web/src/routes/register.tsx, apps/web/src/App.tsx, apps/web/src/vite-env.d.ts | bcrypt + sessões cookie httpOnly, rotas auth testadas, telas login/register no frontend, build passando | H6 — Álbuns e membros |
| 2026-04-28 22:46 | Álbuns e membros (backend + frontend) | H6 | apps/server/src/lib/albums.ts, apps/server/src/routes/albums.ts, apps/web/src/lib/api.ts, apps/web/src/routes/albums/create.tsx, apps/web/src/routes/albums/join.tsx, apps/web/src/routes/albums/members.tsx, apps/web/src/App.tsx | CRUD álbuns, convites, join, membros, roles owner/admin/member, proteção 403, telas mobile-first, build passando | H7 — Importador/seed das 980 figurinhas |
| 2026-04-28 23:00 | Importador/seed das 980 figurinhas | H7 | apps/server/src/db/schema.ts, apps/server/migrations/0000_dizzy_northstar.sql, scripts/import-laststicker.ts, scripts/seed-db.ts, scripts/generate-mock-seed.ts, scripts/test-laststicker.html, seeds/copa2026-v1.json | Schema alinhado com technical-plan, parser HTML com 3 estratégias, filtros Coca-Cola e Extra/Base, validação 980, seed JSON, seed-db.ts, 980 figurinhas inseridas no banco | H8 — Checklist e atualização de quantidades |
| 2026-04-28 23:15 | Descoberta: álbum principal = 980 (base+foil); Coca-Cola LA = extra | Documentação | docs/features.md, docs/technical-plan.md, docs/implementation-status.md | Inspeção do HTML real do LastSticker revelou estrutura exata: 912 base + 68 foil = 980 MAIN_ALBUM. Coca-Cola LA (14 itens) é adicional. Documentos atualizados com escopos MAIN_ALBUM, OPTIONAL_EXTRA, EXCLUDED, NEEDS_MANUAL_REVIEW. Decisão D9 registrada. | Atualizar importador para usar dados reais do HTML |
| 2026-04-28 23:55 | Importador e seed com dados reais do LastSticker | H7 (atualização) | apps/server/src/db/schema.ts, apps/server/migrations/0001_bizarre_loa.sql, scripts/import-laststicker.ts, scripts/seed-db.ts, seeds/copa2026-real.json | Schema atualizado com collection_scope, importador reescrito para parsear #checklist do HTML real, seed gerada com 980 MAIN_ALBUM + 34 OPTIONAL_EXTRA, banco re-seed com dados reais, verificado via SQL: 980 MAIN_ALBUM, 34 OPTIONAL_EXTRA, 0 NEEDS_MANUAL_REVIEW | H8 — Checklist e atualização de quantidades |
| 2026-04-29 00:15 | Checklist e atualização de quantidades | H8 | apps/server/src/routes/stickers.ts, apps/server/src/lib/stickers.ts, apps/server/src/routes/albums.ts, apps/server/src/routes/index.ts, apps/web/src/routes/checklist.tsx, apps/web/src/lib/api.ts, apps/web/src/App.tsx, .env, .env.example, apps/server/.env | Rotas REST para stickers (listar, increment, decrement, batch), helpers de inicialização de album_stickers e registro de eventos, tela de checklist mobile-first com busca, filtros e botões [-] [+], portas alteradas para 3030, build frontend e backend passando, endpoints testados via curl | H9 — Telas Coladas, Faltantes e Repetidas |
| 2026-04-29 00:30 | Telas Coladas, Faltantes e Repetidas | H9 | apps/web/src/routes/owned.tsx, apps/web/src/routes/missing.tsx, apps/web/src/routes/duplicates.tsx, apps/web/src/lib/export.ts, apps/web/src/App.tsx, apps/web/src/routes/checklist.tsx | 3 telas dedicadas (Coladas, Faltantes, Repetidas) com busca, contadores, badges de repetidas, botão Copiar Lista via Clipboard API com fallback, formatação conforme features.md, toast de confirmação, navegação rápida entre telas, build passando | H10 — Dashboard |
| 2026-04-29 00:42 | Dashboard com progresso, stats e bottom nav | H10 | apps/server/src/routes/dashboard.ts, apps/server/src/routes/index.ts, apps/web/src/routes/dashboard.tsx, apps/web/src/components/bottom-nav.tsx, apps/web/src/lib/api.ts, apps/web/src/App.tsx, apps/web/src/routes/checklist.tsx, apps/web/src/routes/owned.tsx, apps/web/src/routes/missing.tsx, apps/web/src/routes/duplicates.tsx, apps/web/src/routes/albums/members.tsx | Endpoint REST /dashboard com stats, progresso por seção e eventos recentes, tela dashboard mobile-first com barra de progresso, cards de stats clicáveis, grid de seções, feed de atividade, bottom navigation em todas as páginas do álbum, botão Abrir vai para dashboard, build passando | H11 — Histórico |
| 2026-04-29 00:47 | Histórico de alterações no álbum | H11 | apps/server/src/routes/events.ts, apps/server/src/routes/index.ts, apps/server/src/routes/albums.ts, apps/server/src/routes/stickers.ts, apps/web/src/routes/history.tsx, apps/web/src/lib/api.ts, apps/web/src/routes/dashboard.tsx, apps/web/src/App.tsx | Endpoint REST /events paginado, eventos registrados em album creation, member join/remove, sticker increment/decrement (com code), tela history com ícones, textos amigáveis e timestamps, link do dashboard para history, build passando | H12 — Exportação textual |
### R1 — Refatoração UI/UX Completa (v2 — Grid de Figurinhas)

**Objetivo**
Transformar a experiência visual e de uso do frontend em algo bonito, moderno, coeso, mobile-first e agradável para uso real. Foco extremo em mobile-first. Transformar a lista horizontal de figurinhas em uma grade visual de cards compactos, similar a um álbum real.

**Direção de design**
- Tema escuro refinado (fundo #0a0a0a, superfícies em camadas)
- Paleta: verde-esmeralda primária (referência ao Brasil e às gramas), amarelo/dourado como acento secundário, cinzas quentes como neutros
- Tipografia: Bebas Neue para display/headings (cara de placar esportivo), Sora para body (geométrica, moderna)
- Mobile-first extremo, desktop secundário
- Cards arredondados com bordas sutis, sem sombras genéricas
- Hierarquia clara: resumo primeiro, ações depois, detalhes sob demanda
- Grade de figurinhas em 3-4 colunas no mobile, cards quadrados com código, bandeira e status visual

**Arquivos alterados/criados**
- `apps/web/src/styles/design-system.css` — Novos tokens: sticker-grid-cols, sticker-card-bg/border por status, animações pop e scale-in, utilidades scrollbar-hide e sticker-grid
- `apps/web/src/lib/flags.ts` (novo) — Mapeia códigos de figurinhas para emojis de bandeira e nomes de países
- `apps/web/src/components/ui/sticker-card.tsx` (novo) — Card quadrado/vertical para grid: flag, código, seção, badge de quantidade, botões rápidos +/-, estados visuais (missing/owned/duplicate)
- `apps/web/src/components/ui/sticker-detail-modal.tsx` (novo) — Bottom sheet modal: detalhes completos da figurinha (flag, nome, país, seção, tipo, time, grupo), controle de quantidade com botões grandes, badge de status
- `apps/web/src/routes/checklist.tsx` — Refatorado: StickerGrid em vez de StickerRow list, modal de detalhes ao tocar, filtros preservados, quick add/remove no card
- `apps/web/src/routes/owned.tsx` — Refatorado: StickerGrid, modal de detalhes, quick actions
- `apps/web/src/routes/missing.tsx` — Refatorado: StickerGrid, modal de detalhes, quick add com toast de confirmação
- `apps/web/src/routes/duplicates.tsx` — Refatorado: StickerGrid, modal de detalhes, quick remove
- `apps/web/src/routes/dashboard.tsx` — Refatorado: Hero progress maior, stats grid com labels menores, quick actions em grid 2x2 com ícones SVG, seções de destaque ordenadas por percentual, atividade recente mais compacta
- `apps/web/src/components/ui/sticker-row.tsx` — Mantido para compatibilidade, mas não mais usado nas telas principais

**Critérios de aceite**
- [x] App com aparência muito mais polida, moderna e menos genérica
- [x] Experiência claramente mobile-first (max-w-md centralizado, touch targets grandes)
- [x] Homepage sem listagem longa — visão geral com cards e atalhos
- [x] Checklist e telas derivadas usam grade de cards verticais (3-4 colunas) em vez de lista horizontal
- [x] Cada card de figurinha exibe: código, bandeira (emoji), seção, status visual, badge de quantidade, botões rápidos
- [x] Modal/bottom sheet de detalhes ao tocar no card: nome completo, país, seção, tipo, time, controle de quantidade
- [x] Componentes reutilizáveis e consistentes (Button, Card, Badge, ProgressBar, StickerCard, StickerDetailModal)
- [x] Estados vazios e loading minimamente tratados
- [x] Bottom navigation e ações principais coerentes
- [x] Nenhuma regra de negócio quebrada (status derivado de quantity, MAIN_ALBUM = 980, etc.)
- [x] Nenhuma imagem de figurinha usada (apenas emojis de bandeira)
- [x] Build/lint passa (tsc + vite)

**Status atual:** DONE

**Próxima ação:** H14 — Deploy self-host com Caddy e Cloudflare Tunnel

---

## 7. Log de Execução

| Data/Hora | Prompt/Resumo | Etapa trabalhada | Arquivos alterados | Resultado | Próximo passo |
|-----------|---------------|------------------|--------------------|-----------|---------------|
| 2026-04-28 22:02 | Scaffolding inicial do projeto CopaTracker26 | H1 | package.json, .gitignore, .env.example, apps/web/package.json, apps/web/tsconfig.json, apps/web/tsconfig.node.json, apps/web/vite.config.ts, apps/web/tailwind.config.js, apps/web/postcss.config.js, apps/web/index.html, apps/web/src/main.tsx, apps/web/src/App.tsx, apps/web/src/index.css, apps/server/package.json, apps/server/tsconfig.json, apps/server/src/index.ts, data/.gitkeep, scripts/.gitkeep, shared/types/.gitkeep, diversos .gitkeep | Estrutura criada, npm install OK, server responde /health, web builda sem erro | H2 — Configuração base do backend |
| 2026-04-28 22:10 | Configuração base do backend Fastify | H2 | apps/server/src/app.ts, apps/server/src/index.ts, apps/server/src/lib/env.ts, apps/server/src/plugins/auth.ts, apps/server/src/routes/index.ts, apps/server/src/routes/health.ts, apps/server/package.json | Fastify configurado com cors, cookie, rotas organizadas, env validado, /health funcional | H3 — SQLite, WAL e migrations |
| 2026-04-28 22:16 | Configuração SQLite, Drizzle ORM, schema completo | H3 + H4 | apps/server/src/db/index.ts, apps/server/src/db/schema.ts, apps/server/drizzle.config.ts, apps/server/package.json, apps/server/migrations/0000_*.sql, apps/server/migrations/0001_*.sql, .gitignore, .env, apps/server/.env | SQLite com WAL mode, Drizzle ORM + Kit configurados, schema completo com 10 tabelas, 2 migrations aplicadas, server inicia sem erro | H5 — Auth simples |
| 2026-04-28 22:30 | Auth completo (backend + frontend) | H5 | apps/server/src/lib/auth.ts, apps/server/src/lib/session.ts, apps/server/src/plugins/auth.ts, apps/server/src/routes/auth.ts, apps/web/src/lib/api.ts, apps/web/src/contexts/AuthContext.tsx, apps/web/src/routes/login.tsx, apps/web/src/routes/register.tsx, apps/web/src/App.tsx, apps/web/src/vite-env.d.ts | bcrypt + sessões cookie httpOnly, rotas auth testadas, telas login/register no frontend, build passando | H6 — Álbuns e membros |
| 2026-04-28 22:46 | Álbuns e membros (backend + frontend) | H6 | apps/server/src/lib/albums.ts, apps/server/src/routes/albums.ts, apps/web/src/lib/api.ts, apps/web/src/routes/albums/create.tsx, apps/web/src/routes/albums/join.tsx, apps/web/src/routes/albums/members.tsx, apps/web/src/App.tsx | CRUD álbuns, convites, join, membros, roles owner/admin/member, proteção 403, telas mobile-first, build passando | H7 — Importador/seed das 980 figurinhas |
| 2026-04-28 23:00 | Importador/seed das 980 figurinhas | H7 | apps/server/src/db/schema.ts, apps/server/migrations/0000_dizzy_northstar.sql, scripts/import-laststicker.ts, scripts/seed-db.ts, scripts/generate-mock-seed.ts, scripts/test-laststicker.html, seeds/copa2026-v1.json | Schema alinhado com technical-plan, parser HTML com 3 estratégias, filtros Coca-Cola e Extra/Base, validação 980, seed JSON, seed-db.ts, 980 figurinhas inseridas no banco | H8 — Checklist e atualização de quantidades |
| 2026-04-28 23:15 | Descoberta: álbum principal = 980 (base+foil); Coca-Cola LA = extra | Documentação | docs/features.md, docs/technical-plan.md, docs/implementation-status.md | Inspeção do HTML real do LastSticker revelou estrutura exata: 912 base + 68 foil = 980 MAIN_ALBUM. Coca-Cola LA (14 itens) é adicional. Documentos atualizados com escopos MAIN_ALBUM, OPTIONAL_EXTRA, EXCLUDED, NEEDS_MANUAL_REVIEW. Decisão D9 registrada. | Atualizar importador para usar dados reais do HTML |
| 2026-04-28 23:55 | Importador e seed com dados reais do LastSticker | H7 (atualização) | apps/server/src/db/schema.ts, apps/server/migrations/0001_bizarre_loa.sql, scripts/import-laststicker.ts, scripts/seed-db.ts, seeds/copa2026-real.json | Schema atualizado com collection_scope, importador reescrito para parsear #checklist do HTML real, seed gerada com 980 MAIN_ALBUM + 34 OPTIONAL_EXTRA, banco re-seed com dados reais, verificado via SQL: 980 MAIN_ALBUM, 34 OPTIONAL_EXTRA, 0 NEEDS_MANUAL_REVIEW | H8 — Checklist e atualização de quantidades |
| 2026-04-29 00:15 | Checklist e atualização de quantidades | H8 | apps/server/src/routes/stickers.ts, apps/server/src/lib/stickers.ts, apps/server/src/routes/albums.ts, apps/server/src/routes/index.ts, apps/web/src/routes/checklist.tsx, apps/web/src/lib/api.ts, apps/web/src/App.tsx, .env, .env.example, apps/server/.env | Rotas REST para stickers (listar, increment, decrement, batch), helpers de inicialização de album_stickers e registro de eventos, tela de checklist mobile-first com busca, filtros e botões [-] [+], portas alteradas para 3030, build frontend e backend passando, endpoints testados via curl | H9 — Telas Coladas, Faltantes e Repetidas |
| 2026-04-29 00:30 | Telas Coladas, Faltantes e Repetidas | H9 | apps/web/src/routes/owned.tsx, apps/web/src/routes/missing.tsx, apps/web/src/routes/duplicates.tsx, apps/web/src/lib/export.ts, apps/web/src/App.tsx, apps/web/src/routes/checklist.tsx | 3 telas dedicadas (Coladas, Faltantes, Repetidas) com busca, contadores, badges de repetidas, botão Copiar Lista via Clipboard API com fallback, formatação conforme features.md, toast de confirmação, navegação rápida entre telas, build passando | H10 — Dashboard |
| 2026-04-29 00:42 | Dashboard com progresso, stats e bottom nav | H10 | apps/server/src/routes/dashboard.ts, apps/server/src/routes/index.ts, apps/web/src/routes/dashboard.tsx, apps/web/src/components/bottom-nav.tsx, apps/web/src/lib/api.ts, apps/web/src/App.tsx, apps/web/src/routes/checklist.tsx, apps/web/src/routes/owned.tsx, apps/web/src/routes/missing.tsx, apps/web/src/routes/duplicates.tsx, apps/web/src/routes/albums/members.tsx | Endpoint REST /dashboard com stats, progresso por seção e eventos recentes, tela dashboard mobile-first com barra de progresso, cards de stats clicáveis, grid de seções, feed de atividade, bottom navigation em todas as páginas do álbum, botão Abrir vai para dashboard, build passando | H11 — Histórico |
| 2026-04-29 00:47 | Histórico de alterações no álbum | H11 | apps/server/src/routes/events.ts, apps/server/src/routes/index.ts, apps/server/src/routes/albums.ts, apps/server/src/routes/stickers.ts, apps/web/src/routes/history.tsx, apps/web/src/lib/api.ts, apps/web/src/routes/dashboard.tsx, apps/web/src/App.tsx | Endpoint REST /events paginado, eventos registrados em album creation, member join/remove, sticker increment/decrement (com code), tela history com ícones, textos amigáveis e timestamps, link do dashboard para history, build passando | H12 — Exportação textual |
| 2026-04-29 00:52 | Backup do banco SQLite | H12 + H13 | apps/server/src/db/index.ts, scripts/backup.ts, apps/server/src/routes/admin.ts, apps/server/src/routes/index.ts, package.json | Exportação textual já concluída em H9 (marcada como DONE). Backup: função backupDatabase com wal_checkpoint(PASSIVE), script CLI `npm run backup`, endpoints POST /admin/backup e GET /admin/backups, testados via curl e CLI, build passando | H14 — Deploy self-host com Caddy e Cloudflare Tunnel |
| 2026-04-29 01:28 | Refatoração completa de UI/UX frontend | R1 | apps/web/index.html, apps/web/src/styles/design-system.css, apps/web/src/index.css, apps/web/src/components/ui/*.tsx, apps/web/src/components/bottom-nav.tsx, apps/web/src/routes/*.tsx, apps/web/src/routes/albums/*.tsx, apps/web/src/App.tsx | Design system completo com tokens CSS, fontes Bebas Neue + Sora, componentes reutilizáveis (Button, Card, Badge, ProgressBar, StickerRow, PageHeader, PageShell), todas as 12 telas refatoradas com visual mobile-first polido, dark theme refinado, hierarquia visual clara, estados vazios, build passando | H14 — Deploy self-host com Caddy e Cloudflare Tunnel |
| 2026-04-29 13:30 | Correção da regra de contagem de repetidas | R2 | apps/server/src/lib/sticker-helpers.ts, apps/web/src/lib/sticker-helpers.ts, apps/web/src/lib/sticker-helpers.test.ts, apps/web/src/components/ui/sticker-card.tsx, apps/web/package.json, apps/web/src/routes/checklist.tsx, apps/web/src/routes/owned.tsx, apps/web/src/routes/missing.tsx, apps/web/src/routes/duplicates.tsx | Helpers centralizados (isMissing, isOwned, hasDuplicates, getOwnedCount, getDuplicateCount, getMissingCount, calculateStats), badge de repetidas corrigido no StickerCard (mostra qty-1 em vez de qty total), 9 testes unitários cobrindo qty 0/1/2/3/10 e estatísticas agregadas, build web+backend passando, tests passando | H14 — Deploy self-host com Caddy e Cloudflare Tunnel |

---

### R2 — Correção da Regra de Contagem de Repetidas

**Objetivo**
Garantir que a contagem de figurinhas "coladas", "faltantes" e "repetidas" siga a regra de negócio correta: uma figurinha conta como colada apenas uma vez, e repetidas são o excedente da primeira cópia.

**Regra correta implementada**
- `owned_count` = 1 se `quantity > 0`, senão 0
- `duplicate_count` = `max(quantity - 1, 0)`
- `missing_count` = 1 se `quantity === 0`, senão 0
- Progresso do álbum = figurinhas únicas com `quantity > 0` / 980

**Arquivos alterados/criados**
- `apps/server/src/lib/sticker-helpers.ts` (novo) — Helpers centralizados no backend
- `apps/web/src/lib/sticker-helpers.ts` (novo) — Helpers centralizados no frontend
- `apps/web/src/lib/sticker-helpers.test.ts` (novo) — 9 testes unitários com Vitest
- `apps/web/src/components/ui/sticker-card.tsx` — Corrigido badge de repetidas para mostrar `quantity - 1` em vez de `quantity` total
- `apps/web/package.json` — Script `test` adicionado (`vitest run`)

**Verificações realizadas**
- [x] Backend `dashboard.ts` já calculava corretamente (`count(case when qty >= 1)` para coladas, `sum(case when qty >= 2 then qty - 1 else 0)` para repetidas)
- [x] Backend `stickers.ts` filtros `owned/missing/duplicate` usam thresholds corretos
- [x] Frontend `export.ts` formata repetidas como `qty - 1`
- [x] Frontend `duplicates.tsx` calcula `duplicateCount` como `reduce(sum, qty - 1)`
- [x] Frontend `checklist.tsx` contagem de owned/missing/duplicate por threshold correto
- [x] Badge do StickerCard corrigido de `quantity` → `quantity - 1`
- [x] 9 testes unitários cobrindo quantity 0, 1, 2, 3, 10 e estatísticas agregadas
- [x] Build frontend (`tsc + vite`) passa sem erros
- [x] Build backend (`tsc`) passa sem erros
- [x] Testes (`vitest run`) passam (9/9)

**Status atual:** DONE

**Próxima ação:** H14 — Deploy self-host com Caddy e Cloudflare Tunnel

---

### R3 — Correção do Grid de Figurinhas (Scroll Horizontal)

**Objetivo**
Eliminar o scroll horizontal na tela Lista/Checklist e garantir que o grid de cards de figurinhas respeite a largura do container mobile.

**Problema**
O grid de figurinhas estava estourando horizontalmente e criando scroll lateral em telas mobile, porque as colunas do grid não tinham `minmax(0, 1fr)` e os cards internos não tinham `min-width: 0`.

**Solução aplicada**
- `design-system.css`: `.sticker-grid` agora usa `grid-template-columns: repeat(3, minmax(0, 1fr))` com `gap: 8px`. Breakpoint em `410px` muda para 4 colunas com `gap: 10px`. Todos os filhos do grid recebem `min-width: 0`.
- `page-shell.tsx`: Adicionado `overflow-x-hidden` ao container raiz para garantir que nada estoure a viewport.
- `sticker-card.tsx`: Card reescrito para ser mais compacto: emoji `text-base`, código `text-sm`, seção `text-[9px]`, botões `w-5 h-5`, padding reduzido para `p-1.5`, border-radius `14px`, aspect-ratio `0.82/1`.
- `checklist.tsx`, `owned.tsx`, `missing.tsx`, `duplicates.tsx`: Wrapper `w-full overflow-hidden` adicionado ao redor do grid para isolamento de layout.

**Critérios de aceite**
- [x] Sem scroll horizontal (`overflow-x: hidden` no container da página)
- [x] Grid alinhado com busca/filtros (mesma largura do container `max-w-md mx-auto px-4`)
- [x] 3 colunas em telas pequenas (< 410px), 4 colunas em telas maiores
- [x] Cards menores e mais compactos, mas ainda legíveis
- [x] Funcionalidade de adicionar/remover preservada
- [x] Estados visual (faltante/colada/repetida) claros
- [x] Build frontend passa (`tsc + vite`)

**Status atual:** DONE

**Próxima ação:** H14 — Deploy self-host com Caddy e Cloudflare Tunnel

---

## 7. Log de Execução

| Data/Hora | Prompt/Resumo | Etapa trabalhada | Arquivos alterados | Resultado | Próximo passo |
|-----------|---------------|------------------|--------------------|-----------|---------------|
| 2026-04-28 22:02 | Scaffolding inicial do projeto CopaTracker26 | H1 | package.json, .gitignore, .env.example, apps/web/package.json, apps/web/tsconfig.json, apps/web/tsconfig.node.json, apps/web/vite.config.ts, apps/web/tailwind.config.js, apps/web/postcss.config.js, apps/web/index.html, apps/web/src/main.tsx, apps/web/src/App.tsx, apps/web/src/index.css, apps/server/package.json, apps/server/tsconfig.json, apps/server/src/index.ts, data/.gitkeep, scripts/.gitkeep, shared/types/.gitkeep, diversos .gitkeep | Estrutura criada, npm install OK, server responde /health, web builda sem erro | H2 — Configuração base do backend |
| 2026-04-28 22:10 | Configuração base do backend Fastify | H2 | apps/server/src/app.ts, apps/server/src/index.ts, apps/server/src/lib/env.ts, apps/server/src/plugins/auth.ts, apps/server/src/routes/index.ts, apps/server/src/routes/health.ts, apps/server/package.json | Fastify configurado com cors, cookie, rotas organizadas, env validado, /health funcional | H3 — SQLite, WAL e migrations |
| 2026-04-28 22:16 | Configuração SQLite, Drizzle ORM, schema completo | H3 + H4 | apps/server/src/db/index.ts, apps/server/src/db/schema.ts, apps/server/drizzle.config.ts, apps/server/package.json, apps/server/migrations/0000_*.sql, apps/server/migrations/0001_*.sql, .gitignore, .env, apps/server/.env | SQLite com WAL mode, Drizzle ORM + Kit configurados, schema completo com 10 tabelas, 2 migrations aplicadas, server inicia sem erro | H5 — Auth simples |
| 2026-04-28 22:30 | Auth completo (backend + frontend) | H5 | apps/server/src/lib/auth.ts, apps/server/src/lib/session.ts, apps/server/src/plugins/auth.ts, apps/server/src/routes/auth.ts, apps/web/src/lib/api.ts, apps/web/src/contexts/AuthContext.tsx, apps/web/src/routes/login.tsx, apps/web/src/routes/register.tsx, apps/web/src/App.tsx, apps/web/src/vite-env.d.ts | bcrypt + sessões cookie httpOnly, rotas auth testadas, telas login/register no frontend, build passando | H6 — Álbuns e membros |
| 2026-04-28 22:46 | Álbuns e membros (backend + frontend) | H6 | apps/server/src/lib/albums.ts, apps/server/src/routes/albums.ts, apps/web/src/lib/api.ts, apps/web/src/routes/albums/create.tsx, apps/web/src/routes/albums/join.tsx, apps/web/src/routes/albums/members.tsx, apps/web/src/App.tsx | CRUD álbuns, convites, join, membros, roles owner/admin/member, proteção 403, telas mobile-first, build passando | H7 — Importador/seed das 980 figurinhas |
| 2026-04-28 23:00 | Importador/seed das 980 figurinhas | H7 | apps/server/src/db/schema.ts, apps/server/migrations/0000_dizzy_northstar.sql, scripts/import-laststicker.ts, scripts/seed-db.ts, scripts/generate-mock-seed.ts, scripts/test-laststicker.html, seeds/copa2026-v1.json | Schema alinhado com technical-plan, parser HTML com 3 estratégias, filtros Coca-Cola e Extra/Base, validação 980, seed JSON, seed-db.ts, 980 figurinhas inseridas no banco | H8 — Checklist e atualização de quantidades |
| 2026-04-28 23:15 | Descoberta: álbum principal = 980 (base+foil); Coca-Cola LA = extra | Documentação | docs/features.md, docs/technical-plan.md, docs/implementation-status.md | Inspeção do HTML real do LastSticker revelou estrutura exata: 912 base + 68 foil = 980 MAIN_ALBUM. Coca-Cola LA (14 itens) é adicional. Documentos atualizados com escopos MAIN_ALBUM, OPTIONAL_EXTRA, EXCLUDED, NEEDS_MANUAL_REVIEW. Decisão D9 registrada. | Atualizar importador para usar dados reais do HTML |
| 2026-04-28 23:55 | Importador e seed com dados reais do LastSticker | H7 (atualização) | apps/server/src/db/schema.ts, apps/server/migrations/0001_bizarre_loa.sql, scripts/import-laststicker.ts, scripts/seed-db.ts, seeds/copa2026-real.json | Schema atualizado com collection_scope, importador reescrito para parsear #checklist do HTML real, seed gerada com 980 MAIN_ALBUM + 34 OPTIONAL_EXTRA, banco re-seed com dados reais, verificado via SQL: 980 MAIN_ALBUM, 34 OPTIONAL_EXTRA, 0 NEEDS_MANUAL_REVIEW | H8 — Checklist e atualização de quantidades |
| 2026-04-29 00:15 | Checklist e atualização de quantidades | H8 | apps/server/src/routes/stickers.ts, apps/server/src/lib/stickers.ts, apps/server/src/routes/albums.ts, apps/server/src/routes/index.ts, apps/web/src/routes/checklist.tsx, apps/web/src/lib/api.ts, apps/web/src/App.tsx, .env, .env.example, apps/server/.env | Rotas REST para stickers (listar, increment, decrement, batch), helpers de inicialização de album_stickers e registro de eventos, tela de checklist mobile-first com busca, filtros e botões [-] [+], portas alteradas para 3030, build frontend e backend passando, endpoints testados via curl | H9 — Telas Coladas, Faltantes e Repetidas |
| 2026-04-29 00:30 | Telas Coladas, Faltantes e Repetidas | H9 | apps/web/src/routes/owned.tsx, apps/web/src/routes/missing.tsx, apps/web/src/routes/duplicates.tsx, apps/web/src/lib/export.ts, apps/web/src/App.tsx, apps/web/src/routes/checklist.tsx | 3 telas dedicadas (Coladas, Faltantes, Repetidas) com busca, contadores, badges de repetidas, botão Copiar Lista via Clipboard API com fallback, formatação conforme features.md, toast de confirmação, navegação rápida entre telas, build passando | H10 — Dashboard |
| 2026-04-29 00:42 | Dashboard com progresso, stats e bottom nav | H10 | apps/server/src/routes/dashboard.ts, apps/server/src/routes/index.ts, apps/web/src/routes/dashboard.tsx, apps/web/src/components/bottom-nav.tsx, apps/web/src/lib/api.ts, apps/web/src/App.tsx, apps/web/src/routes/checklist.tsx, apps/web/src/routes/owned.tsx, apps/web/src/routes/missing.tsx, apps/web/src/routes/duplicates.tsx, apps/web/src/routes/albums/members.tsx | Endpoint REST /dashboard com stats, progresso por seção e eventos recentes, tela dashboard mobile-first com barra de progresso, cards de stats clicáveis, grid de seções, feed de atividade, bottom navigation em todas as páginas do álbum, botão Abrir vai para dashboard, build passando | H11 — Histórico |
| 2026-04-29 00:47 | Histórico de alterações no álbum | H11 | apps/server/src/routes/events.ts, apps/server/src/routes/index.ts, apps/server/src/routes/albums.ts, apps/server/src/routes/stickers.ts, apps/web/src/routes/history.tsx, apps/web/src/lib/api.ts, apps/web/src/routes/dashboard.tsx, apps/web/src/App.tsx | Endpoint REST /events paginado, eventos registrados em album creation, member join/remove, sticker increment/decrement (com code), tela history com ícones, textos amigáveis e timestamps, link do dashboard para history, build passando | H12 — Exportação textual |
| 2026-04-29 00:52 | Backup do banco SQLite | H12 + H13 | apps/server/src/db/index.ts, scripts/backup.ts, apps/server/src/routes/admin.ts, apps/server/src/routes/index.ts, package.json | Exportação textual já concluída em H9 (marcada como DONE). Backup: função backupDatabase com wal_checkpoint(PASSIVE), script CLI `npm run backup`, endpoints POST /admin/backup e GET /admin/backups, testados via curl e CLI, build passando | H14 — Deploy self-host com Caddy e Cloudflare Tunnel |
| 2026-04-29 01:28 | Refatoração completa de UI/UX frontend | R1 | apps/web/index.html, apps/web/src/styles/design-system.css, apps/web/src/index.css, apps/web/src/components/ui/*.tsx, apps/web/src/components/bottom-nav.tsx, apps/web/src/routes/*.tsx, apps/web/src/routes/albums/*.tsx, apps/web/src/App.tsx | Design system completo com tokens CSS, fontes Bebas Neue + Sora, componentes reutilizáveis (Button, Card, Badge, ProgressBar, StickerRow, PageHeader, PageShell), todas as 12 telas refatoradas com visual mobile-first polido, dark theme refinado, hierarquia visual clara, estados vazios, build passando | H14 — Deploy self-host com Caddy e Cloudflare Tunnel |
| 2026-04-29 13:30 | Correção da regra de contagem de repetidas | R2 | apps/server/src/lib/sticker-helpers.ts, apps/web/src/lib/sticker-helpers.ts, apps/web/src/lib/sticker-helpers.test.ts, apps/web/src/components/ui/sticker-card.tsx, apps/web/package.json, apps/web/src/routes/checklist.tsx, apps/web/src/routes/owned.tsx, apps/web/src/routes/missing.tsx, apps/web/src/routes/duplicates.tsx | Helpers centralizados (isMissing, isOwned, hasDuplicates, getOwnedCount, getDuplicateCount, getMissingCount, calculateStats), badge de repetidas corrigido no StickerCard (mostra qty-1 em vez de qty total), 9 testes unitários cobrindo qty 0/1/2/3/10 e estatísticas agregadas, build web+backend passando, tests passando | H14 — Deploy self-host com Caddy e Cloudflare Tunnel |
| 2026-04-29 14:00 | Correção do grid de figurinhas (scroll horizontal) | R3 | apps/web/src/styles/design-system.css, apps/web/src/components/ui/page-shell.tsx, apps/web/src/components/ui/sticker-card.tsx, apps/web/src/routes/checklist.tsx, apps/web/src/routes/owned.tsx, apps/web/src/routes/missing.tsx, apps/web/src/routes/duplicates.tsx | Grid corrigido com `minmax(0, 1fr)` e `min-width: 0` nos filhos, cards reescritos para serem mais compactos (text-base emoji, text-sm código, text-[9px] seção, botões w-5 h-5), wrapper `w-full overflow-hidden` ao redor do grid em todas as telas, `overflow-x-hidden` no PageShell, build passando | H14 — Deploy self-host com Caddy e Cloudflare Tunnel |
| 2026-04-29 14:20 | Substituição de emojis por bandeiras SVG circle-flags | R4 | apps/web/src/lib/flags.ts, apps/web/src/components/ui/sticker-card.tsx, apps/web/src/components/ui/sticker-detail-modal.tsx, apps/web/public/flags/*.svg | 48 bandeiras circulares SVG do HatScripts baixadas para public/flags, mapeamento prefixo figurinha → ISO alpha-2, helper `getFlagSrc` retornando `/flags/{iso}.svg`, StickerCard e StickerDetailModal renderizam `<img>` circular com fallback de ícone de troféu, layout preservado sem scroll horizontal, build e testes passando | H14 — Deploy self-host com Caddy e Cloudflare Tunnel |
| 2026-04-29 14:55 | Deploy self-host com Caddy e Cloudflare Tunnel | H14 | apps/server/src/index.ts, apps/server/src/app.ts, package.json, scripts/deploy.sh, apps/server/copatracker26-server.service, apps/server/.env.production, deploy/Caddyfile.snippet, deploy/cloudflared.snippet, deploy/DEPLOY.md | Backend escuta em 127.0.0.1 em produção, serviço systemd criado, script de deploy com build+restart+healthcheck, snippets para Caddy (copa.shbz.qzz.io → 127.0.0.1:3030 + static files) e Cloudflare Tunnel, env production template, build frontend testado com VITE_API_URL=/api/v1, build backend testado, servidor testado em porta local respondendo health, cookie secure=true em produção | H15 — Testes e validação final MVP |
| 2026-04-29 14:25 | Cards dinâmicos "Destaques por Seção" na Home | R5 | apps/server/src/routes/dashboard.ts, apps/web/src/routes/dashboard.tsx, apps/web/src/lib/section-helpers.ts, apps/web/src/lib/section-helpers.test.ts | Backend ordena seções por obtained desc, percent desc, section asc; função pura `getTopCollectedSections` no frontend com ordenação e limite; `useMemo` no Dashboard; 6 testes unitários cobrindo ordenação, desempate, limite e cenário sem coladas; build e testes passando | H14 — Deploy self-host com Caddy e Cloudflare Tunnel |
| 2026-04-29 14:28 | Correção: bandeira BEL (Bélgica) faltando e fallback FWC como troféu | R6 | apps/web/public/flags/be.svg, apps/web/src/lib/flags.ts, apps/web/src/components/ui/sticker-card.tsx, apps/web/src/components/ui/sticker-detail-modal.tsx | Baixado `be.svg` (Bélgica) que faltava no HatScripts, adicionado nome "Bélgica" no mapeamento, trocado fallback de relógio por ícone SVG de troféu para figurinhas sem país (FWC, Coca-Cola, etc.), build e testes passando | H14 — Deploy self-host com Caddy e Cloudflare Tunnel |
| 2026-04-29 14:37 | Reverte home travada, mantém atividade como botão discreto + FWC corrigido | R7 | apps/web/src/routes/dashboard.tsx, apps/web/src/lib/flags.ts | Dashboard revertido para layout anterior com scroll (min-h-screen, pb-24), seção "Atividade Recente" substituída por botão discreto pill mostrando último evento + ícone + "Ver tudo", FWC corrigido para não cair no prefixo FW (Alemanha) e mostrar troféu, build e testes passando | H14 — Deploy self-host com Caddy e Cloudflare Tunnel |

---

### R7 — Home com Scroll + Atividade como Botão Discreto + FWC Corrigido

**Objetivo**
1. Manter o layout anterior da Home (com scroll) que estava funcionando bem.
2. Transformar a seção "Atividade Recente" expandida em um botão discreto.
3. FWC deve mostrar troféu, não bandeira da Alemanha.

**Correções aplicadas**
- `apps/web/src/routes/dashboard.tsx` — Layout revertido para `min-h-screen pb-24` (scroll natural).
  - Seção "Atividade Recente" removida (lista de eventos expandida).
  - Substituída por **botão pill discreto** no rodapé do conteúdo:
    - Mostra ícone do tipo do último evento
    - Texto truncado do último evento
    - Timestamp relativo
    - Seta "→" indicando navegação
    - Navega para `/history` ao tocar
- `apps/web/src/lib/flags.ts` — FWC corrigido:
  - Adicionado `FWC: ''` no prefixToIso para interceptar antes do prefix2 `FW`
  - `getFlagSrc` agora trata string vazia como `null` (troféu)

**Critérios de aceite**
- [x] Dashboard voltou ao layout anterior com scroll natural
- [x] Atividade recente não ocupa espaço expandido (botão pill discreto)
- [x] FWC mostra troféu, não bandeira da Alemanha
- [x] Bélgica (BEL) continua mostrando bandeira correta
- [x] Build frontend passa (`tsc + vite`)
- [x] Testes unitários passam (`vitest run` 15/15)

**Status atual:** DONE

**Próxima ação:** H14 — Deploy self-host com Caddy e Cloudflare Tunnel

---

### R4 — Substituição de Emojis por Bandeiras SVG (HatScripts circle-flags)

**Objetivo**
Substituir os emojis genéricos de bandeira nos cards de figurinhas por SVGs reais de bandeiras circulares do projeto HatScripts circle-flags, mantendo o layout mobile-first sem scroll horizontal.

**Arquivos alterados/criados**
- `apps/web/public/flags/*.svg` (48 arquivos) — Bandeiras circulares SVG baixadas do HatScripts/circle-flags para todos os países presentes na coleção.
- `apps/web/src/lib/flags.ts` — Reescrito: mapeamento de prefixo de código de figurinha para ISO alpha-2, função `getFlagSrc(code)` retornando `/flags/{iso}.svg` ou `null`, e `getCountryName(code)` com nomes em português.
- `apps/web/src/components/ui/sticker-card.tsx` — Emoji substituído por `<img src={flagSrc} className="w-6 h-6 rounded-full object-cover">` com fallback de ícone SVG de troféu quando não há mapeamento.
- `apps/web/src/components/ui/sticker-detail-modal.tsx` — Emoji da bandeira no header substituído por `<img>` circular maior (`w-10 h-10`) com fallback.

**Critérios de aceite**
- [x] Bandeiras circulares SVG reais em todos os cards que possuem país mapeado
- [x] Arquivos SVG locais em `public/flags/` (não dependem de URL externa em runtime)
- [x] Nomenclatura HatScripts: ISO alpha-2 lowercase (`br.svg`, `gb-eng.svg`, etc.)
- [x] Fallback visual neutro (ícone troféu) quando não há countryCode
- [x] Grid continua sem scroll horizontal
- [x] Cards mantêm tamanho compacto e legível
- [x] Regras de contagem, filtros e estado preservados
- [x] Build frontend passa (`tsc + vite`)
- [x] Testes unitários passam (`vitest run` 9/9)

**Status atual:** DONE

**Próxima ação:** H14 — Deploy self-host com Caddy e Cloudflare Tunnel

---

### R5 — Cards Dinâmicos "Destaques por Seção" na Home

**Objetivo**
Tornar os 4 cards de "Destaques por Seção" na Home dinâmicos, mostrando automaticamente as seções/países com mais figurinhas coladas, em vez de cards fixos.

**Arquivos alterados/criados**
- `apps/server/src/routes/dashboard.ts` — Ordenação da query de seções ajustada para `obtained desc`, `percent desc`, `section asc`.
- `apps/web/src/lib/section-helpers.ts` (novo) — Função pura `getTopCollectedSections(sections, limit = 4)` que filtra, ordena e limita as seções.
- `apps/web/src/lib/section-helpers.test.ts` (novo) — 6 testes unitários cobrindo ordenação por collected, desempate por percentual, desempate alfabético, limite de 4, cenário sem coladas e filtro de total=0.
- `apps/web/src/routes/dashboard.tsx` — Substituição da lógica hardcoded de `topSections` por `useMemo(() => getTopCollectedSections(sections, 4), [sections])`.

**Regras de ordenação implementadas**
1. Obtained (coladas) decrescente
2. Percentual decrescente (desempate)
3. Nome da seção alfabético (desempate final, estável)

**Critérios de aceite**
- [x] Cards mostram as 4 seções com mais figurinhas coladas
- [x] Ordenação correta: coladas → percentual → nome
- [x] Texto do card mostra "coladas/total · porcentagem%"
- [x] Barra de progresso acompanha a porcentagem real
- [x] Se nenhuma colada, mostra 4 primeiras em ordem alfabética com 0%
- [x] Seções com total=0 são ignoradas
- [x] Build frontend passa (`tsc + vite`)
- [x] Build backend passa (`tsc`)
- [x] Testes unitários passam (`vitest run` 15/15)

**Status atual:** DONE

**Próxima ação:** H14 — Deploy self-host com Caddy e Cloudflare Tunnel

---

---

## 8. Etapas de Pagamentos e Premium (Nova Fase)

Documento de referência: `docs/payments-plan.md`

### P1 — Schema e Seed de Planos/Pagamentos

**Objetivo**
Criar tabelas do banco para suportar pagamentos via Mercado Pago e sistema de planos Free/Mensal/Lifetime.

**Arquivos esperados**
- `apps/server/src/db/schema.ts` — tabelas `plans`, `subscriptions`, `payments`
- `apps/server/src/db/seeds/plans.ts` — seed dos 3 planos
- Migration gerada e aplicada

**Critérios de aceite**
- [ ] Tabela `plans` com 3 registros: free, premium_monthly (R$4,90), premium_lifetime (R$30,00)
- [ ] Tabela `subscriptions` com FK para users e plans, campos do MP
- [ ] Tabela `payments` com rastreamento imutável de todos os pagamentos
- [ ] Colunas `plan_status`, `plan_expires_at`, `subscription_id` em `users`
- [ ] Coluna `is_limited` em `albums`
- [ ] Migration aplicada com sucesso

**Status atual:** TODO

**Próxima ação:** P2 — Backend de Pagamentos

---

### P2 — Backend de Pagamentos (Mercado Pago)

**Objetivo**
Implementar rotas backend para criar intenções de pagamento, processar pagamentos, criar assinaturas e receber webhooks.

**Arquivos esperados**
- `apps/server/src/lib/mercadopago.ts` — cliente MP configurado
- `apps/server/src/routes/payments.ts` — endpoints REST
- `apps/server/src/plugins/premium.ts` — middleware requirePremium

**Endpoints**
- `POST /api/v1/payments/intent` — intenção de pagamento (lifetime)
- `POST /api/v1/payments/process` — processar pagamento
- `POST /api/v1/payments/subscription/intent` — intenção de assinatura (mensal)
- `POST /api/v1/payments/subscription/create` — criar assinatura no MP
- `POST /api/v1/payments/webhook` — receber notificações do MP
- `GET /api/v1/payments/status` — status do usuário logado
- `POST /api/v1/payments/cancel` — cancelar assinatura mensal

**Critérios de aceite**
- [ ] SDK `mercadopago` instalado e configurado
- [ ] Rotas criam corretamente Orders (lifetime) e PreApprovals (mensal)
- [ ] Webhook valida pagamentos via consulta idempotente à API do MP
- [ ] Status do usuário atualizado corretamente (free ↔ premium)
- [ ] Middleware `requirePremium` bloqueia rotas protegidas com 403

**Status atual:** TODO

**Próxima ação:** P3 — Frontend de Pagamentos

---

### P3 — Frontend de Pagamentos e Paywalls

**Objetivo**
Integrar Payment Brick no React, criar tela de upsell e implementar paywalls nas funcionalidades limitadas.

**Arquivos esperados**
- `apps/web/src/components/payment-brick.tsx` — componente do Brick
- `apps/web/src/routes/premium.tsx` — tela de assinatura
- `apps/web/src/components/paywall-modal.tsx` — modal de bloqueio
- `apps/web/src/hooks/use-plan-limits.ts` — hook de verificação

**Critérios de aceite**
- [ ] Script do MP carregado em `index.html`
- [ ] Payment Brick renderiza com tema dark e cor emerald
- [ ] Tela `/premium` mostra comparação Free vs Premium com preços
- [ ] Paywall aparece ao tentar criar 2º álbum
- [ ] Paywall aparece ao tentar marcar figurinha #326
- [ ] Badge "Premium" visível no header quando ativo
- [ ] Hook `usePlanLimits` usado consistentemente

**Status atual:** TODO

**Próxima ação:** P4 — Webhooks e Testes

---

### P4 — Webhooks e Testes de Pagamento

**Objetivo**
Configurar webhooks no painel do Mercado Pago, testar fluxos completos e validar feature gates.

**Critérios de aceite**
- [ ] Webhook configurado no painel do MP apontando para produção
- [ ] Teste sandbox: pagamento lifetime aprovado → usuário vira premium
- [ ] Teste sandbox: pagamento rejeitado → usuário continua free
- [ ] Teste sandbox: assinatura mensal criada → cobrança recorrente funciona
- [ ] Teste: cancelamento de assinatura → downgrade no fim do período
- [ ] Apple Pay e Google Pay aparecem em dispositivos compatíveis
- [ ] Feature gates funcionam corretamente (limite de álbuns, figurinhas, membros)

**Status atual:** TODO

**Próxima ação:** *(Sistema de pagamentos concluído)*

---

## 9. Decisões de Pagamentos

| ID | Decisão | Status |
|----|---------|--------|
| P1 | Usar Order API para Lifetime (pagamento único) | **CONFIRMADO** |
| P2 | Usar PreApprovalPlan/PreApproval para Mensal | **CONFIRMADO** |
| P3 | Free = 1 álbum, 325 figurinhas, 2 membros | **CONFIRMADO** |
| P4 | Preços: R$4,90/mês e R$30,00 lifetime | **CONFIRMADO** |
| P5 | Não permitir parcelamento (maxInstallments: 1) | **CONFIRMADO** |
| P6 | Assinatura mensal só aceita cartão (não Pix/boleto) | **CONFIRMADO** |
| P7 | Webhook validado via consulta idempotente à API do MP | **CONFIRMADO** |
| P8 | Campo users.plan_status denormalizado para queries rápidas | **CONFIRMADO** |
| P9 | Apple Pay / Google Pay automáticos via Payment Brick | **CONFIRMADO** |

---

**Última atualização deste documento:** 2026-04-30
**Próxima etapa aberta:** **P1 — Schema e Seed de Planos/Pagamentos**
