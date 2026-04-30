# CopaTracker26 — Plano Técnico de Implementação

Documento derivado de `docs/features.md`. Transforma as definições de produto em diretrizes técnicas objetivas para codificação posterior.

---

## A. Resumo da Arquitetura

### Frontend
- React 18+ com TypeScript
- Vite como bundler e dev server
- Tailwind CSS para estilização utilitária
- Mobile-first, layout otimizado para telas pequenas
- Bottom navigation, botões grandes, cards em vez de tabelas
- Chamadas REST para o backend (fetch/axios)
- Sem framework de metaframework (Next.js, etc) para manter simplicidade no self-host

### Backend
- Node.js com TypeScript
- Framework web leve: Fastify ou Hono
- API REST JSON, sem GraphQL
- Autenticação stateful via sessão/cookie httpOnly
- Validação de entrada em todos os endpoints de escrita
- Logs simples em stdout/stderr
- Sem dependência de serviços externos (Supabase, Firebase, Auth0)

### Banco de Dados
- SQLite em arquivo único (`data/album.sqlite`)
- WAL mode habilitado obrigatoriamente
- Busy timeout configurado (ex: 5000ms)
- Migrations versionadas em código
- Check constraints em campos críticos (quantity >= 0)
- Índices em chaves estrangeiras e campos de busca frequentes (code, section, team)

### Importador
- Script Node.js standalone (`scripts/import-laststicker.ts`)
- Parseia HTML do LastSticker offline (arquivo baixado ou fetch)
- Normaliza, filtra, classifica e valida
- Gera seed JSON validada ou insert direto via CLI
- Falha com exit code != 0 se `MAIN_ALBUM !== 980`
- Gera relatório de auditoria em JSON em caso de falha

### Deploy
- App Node escuta em `127.0.0.1:PORT` (ex: 3000)
- Caddy como reverse proxy local
- Cloudflare Tunnel apontando para o serviço local
- Domínio próprio configurado no Cloudflare
- Variáveis de ambiente em arquivo `.env` (não versionado)
- Pasta `data/` persistente para SQLite e backups

### Backup
- Script simples que copia `data/album.sqlite` para `data/backups/album-YYYYMMDD-HHMMSS.sqlite`
- Execução via cron no servidor ou manual antes de deploys/updates
- Sem serviço de backup externo no MVP

---

## B. Decisões Técnicas Pendentes

| Decisão | Opção Padrão Sugerida | Justificativa |
|---------|----------------------|---------------|
| **Backend: Fastify vs Hono** | Fastify | Ecossistema maduro, plugins oficiais para cookie/sessão, schema validation integrado, documentação extensa. Hono é mais leve mas exige montar mais peças manualmente. |
| **ORM/query builder vs SQL direto** | Drizzle ORM + Drizzle Kit | Type-safe, leve para SQLite, migrations nativas, sem prisma-client pesado. SQL direto é válido mas perde type safety e migrations estruturadas. |
| **Docker vs bare metal** | Bare metal (processo Node direto) | Menor overhead para 2 usuários, sem complexidade de volumes Docker. Docker pode ser adotado posteriormente se necessário. |
| **bcrypt vs argon2** | bcrypt | Suporte nativo estável em Node.js, suficiente para app self-hosted privado. Argon2 é superior mas requer dependência nativa extra. |
| **Sessão em cookie vs JWT** | Cookie httpOnly + sessão em banco | Stateful, revogável imediatamente, sem risco de XSS no token. JWT é stateless mas complexo de revogar e overkill para 2 usuários. |
| **Seed JSON vs insert direto** | Seed JSON versionado + script de apply | Permite auditar a seed antes de inserir, facilita rollback e comparação entre versões. O JSON é a fonte, o banco é o runtime. |
| **Onde salvar backups** | `data/backups/` no mesmo servidor | Simples, rápido de restaurar. Para MVP com 2 usuários, não justifica backup remoto complexo. |
| **Variáveis de ambiente** | `.env` carregado via dotenv no server | Padrão simples, fácil de documentar. Segredos (SESSION_SECRET) nunca versionados. |
| **ID: UUID vs INTEGER autoincrement** | INTEGER autoincrement (SQLite rowid) | Mais leve, índices menores, joins mais rápidos. UUID só se houver necessidade real de merge offline no futuro. |
| **Convite: código simples vs link token** | Código alfanumérico curto (8-12 chars) | Mais fácil de compartilhar via WhatsApp verbalmente. Link com token pode ser opção futura. |
| **Extra / Base: quem decide?** | Script com mapa hardcoded de códigos aprovados | Após inspeção manual inicial do HTML, os códigos de Extra/Base que fazem parte dos 980 são listados explicitamente no script. Qualquer código novo nessa categoria cai em NEEDS_MANUAL_REVIEW. |
| **PWA no MVP?** | Não. Manifesto e ícone ficam para pós-MVP | Foco em funcionalidade core. Instalação no celular pode ser feita via "Adicionar à Tela Inicial" do navegador sem manifesto complexo. |

