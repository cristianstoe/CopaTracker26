# 🏆 CopaTracker26

> **Álbum de Figurinhas da Copa Compartilhado**

Acompanhe suas figurinhas da Copa do Mundo 2026 (Panini) junto com amigos e família em tempo real. Crie álbuns compartilhados, marque suas figurinhas coladas, controle as faltantes e organize as repetidas para trocas.

---

## ✨ Funcionalidades

- **Álbuns Compartilhados** — Crie um álbum e convide pessoas via código de convite
- **Grid Completo do Álbum** — Visualize todas as 980+ figurinhas organizadas por seleção
- **Marcação Rápida** — Toque para adicionar, toque longo para detalhes, badge para remover
- **Filtros Inteligentes** — Todos, Coladas, Faltando, Repetidas, Seleções, Especiais, Coca-Cola
- **Lista de Faltantes** — Agrupadas por seleção, com bandeiras e código para cópia fácil
- **Lista de Repetidas** — Controle suas figurinhas repetidas para troca
- **Progresso em Tempo Real** — Porcentagem completa, destaques por seção
- **Atividade Recente** — Veja quem marcou o quê e quando
- **Busca Global** — Encontre figurinhas por código, país ou jogador
- **PWA** — Instale no celular e use offline (workbox)
- **Dark Mode Premium** — Interface "Mission Control" com design Stitch-inspired

---

## 🛠️ Stack Tecnológico

| Camada | Tecnologia |
|--------|-----------|
| **Frontend** | React 18 + TypeScript + Vite + Tailwind CSS |
| **Animações** | Framer Motion |
| **Ícones** | SVG inline + Phosphor Icons |
| **Backend** | Node.js + Fastify |
| **ORM** | Drizzle ORM |
| **Banco** | PostgreSQL (produção) / SQLite (dev) |
| **Auth** | Sessions HTTP-only + bcrypt |
| **Deploy** | Docker + Docker Compose + systemd |

---

## 🚀 Como Rodar Localmente

### Pré-requisitos
- Node.js 20+
- Docker + Docker Compose (para PostgreSQL)
- npm

### 1. Clone o repositório

```bash
git clone https://github.com/cristianstoe/CopaTracker26.git
cd CopaTracker26
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure o ambiente

```bash
cp apps/server/.env.example apps/server/.env
# Edite apps/server/.env com suas configurações
```

### 4. Suba o banco de dados

```bash
npm run db:up
```

### 5. Rode as migrações

```bash
npm run migrate -w apps/server
```

### 6. Popule o banco (opcional)

```bash
npx tsx scripts/seed-db.ts
```

### 7. Inicie os servidores

```bash
# Terminal 1 — Backend
npm run dev:server

# Terminal 2 — Frontend
npm run dev:web
```

O app estará disponível em `http://localhost:5173` (web) e `http://localhost:3000/api/v1` (API).

---

## 📁 Estrutura do Projeto

```
CopaTracker26/
├── apps/
│   ├── web/           # Frontend React + Vite
│   │   ├── src/
│   │   │   ├── components/ui/   # Componentes reutilizáveis
│   │   │   ├── routes/          # Páginas (Dashboard, Álbum, Faltantes, etc.)
│   │   │   ├── lib/             # API client, flags, helpers
│   │   │   ├── contexts/        # AuthContext
│   │   │   └── styles/          # Design system CSS
│   │   └── public/              # Assets estáticos (flags, ícones)
│   └── server/        # Backend Fastify
│       ├── src/
│       │   ├── routes/          # API endpoints
│       │   ├── db/              # Schema e conexão Drizzle
│       │   ├── lib/             # Utilitários
│       │   └── plugins/         # Auth, sessão
│       └── migrations/          # Migrações Drizzle
├── scripts/           # Scripts de deploy, backup, seed
├── deploy/            # Documentação e configs de deploy
└── docs/              # Documentação adicional
```

---

## 🎨 Design System

O projeto segue um design system **"Pitch Black Mission Control"** inspirado no Google Stitch:

- **Background**: `#050505` (quase preto)
- **Surface**: `rgba(16, 16, 16, 0.7)` + `backdrop-filter: blur(12px)`
- **Borders**: `#252525` (sutil)
- **Primary (Emerald)**: `#4edea3` — figurinhas coladas, progresso
- **Secondary (Amber)**: `#ffb95f` — repetidas, badges
- **Info (Blue)**: `#3b82f6` — extras Coca-Cola
- **Fontes**: Space Grotesk (display/números) + Be Vietnam Pro (body)
- **Cards**: Glass morphism com blur e bordas finas
- **Border-radius**: `8px` para cards principais, `4px` para chips

---

## 🔌 API Endpoints Principais

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/v1/auth/register` | Criar conta |
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/auth/logout` | Logout |
| GET | `/api/v1/auth/me` | Usuário atual |
| GET | `/api/v1/albums` | Listar álbuns do usuário |
| POST | `/api/v1/albums` | Criar álbum |
| GET | `/api/v1/albums/:id/dashboard` | Stats do álbum |
| GET | `/api/v1/albums/:id/stickers` | Listar figurinhas |
| POST | `/api/v1/albums/:id/stickers/:id/increment` | +1 figurinha |
| POST | `/api/v1/albums/:id/stickers/:id/decrement` | −1 figurinha |
| GET | `/api/v1/albums/:id/sections` | Stats por seção |
| GET | `/api/v1/albums/:id/events` | Eventos recentes |

---

## 🧪 Testes

```bash
# Unit tests
npm run test -w apps/web

# Com UI
npm run test -- --ui
```

---

## 📦 Deploy

Veja [deploy/DEPLOY.md](deploy/DEPLOY.md) para instruções completas de deploy em produção com Docker + systemd.

Resumo rápido:
```bash
npm run deploy
```

---

## 📝 Licença

MIT © 2026 CopaTracker26

---

## 👥 Para Desenvolvedores

### Convenções de Código
- **TypeScript** everywhere — sem `any`
- **Tailwind CSS** para estilos — sem CSS modules
- **Design tokens** via CSS custom properties em `apps/web/src/styles/design-system.css`
- **Glass cards** — use `glass-card` utility class para consistência
- **Fontes**: Space Grotesk para headlines/números, Be Vietnam Pro para body

### Adicionando uma nova tela
1. Crie o componente em `apps/web/src/routes/`
2. Adicione a rota em `apps/web/src/App.tsx`
3. Siga o padrão de design da Home (glass cards, tokens Stitch, animações spring)
4. Não invente funcionalidades — use apenas o que existe na API

### Adicionando um endpoint
1. Crie a rota em `apps/server/src/routes/`
2. Registre em `apps/server/src/app.ts`
3. Use Drizzle ORM para queries
4. Valide inputs com Zod (se aplicável)

### Backup do banco
```bash
npm run backup
```

---

<p align="center">
  <strong>CopaTracker26</strong> — Colecione juntos. 🏆
</p>
