
# CopaTracker26

**A collaborative collection tracker built through AI-assisted software engineering and spec-driven development.**

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-396D32?style=flat-square&logo=nodedotjs&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-30363D?style=flat-square&logo=fastify&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?style=flat-square&logo=postgresql&logoColor=white)
![Drizzle](https://img.shields.io/badge/Drizzle_ORM-30363D?style=flat-square&logo=drizzle&logoColor=C5F74F)
![Docker](https://img.shields.io/badge/Docker-1675A5?style=flat-square&logo=docker&logoColor=white)

![AI-Assisted Engineering](https://img.shields.io/badge/AI--Assisted_Engineering-6D5BA3?style=flat-square)
![Agentic Development](https://img.shields.io/badge/Agentic_Development-475569?style=flat-square)
![Spec-Driven Development](https://img.shields.io/badge/Spec--Driven_Development-475569?style=flat-square)

## Overview

CopaTracker26 is a mobile-first, self-hosted application for collaboratively managing a 2026 World Cup sticker collection.

Users can create shared albums, track collection progress, manage missing and duplicate stickers, invite other collectors and maintain a history of inventory changes.

Beyond its product functionality, the project serves as a hands-on exploration of modern AI-assisted software engineering, using coding agents within a structured, specification-driven development workflow.

## AI-Assisted Engineering

The project was created to explore how AI coding agents can support software development beyond isolated code generation.

The development approach emphasizes explicit requirements, architectural context, incremental implementation and evidence-based validation.

```mermaid
flowchart TD
    A["Product Requirements"] --> B["Technical Specification"]
    B --> C["Context and Agent Instructions"]
    C --> D["AI-Assisted Implementation"]
    D --> E["Review and Validation"]
    E --> F{"Acceptance Criteria Met?"}
    F -->|No| D
    F -->|Yes| G["Update Implementation Status"]
    G --> H["Next Development Stage"]
```

### Development Practices

| Practice | Application |
| --- | --- |
| Spec-Driven Development | Define product requirements and technical specifications before implementation |
| Context Engineering | Provide persistent architectural, product and design context |
| Agentic Development | Use coding agents to assist with implementation and iteration |
| Task Decomposition | Organize development into sequential, manageable stages |
| Acceptance Criteria | Define explicit conditions for completing each stage |
| Human-in-the-Loop | Keep architectural direction and acceptance decisions under developer control |
| Context Continuity | Maintain implementation status and execution history across development sessions |

### Engineering Artifacts

The repository contains the documentation used to structure and guide the development process:

- [Product specification](docs/features.md) — functional requirements, business rules and data constraints.
- [Technical implementation plan](docs/technical-plan.md) — architecture, database modeling and implementation guidelines.
- [Implementation status](docs/implementation-status.md) — development stages, acceptance criteria and execution history.
- [Design context](.impeccable.md) — product identity, design principles and interface guidelines.

These artifacts provide persistent context for coding agents and help maintain consistency across development iterations.

The goal is not autonomous code generation without oversight, but a structured collaboration between engineering judgment and AI-assisted implementation.

## Product Features

- Collaborative albums with invitation codes.
- Shared sticker inventory and quantity management.
- Collection progress dashboards.
- Missing and duplicate sticker tracking.
- Search and filtering by sticker, section and national team.
- Member management and activity history.
- Text-based collection exports.
- Mobile-first responsive interface.
- Progressive Web App assets.

## System Architecture

```mermaid
flowchart TD
    A["React + TypeScript Client"] --> B["Fastify REST API"]
    B --> C["Authentication and Sessions"]
    B --> D["Albums and Inventory"]
    B --> E["Dashboard and Activity History"]
    C --> F["Drizzle ORM"]
    D --> F
    E --> F
    F --> G[("PostgreSQL")]
    H["External Collection Data"] --> I["Import and Validation Scripts"]
    I --> J["Versioned JSON Seed"]
    J --> K["Batch Database Loading"]
    K --> G
```

The application is organized as an npm workspaces monorepo, separating the frontend, backend, database schema, data processing scripts and deployment configuration.

## Data Engineering

A dedicated data ingestion workflow transforms an external sticker catalog into structured relational data.

```mermaid
flowchart LR
    A["Source HTML"] --> B["Parse"]
    B --> C["Normalize"]
    C --> D["Classify"]
    D --> E["Validate"]
    E --> F["JSON Seed"]
    F --> G[("PostgreSQL")]
```

### Ingestion and Data Quality

- HTML parsing using Cheerio.
- Normalization of sticker codes, sections and categories.
- Classification of main collection items and optional promotional extras.
- Validation against the expected 980 main-album stickers.
- Explicit failure on unexpected collection counts or unrecognized categories.
- Import audit report generation.
- Versioned JSON datasets.
- Batch loading into PostgreSQL.

The runtime application relies on the local database rather than requesting collection data from the external source on every user interaction.

### Database Engineering

The project also explores:

- Relational data modeling with Drizzle ORM.
- Foreign-key relationships and unique indexes.
- Database schema migrations.
- Migration from SQLite to PostgreSQL.
- Database backup tooling.
- Connection pooling and database query instrumentation.
- Request performance metrics.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Fastify, REST API |
| Database | PostgreSQL, legacy SQLite |
| Data access | Drizzle ORM, Drizzle Kit |
| Data processing | TypeScript, Cheerio, JSON |
| Authentication | Cookie-based sessions, bcrypt |
| Validation | Zod |
| Testing | Vitest |
| Infrastructure | Docker Compose, Caddy, Cloudflare Tunnel, systemd |

## Repository Structure

```text
CopaTracker26/
├── apps/
│   ├── web/                 # React frontend
│   └── server/              # Fastify backend
│       ├── src/
│       │   ├── db/          # Database schema and connection
│       │   ├── routes/      # REST API endpoints
│       │   ├── lib/         # Business logic and utilities
│       │   └── plugins/     # Application plugins
│       └── migrations/      # PostgreSQL migrations
├── concepts/                # Design concepts
├── docs/                    # Product and technical specifications
├── scripts/                 # Import, migration, seed and backup tools
├── seeds/                   # Collection datasets
├── shared/                  # Shared workspace structure
├── deploy/                  # Deployment configuration
└── docker-compose.yml
```

## Local Development

Prerequisites: Node.js 20+, npm and Docker with Compose.

```bash
git clone https://github.com/cristianstoe/CopaTracker26.git
cd CopaTracker26
npm ci
```

Use `.env.example` as the reference for local configuration.

Configure the database connection and session secret in local, untracked environment files. Ensure the server configuration matches the PostgreSQL service and the frontend proxy.

Start PostgreSQL:

```bash
npm run db:up
```

Apply database migrations:

```bash
npm run db:migrate -w apps/server
```

Populate a clean development database:

```bash
npx tsx scripts/seed-db.ts
```

Start the development servers in separate terminals:

```bash
npm run dev:server
```

```bash
npm run dev:web
```

The frontend uses Vite on port 5173. The current Vite proxy targets backend port 3030, so configure the backend `PORT` accordingly.

## Testing

The frontend includes unit tests for sticker inventory calculations and collection section statistics.

```bash
npm run test -w apps/web
```

Build both applications:

```bash
npm run build:all
```

## Deployment

The repository includes self-hosted deployment configuration and operational scripts for database migration, backups and application deployment.

See the [deployment guide](deploy/DEPLOY.md) for the original infrastructure documentation.

## Project Status

Personal engineering project developed in 2026.

CopaTracker26 is an exploration of full-stack development, relational data engineering and AI-assisted software delivery. It demonstrates how coding agents can be guided through explicit specifications, persistent context and incremental implementation stages.

The repository represents an experimental development project rather than a production-hardened commercial platform.

---

Developed by [Cristian Stoenica](https://github.com/cristianstoe).