---

## C. Modelo de Dados Proposto

### C1. users
Armazena credenciais e perfis.

| Campo | Tipo SQLite | Constraints | Observação |
|-------|-------------|-------------|------------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | |
| name | TEXT | NOT NULL | Nome de exibição |
| email | TEXT | NOT NULL UNIQUE | Login |
| password_hash | TEXT | NOT NULL | bcrypt hash |
| created_at | INTEGER (timestamp) | NOT NULL | Unix epoch ms |
| updated_at | INTEGER (timestamp) | NOT NULL | Unix epoch ms |

### C2. sessions
Sessões stateful para autenticação por cookie.

| Campo | Tipo SQLite | Constraints | Observação |
|-------|-------------|-------------|------------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | |
| user_id | INTEGER | NOT NULL FK → users.id ON DELETE CASCADE | |
| token_hash | TEXT | NOT NULL UNIQUE | Hash do token aleatório |
| expires_at | INTEGER (timestamp) | NOT NULL | Unix epoch ms |
| created_at | INTEGER (timestamp) | NOT NULL | Unix epoch ms |

**Índice:** `CREATE INDEX idx_sessions_token ON sessions(token_hash)`

### C3. collections
Metadados da coleção importada.

| Campo | Tipo SQLite | Constraints | Observação |
|-------|-------------|-------------|------------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | |
| name | TEXT | NOT NULL | "Copa do Mundo 2026" |
| year | INTEGER | NOT NULL | 2026 |
| source_name | TEXT | NOT NULL | "LastSticker" |
| source_url | TEXT | NOT NULL | URL da fonte |
| total_stickers | INTEGER | NOT NULL CHECK(total_stickers = 980) | 980 fixo |
| version | TEXT | NOT NULL | Hash ou data da importação |
| imported_at | INTEGER (timestamp) | NOT NULL | Unix epoch ms |

### C4. stickers
Catálogo oficial de figurinhas. Apenas leitura em runtime após importação.

| Campo | Tipo SQLite | Constraints | Observação |
|-------|-------------|-------------|------------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | |
| collection_id | INTEGER | NOT NULL FK → collections.id | |
| code | TEXT | NOT NULL | Ex: BRA18 |
| title | TEXT | NOT NULL | Nome do jogador |
| section | TEXT | NOT NULL | Seção normalizada |
| group_name | TEXT | | Grupo do álbum |
| type | TEXT | NOT NULL | player, team, logo, special |
| team | TEXT | | Seleção/time |
| sort_order | INTEGER | NOT NULL | Ordem no álbum |
| source_section | TEXT | NOT NULL | Nome original no LastSticker |
| collection_scope | TEXT | NOT NULL CHECK(collection_scope IN ('MAIN_ALBUM','OPTIONAL_EXTRA','EXCLUDED','NEEDS_MANUAL_REVIEW')) | Escopo da figurinha |
| is_promo | INTEGER (0/1) | NOT NULL DEFAULT 0 | |
| is_foil | INTEGER (0/1) | NOT NULL DEFAULT 0 | |
| is_base_album | INTEGER (0/1) | NOT NULL DEFAULT 0 | |
| is_enabled | INTEGER (0/1) | NOT NULL DEFAULT 1 | |

**Constraints:**
- `UNIQUE(collection_id, code)`
- `CHECK(quantity IS NOT NULL)` em album_stickers

### C5. albums
Álbuns compartilhados.

| Campo | Tipo SQLite | Constraints | Observação |
|-------|-------------|-------------|------------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | |
| collection_id | INTEGER | NOT NULL FK → collections.id | |
| name | TEXT | NOT NULL | "Copa 2026 - Cristian e Irmão" |
| owner_user_id | INTEGER | NOT NULL FK → users.id | Criador/admin |
| invite_code | TEXT | UNIQUE | Código para convite |
| created_at | INTEGER (timestamp) | NOT NULL | |
| updated_at | INTEGER (timestamp) | NOT NULL | |

### C6. album_members
Relação many-to-many entre usuários e álbuns com papel.

| Campo | Tipo SQLite | Constraints | Observação |
|-------|-------------|-------------|------------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | |
| album_id | INTEGER | NOT NULL FK → albums.id ON DELETE CASCADE | |
| user_id | INTEGER | NOT NULL FK → users.id ON DELETE CASCADE | |
| role | TEXT | NOT NULL CHECK(role IN ('admin','editor')) | admin ou editor |
| joined_at | INTEGER (timestamp) | NOT NULL | |

**Constraints:**
- `UNIQUE(album_id, user_id)`

### C7. album_stickers
Quantidade de cada figurinha em cada álbum. Entidade central de estado.

| Campo | Tipo SQLite | Constraints | Observação |
|-------|-------------|-------------|------------|
| album_id | INTEGER | NOT NULL FK → albums.id ON DELETE CASCADE | Parte da PK |
| sticker_id | INTEGER | NOT NULL FK → stickers.id ON DELETE CASCADE | Parte da PK |
| quantity | INTEGER | NOT NULL CHECK(quantity >= 0) | |
| updated_by | INTEGER | NOT NULL FK → users.id | Quem alterou |
| updated_at | INTEGER (timestamp) | NOT NULL | |

**Constraints:**
- `PRIMARY KEY(album_id, sticker_id)`

### C8. album_events
Histórico imutável de alterações.

| Campo | Tipo SQLite | Constraints | Observação |
|-------|-------------|-------------|------------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | |
| album_id | INTEGER | NOT NULL FK → albums.id | |
| user_id | INTEGER | NOT NULL FK → users.id | Quem agiu |
| sticker_id | INTEGER | FK → stickers.id | Pode ser NULL |
| action | TEXT | NOT NULL | sticker_incremented, sticker_decremented, sticker_set_quantity, member_joined, member_removed, album_created, checklist_imported |
| quantity_before | INTEGER | | |
| quantity_after | INTEGER | | |
| metadata_json | TEXT | | JSON flexível |
| created_at | INTEGER (timestamp) | NOT NULL | |

**Índice:** `CREATE INDEX idx_album_events_album_created ON album_events(album_id, created_at DESC)`

### C9. import_runs
Registro de execuções do script de importação.

| Campo | Tipo SQLite | Constraints | Observação |
|-------|-------------|-------------|------------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | |
| source_url | TEXT | NOT NULL | |
| total_bruto | INTEGER | NOT NULL | Itens antes dos filtros |
| total_final | INTEGER | NOT NULL | Itens após filtros |
| status | TEXT | NOT NULL CHECK(status IN ('success','failure')) | |
| report_path | TEXT | | Caminho do relatório JSON |
| version | TEXT | | Versão do script |
| created_at | INTEGER (timestamp) | NOT NULL | |

### C10. import_audit_items
Itens individualmente auditados durante a importação.

| Campo | Tipo SQLite | Constraints | Observação |
|-------|-------------|-------------|------------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | |
| import_run_id | INTEGER | NOT NULL FK → import_runs.id | |
| code | TEXT | | Código da figurinha |
| title | TEXT | | Título |
| source_section | TEXT | | Seção original |
| decision | TEXT | NOT NULL CHECK(decision IN ('MAIN_ALBUM','OPTIONAL_EXTRA','EXCLUDED','NEEDS_MANUAL_REVIEW')) | |
| reason | TEXT | | Motivo da decisão |
| created_at | INTEGER (timestamp) | NOT NULL | |

### C11. invite_codes
Códigos de convite para entrada em álbuns. Pode ser mesclado em `albums` se simplificar.

| Campo | Tipo SQLite | Constraints | Observação |
|-------|-------------|-------------|------------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | |
| album_id | INTEGER | NOT NULL FK → albums.id ON DELETE CASCADE | |
| code | TEXT | NOT NULL UNIQUE | Código alfanumérico |
| created_by | INTEGER | NOT NULL FK → users.id | |
| expires_at | INTEGER (timestamp) | | NULL = nunca expira |
| max_uses | INTEGER | NOT NULL DEFAULT 1 | |
| used_count | INTEGER | NOT NULL DEFAULT 0 | |
| created_at | INTEGER (timestamp) | NOT NULL | |

**Nota de simplificação:** Se desejado, `invite_codes` pode ser eliminado e o campo `albums.invite_code` utilizado diretamente com `max_uses=1` e sem expiração no MVP.

---

## D. Regras de Negócio Consolidadas

### D1. Quantidade e Status
- `quantity` nunca pode ser menor que 0. Constraint no banco e validação no backend.
- Status é derivado exclusivamente de `quantity`:
  - `quantity = 0` → faltando
  - `quantity = 1` → obtida (colada), 0 repetidas
  - `quantity >= 2` → obtida (colada), `repetidas = quantity - 1`
- **Não existem** campos manuais `is_missing`, `is_owned`, `is_duplicate`.
- `duplicates = max(quantity - 1, 0)`

### D2. Telas Derivadas
- **Coladas:** figurinhas com `quantity >= 1`. Mostra o que já está no álbum. Destaca visualmente itens com repetidas.
- **Faltantes:** figurinhas com `quantity = 0`.
- **Repetidas:** figurinhas com `quantity >= 2`, exibindo `duplicates = quantity - 1`.
- Uma figurinha com `quantity = 3` aparece em **Coladas** e em **Repetidas**, mas nunca em **Faltantes**.

### D3. Permissões
- **admin:** cria álbum, gera convites, remove membros, altera quantidades, vê tudo.
- **editor:** altera quantidades, vê tudo. Não gerencia membros nem convites.
- Usuários só podem ver álbuns onde são membros (`album_members`).
- Todo endpoint que retorna dados de álbum deve verificar membership.

### D4. Histórico
- Toda alteração de `quantity` em `album_stickers` deve gerar um evento em `album_events` na mesma transação.
- Evento obrigatório: `action`, `album_id`, `user_id`, `sticker_id`, `quantity_before`, `quantity_after`.
- Eventos de membership (`member_joined`, `member_removed`) registram o usuário afetado em `metadata_json` se necessário.

### D5. Importação da Checklist
- O importador separa itens em dois escopos: `MAIN_ALBUM` e `OPTIONAL_EXTRA`.
- `MAIN_ALBUM` deve conter **exatamente 980** stickers (base 912 + foil 68).
- Se `MAIN_ALBUM !== 980`, o script falha com exit code != 0 e gera relatório JSON.
- **Base (`type = "-"`)** e **Foil (`type = "foil"`)** entram em `MAIN_ALBUM`.
- **Coca Cola / Latin America** é classificada como `OPTIONAL_EXTRA` (rastreável, mas fora do progresso principal).
- **Excluídas automaticamente (`EXCLUDED`):** Coca Cola / Serbia, Coca Cola / Spain, Coca Cola / USA Canada, e qualquer outra variação regional.
- Categoria **Extra / Base** não entra no automático:
  - Cada item classificado como `MAIN_ALBUM`, `OPTIONAL_EXTRA`, `EXCLUDED`, ou `NEEDS_MANUAL_REVIEW`.
  - Se houver qualquer `NEEDS_MANUAL_REVIEW`, o importador falha.
- Seed só é considerada válida se `MAIN_ALBUM === 980` e não houver itens pendentes de revisão.
- O app deve distinguir visualmente entre álbum principal (980) e extras opcionais.

---

## E. API Planejada

Todas as rotas abaixo são REST JSON. Prefixo base sugerido: `/api/v1`.

### Auth
- `POST /api/v1/auth/register` — cadastro (name, email, password)
- `POST /api/v1/auth/login` — login (email, password), retorna cookie de sessão
- `POST /api/v1/auth/logout` — invalida sessão
- `GET /api/v1/auth/me` — retorna usuário autenticado atual

### Álbuns
- `POST /api/v1/albums` — cria álbum (name, collection_id). Requer auth.
- `GET /api/v1/albums` — lista álbuns onde o usuário é membro.
- `GET /api/v1/albums/:id` — detalhes do álbum (inclui progresso resumido).
- `PATCH /api/v1/albums/:id` — renomear álbum. Apenas admin.
- `DELETE /api/v1/albums/:id` — deletar álbum. Apenas owner/admin.

### Membros e Convites
- `POST /api/v1/albums/:id/invite` — gera código de convite. Apenas admin.
- `POST /api/v1/albums/join` — entra no álbum via código de convite. Requer auth.
- `GET /api/v1/albums/:id/members` — lista membros. Requer ser membro.
- `DELETE /api/v1/albums/:id/members/:userId` — remove membro. Apenas admin.

### Stickers / Checklist
- `GET /api/v1/albums/:id/stickers` — lista todas as figurinhas do álbum com quantity atual. Requer ser membro.
  - Query params: `search` (código/nome), `section`, `team`, `type`, `status` (all/missing/owned/duplicate), `sort` (sort_order).
- `GET /api/v1/albums/:id/stickers/:stickerId` — detalhe de uma figurinha no álbum.

### Quantidades
- `POST /api/v1/albums/:id/stickers/:stickerId/increment` — +1 quantity. Requer editor/admin.
- `POST /api/v1/albums/:id/stickers/:stickerId/decrement` — -1 quantity, mínimo 0. Requer editor/admin.
- `POST /api/v1/albums/:id/stickers/batch` — adição rápida em lote (array de códigos). Requer editor/admin.

### Dashboard
- `GET /api/v1/albums/:id/dashboard` — resumo: obtidas, faltantes, repetidas, percentual, progresso por seção, últimas alterações. Requer ser membro.

### Coladas / Faltantes / Repetidas
- `GET /api/v1/albums/:id/stickers?status=owned` — coladas (quantity >= 1)
- `GET /api/v1/albums/:id/stickers?status=missing` — faltantes (quantity = 0)
- `GET /api/v1/albums/:id/stickers?status=duplicate` — repetidas (quantity >= 2)
- `POST /api/v1/albums/:id/export` — gera texto formatado para clipboard (faltantes ou repetidas). Body: `{ type: 'missing' | 'duplicate' }`.

### Histórico
- `GET /api/v1/albums/:id/events` — lista cronológica de eventos. Requer ser membro.
  - Query params: `limit`, `offset`.

### Import/Admin
- `POST /api/v1/admin/import` — endpoint opcional para aplicar seed validada (se não for via CLI direto). Apenas admin do sistema.
- `GET /api/v1/admin/import-status` — status da última importação.

### Backup
- `POST /api/v1/admin/backup` — dispara backup manual do SQLite. Apenas admin.
- `GET /api/v1/admin/backups` — lista arquivos de backup disponíveis. Apenas admin.

---

## F. Fluxos Principais

### F1. Cadastro e Login
1. Usuário acessa tela de cadastro no celular.
2. Preenche nome, email, senha.
3. Backend valida entrada, hashea senha com bcrypt, cria `users`.
4. Redireciona para login.
5. Login gera sessão em `sessions`, define cookie httpOnly.
6. Frontend redireciona para dashboard ou criação de álbum (se não houver álbum).

### F2. Criação do Primeiro Álbum
1. Usuário autenticado acessa "Criar Álbum".
2. Informa nome do álbum (ex: "Copa 2026").
3. Backend cria `albums` com `owner_user_id = user.id` e `collection_id` fixo (Copa 2026).
4. Backend cria `album_members` com `role = admin`.
5. Backend inicializa `album_stickers` com `quantity = 0` para todos os 980 stickers da coleção ativa (ou cria on-first-read).
6. Usuário é redirecionado para o dashboard do álbum.

### F3. Convite do Segundo Usuário
1. Admin acessa configurações do álbum.
2. Clica "Gerar Convite".
3. Backend cria `invite_codes` (ou atualiza `albums.invite_code`).
4. Admin copia código e envia via WhatsApp para o irmão.
5. Irmão acessa o app, faz login (ou cadastro se não tiver conta).
6. Irmão informa o código em "Entrar em Álbum".
7. Backend valida código, cria `album_members` com `role = editor`.
8. Backend registra evento `member_joined`.
9. Irmão vê o álbum no dashboard.

### F4. Importação da Checklist
1. Desenvolvedor baixa ou faz fetch do HTML do LastSticker.
2. Executa `npx tsx scripts/import-laststicker.ts --input panini2026.html`.
3. Script parseia HTML, extrai todos os itens.
4. Script classifica categorias:
   - Base (`type = "-"`) → `MAIN_ALBUM`
   - Foil (`type = "foil"`) → `MAIN_ALBUM`
   - Coca Cola / Latin America → `OPTIONAL_EXTRA`
   - Coca Cola / Serbia, Spain, USA Canada → `EXCLUDED`
   - Extra / Base → verificar mapa hardcoded de códigos aprovados (`MAIN_ALBUM`, `OPTIONAL_EXTRA`, ou `EXCLUDED`)
5. Script conta total de `MAIN_ALBUM`.
6. Se `MAIN_ALBUM !== 980`: falha, gera `import-report-*.json`, exit 1.
7. Se `MAIN_ALBUM === 980` e sem `NEEDS_MANUAL_REVIEW`: gera `seed.json` validado.
8. Desenvolvedor executa `npx tsx scripts/seed-db.ts` para inserir no SQLite.
9. Registra `import_runs` com status success.

### F5. Abrir Pacotinho (Adição Rápida)
1. Usuário toca em "Adicionar Rápido" no dashboard.
2. Digita ou cola códigos: `BRA18 MEX1 ARG7`.
3. Frontend normaliza (uppercase, trim, split por espaço/vírgula/quebra).
4. Envia `POST /api/v1/albums/:id/stickers/batch` com array de códigos.
5. Backend valida cada código contra `stickers.code`.
6. Para cada código válido: incrementa `album_stickers.quantity` em 1.
7. Para cada alteração: registra `album_events` (sticker_incremented).
8. Backend retorna resumo: `{ updated: [...], invalid: [...] }`.
9. Frontend exibe toast de sucesso e lista de inválidos (se houver).
10. Ao retornar para checklist/dashboard, dados são refetchados.

### F6. Ver Coladas
1. Usuário toca em "Coladas" no bottom nav ou dashboard.
2. Frontend chama `GET /api/v1/albums/:id/stickers?status=owned`.
3. Backend retorna stickers com `quantity >= 1`.
4. Frontend exibe lista com contador ("312 coladas") e percentual.
5. Itens com `quantity >= 2` exibem badge de repetidas.
6. Usuário pode filtrar por seção/time e buscar por código/nome.
7. Toggle opcional "mostrar faltantes nesta seção" adiciona itens com quantity=0 do mesmo grupo, visualmente diferenciados.

### F7. Ver Faltantes
1. Usuário toca em "Faltantes".
2. Frontend chama `GET /api/v1/albums/:id/stickers?status=missing`.
3. Backend retorna stickers com `quantity = 0`.
4. Frontend exibe lista com contador ("668 faltando").
5. Usuário pode copiar lista formatada para WhatsApp:
   ```
   Faltam no álbum Copa 2026:
   BRA4, BRA7, BRA18
   ARG2, ARG9
   ```
6. Cada item tem botão `[+]` para marcar como obtida rapidamente.

### F8. Ver Repetidas
1. Usuário toca em "Repetidas".
2. Frontend chama `GET /api/v1/albums/:id/stickers?status=duplicate`.
3. Backend retorna stickers com `quantity >= 2`.
4. Frontend calcula e exibe `duplicates = quantity - 1`.
5. Formato: `BRA18 x2 - Vinícius Jr.`
6. Botão para copiar lista formatada.

### F9. Exportar Lista para WhatsApp/Texto
1. Usuário está em Faltantes ou Repetidas.
2. Toque em "Copiar Lista".
3. Frontend monta texto formatado localmente (sem chamar API, ou chama `POST /export`).
4. Usa Clipboard API para copiar para área de transferência.
5. Exibe toast "Lista copiada!".

### F10. Backup e Restauração
1. Admin acessa tela de backup (ou executa script no servidor).
2. Script copia `data/album.sqlite` → `data/backups/album-YYYYMMDD-HHMMSS.sqlite`.
3. Lista de backups exibida com tamanho e data.
4. Para restaurar: para o app, substitui `album.sqlite` pelo backup desejado, reinicia o app.
5. Documentação clara de como restaurar manualmente.

---

## G. Critérios de Aceite Técnicos

### Auth
- [ ] Senha com mínimo 6 caracteres.
- [ ] Email deve ser único (constraint + validação).
- [ ] Senha armazenada como bcrypt hash, nunca plaintext.
- [ ] Cookie de sessão httpOnly, secure em produção, SameSite strict.
- [ ] Sessão expira após N dias de inatividade (ex: 30 dias).
- [ ] Logout invalida sessão no banco e limpa cookie.
- [ ] Rotas protegidas retornam 401 para usuários não autenticados.

### Álbuns e Membros
- [ ] Apenas usuários autenticados criam álbuns.
- [ ] Criador do álbum é automaticamente admin.
- [ ] Código de convite é único e case-insensitive.
- [ ] Membro só pode ver álbuns onde está em `album_members`.
- [ ] Editor recebe 403 ao tentar gerar convite ou remover membro.
- [ ] Remover membro não deleta histórico nem altera quantidades.

### Quantidades
- [ ] `quantity` nunca negativo (constraint SQLite + validação backend).
- [ ] Incremento é atômico: update quantity + insert event na mesma transação.
- [ ] Decremento de 0 permanece 0 (idempotente).
- [ ] Batch adição retorna claramente quais códigos foram atualizados e quais são inválidos.
- [ ] Códigos são case-insensitive no batch.

### Checklist e Busca
- [ ] Lista sempre ordenada por `sort_order` por padrão.
- [ ] Busca por código é exata (case-insensitive) ou prefixo.
- [ ] Busca por nome é substring case-insensitive.
- [ ] Filtros combináveis: status + seção + time + tipo.

### Coladas / Faltantes / Repetidas
- [ ] Tela Coladas: apenas `quantity >= 1`.
- [ ] Tela Faltantes: apenas `quantity = 0`.
- [ ] Tela Repetidas: apenas `quantity >= 2`, exibindo `quantity - 1`.
- [ ] Contadores exibidos no topo de cada tela.
- [ ] Exportação de texto funciona em mobile (Clipboard API com fallback).

### Histórico
- [ ] Todo increment/decrement gera evento com before/after.
- [ ] Eventos ordenados por `created_at DESC`.
- [ ] Eventos de membership registram o usuário afetado.
- [ ] Histórico é imutável (sem update/delete).

### Importação
- [ ] Script falha se `MAIN_ALBUM !== 980` (exit code != 0).
- [ ] Script falha se houver item com `NEEDS_MANUAL_REVIEW`.
- [ ] Relatório JSON gerado em toda falha.
- [ ] Seed JSON versionado e auditável antes de inserir no banco.
- [ ] Coca Cola / Latin America classificada como `OPTIONAL_EXTRA`, não `MAIN_ALBUM`.

### Backup
- [ ] Backup cria cópia física do arquivo SQLite.
- [ ] Backup não bloqueia leituras (WAL mode permite copy-on-read).
- [ ] Backups antigos podem ser deletados manualmente.
- [ ] Restauração documentada passo a passo.

### Deploy
- [ ] App escuta apenas em localhost (127.0.0.1), nunca em 0.0.0.0 se exposto via tunnel.
- [ ] Variáveis sensíveis em `.env` (SESSION_SECRET, etc).
- [ ] Caddy configuração mínima: reverse proxy para localhost:PORT.
- [ ] Cloudflare Tunnel configurado para o domínio próprio.
- [ ] Pasta `data/` fora do diretório versionado (gitignored).

---

## H. Ordem de Implementação Recomendada

Implementação incremental. Cada passo deve ser testável antes de prosseguir.

1. **Scaffolding**
   - Criar estrutura de pastas (apps/web, apps/server, scripts, data)
   - Inicializar package.json no root e nos apps
   - Configurar TypeScript, Vite no web, tsx no server
   - Configurar Tailwind no web
   - Criar `.env.example` e `.gitignore`

2. **Banco SQLite e Migrations**
   - Configurar Drizzle ORM + Drizzle Kit
   - Escrever schema das tabelas (users, sessions, albums, album_members, collections, stickers, album_stickers, album_events)
   - Executar primeira migration
   - Validar constraints (CHECK, UNIQUE, FK)

3. **Autenticação**
   - Endpoint register
   - Endpoint login com bcrypt e criação de sessão
   - Middleware de autenticação (verifica cookie, busca sessão no banco)
   - Endpoint logout
   - Endpoint me
   - Tela de login/cadastro no frontend

4. **Seed e Importador**
   - Inspeção manual inicial do HTML do LastSticker
   - Mapear seções e estrutura
   - Implementar parser base
   - Implementar filtros (Coca-Cola, Extra/Base)
   - Implementar validação do total 980
   - Implementar geração de relatório de auditoria
   - Gerar seed JSON validada
   - Script para aplicar seed no banco

5. **Álbum Compartilhado**
   - Criar álbum (POST /albums)
   - Listar álbuns do usuário
   - Gerar convite (POST /albums/:id/invite)
   - Entrar em álbum via convite (POST /albums/join)
   - Listar membros
   - Remover membro
   - Tela de criação/entrada no frontend

6. **Checklist Completa**
   - Endpoint listar stickers do álbum com quantity
   - Tela de lista mobile-first
   - Busca por código/nome
   - Filtros básicos (seção, time, tipo)
   - Ordenação por sort_order
   - Layout de cards com [-] [+]

7. **Quantidades e Regras de Negócio**
   - Endpoint increment
   - Endpoint decrement (com floor 0)
   - Endpoint batch (adição rápida)
   - Validação de código case-insensitive
   - Atualização otimista no frontend com refetch

8. **Tela de Coladas**
   - Filtro status=owned
   - Contador e percentual
   - Destaque visual para repetidas
   - Toggle "mostrar faltantes nesta seção"

9. **Tela de Faltantes**
   - Filtro status=missing
   - Contador
   - Botão de cópia para WhatsApp/texto
   - Ação rápida [+] para marcar como obtida

10. **Tela de Repetidas**
    - Filtro status=duplicate
    - Cálculo de duplicates
    - Botão de cópia formatada

11. **Dashboard**
    - Endpoint de resumo (dashboard)
    - Cards de progresso geral
    - Progresso por seção/grupo
    - Feed de últimas alterações
    - Bottom navigation com atalhos

12. **Histórico**
    - Registro automático em toda alteração de quantity
    - Endpoint listar eventos
    - Tela de histórico cronológico
    - Textos amigáveis por tipo de evento

13. **Exportação de Texto**
    - Formatação de faltantes (lista de códigos)
    - Formatação de repetidas (código xN - nome)
    - Integração com Clipboard API
    - Fallback para dispositivos sem suporte

14. **Backup**
    - Script de cópia do arquivo SQLite
    - Tela/admin para disparar backup manual
    - Listagem de backups existentes
    - Documentação de restauração

15. **Deploy com Caddy + Cloudflare Tunnel**
    - Configurar Caddyfile (reverse proxy para localhost:3000)
    - Configurar Cloudflare Tunnel (cloudflared)
    - Definir variáveis de ambiente no servidor
    - Testar acesso via domínio próprio
    - Verificar cookie secure/httpOnly em produção
    - Garantir pasta `data/` persistente

16. **Polish Mobile**
    - Ajustes de touch target (mínimo 44x44px)
    - Feedback visual (toasts)
    - Estados de loading e erro
    - Testes manuais em celular real

---

## Apêndice: Notas para Implementação

### Sobre a seed de 980
A seed JSON deve ser versionada no repositório (ex: `seeds/copa2026-v1.json`) após validação. Isso permite que novas instalações do app sejam inicializadas sem depender do LastSticker. O banco de produção nunca deve depender de scraping em runtime.

A seed contém tanto o `MAIN_ALBUM` (980 stickers) quanto os `OPTIONAL_EXTRA` (ex: 14 Coca-Cola LA). O aplicativo usa `collection_scope` para distinguir entre eles em runtime.

### Sobre a estratégia Extra/Base
Recomenda-se que, na primeira execução do importador, o desenvolvedor inspecione manualmente a lista de itens Extra/Base e construa um mapa hardcoded no script:
```typescript
const EXTRA_BASE_ALLOWLIST = new Set(['FWC999', 'BRA99', /* ... */]);
const EXTRA_BASE_OPTIONAL = new Set(['MC', 'MS', /* ... */]);
```
Itens Extra/Base cujo código esteja no `ALLOWLIST` → `MAIN_ALBUM`. Itens no `OPTIONAL` → `OPTIONAL_EXTRA`. Itens conhecidos como fora do álbum → `EXCLUDED`. Itens desconhecidos → `NEEDS_MANUAL_REVIEW` (falha).

### Sobre realtime
Não implementar WebSocket no MVP. O frontend deve usar polling leve (refetch ao focar a janela) ou simplesmente confiar no refresh manual do usuário. Para 2 usuários em uso casual, isso é aceitável e elimina complexidade de estado distribuído.

### Sobre imagens
Nenhuma imagem de figurinha deve ser baixada, armazenada ou referenciada. O app é 100% textual. Isso elimina questões de copyright e reduz drasticamente o tamanho do bundle e do banco.
