# CopaTracker26 — Plano Técnico de Pagamentos e Premium

> Documento de especificação completo para integração de pagamentos via Mercado Pago Checkout Bricks, sistema de planos (Free / Mensal / Lifetime) e paywalls no CopaTracker26.

---

## 0. Estado Atual Real — 2026-05-01

Esta seção é a fonte mais atual do contexto. As seções antigas continuam úteis como histórico e especificação, mas algumas decisões mudaram durante o teste real em produção com credenciais sandbox do Mercado Pago.

### 0.1 Resumo executivo

- O app está em produção em `https://copatracker.app`, com backend systemd `copatracker26-server.service` rodando em `127.0.0.1:3030`.
- Login, sessão, banco de produção, tabela de planos, tabela de assinaturas, tabela de pagamentos e tela `/premium` estão funcionando.
- O Lifetime via Order API foi validado em produção com cartão real: Mercado Pago aprovou/cobrou, `payments` foi atualizado, `subscriptions` recebeu assinatura ativa e `user.plan_status` virou `premium`.
- O fluxo mensal direto com Card Payment Brick + `/preapproval` em produção falhou com `400 "Card token was generated without cvv validation"`. Isso indica que o token gerado pelo Brick é aceito para pagamento único, mas não satisfaz a exigência do endpoint de Assinaturas para recorrência.
- Decisão atual: mensal deve usar o fluxo oficial de assinatura `pending` com checkout hospedado do Mercado Pago. O app cria `/preapproval` sem `card_token_id`, recebe `init_point` e redireciona o usuário para o Mercado Pago coletar/validar cartão e CVV.
- O fallback sandbox de 503 foi **removido** em 2026-05-01. O backend agora retorna erro `502` para o frontend quando o Mercado Pago sandbox falha, sem ativar Premium.
- O erro `503` no `/preapproval` com `card_token_id` foi confirmado como **limitação conhecida do sandbox de Assinaturas do Mercado Pago Brasil**: o endpoint não aceita cartões de teste. Isso foi documentado na [Discussion #346 do sdk-nodejs](https://github.com/mercadopago/sdk-nodejs/discussions/346).
- Não adianta continuar tentando assinatura mensal direta no sandbox. A validação real do mensal agora deve ser feita em produção com o checkout hospedado de Assinaturas e valor baixo.
- Paywalls backend foram implementados para álbum, membros e limite de figurinhas; ainda precisam de validação manual completa.

### 0.2 O que está implementado e validado

**Infra e deploy**

- `scripts/deploy.sh` instala dependências, faz typecheck server, builda frontend, reinicia `copatracker26-server` e checa `/api/v1/health`.
- `COPA_SKIP_MIGRATIONS=1 npm run deploy` funciona para deploy quando o schema já foi reparado e o Drizzle está travando por histórico de migrations.
- O health check pode falhar nos primeiros segundos depois do restart, mas o deploy atual tenta novamente e conclui com `{"status":"ok"}`.

**Autenticação e banco**

- Produção já teve erro `column "plan_status" does not exist`; isso foi corrigido com repair/migration.
- `user.plan_status`, `user.plan_expires_at` e `user.subscription_id` existem.
- Tabelas `plans`, `subscriptions` e `payments` existem.
- Seeds esperados:
  - `free`
  - `premium_monthly` por R$ 4,90
  - `premium_lifetime` por R$ 30,00

**Frontend**

- `/premium` existe e usa `@mercadopago/sdk-react`.
- Mensal não usa mais Card Payment Brick por padrão. A tela chama `POST /api/v1/payments/subscription/create` sem `cardToken`, recebe `checkoutUrl` e redireciona para o checkout hospedado do Mercado Pago.
- Lifetime usa Card Payment Brick e chama `POST /api/v1/payments/process`.
- O problema de tela preta foi causado por Service Worker/cache antigo tentando carregar chunks que já não existiam, por exemplo `assets/list-t03EkvvE.js` retornando 404. O app agora remove service workers e caches `copatracker-*` no boot.

**Mensal direto com Card Payment Brick**

- `POST /api/v1/payments/subscription/intent` retorna `200`.
- Card Payment Brick gera `cardToken`, mas `/preapproval` em produção retornou `400 "Card token was generated without cvv validation"`.
- O mesmo cartão real funcionou no Lifetime, então o problema não é o cartão nem credenciais. É a diferença de requisito entre Order API e PreApproval API.
- O código ainda mantém suporte explícito a `flow: "direct_authorized"` para investigação futura, mas a UI padrão do mensal usa `flow: "hosted_redirect"`.

**Mensal com checkout hospedado**

- `POST /api/v1/payments/subscription/create` com `flow: "hosted_redirect"` cria `/preapproval` com `status: "pending"` e sem `card_token_id`.
- O backend persiste `subscriptions.status = "pending"` e `payments.status = "pending"`.
- A resposta inclui `checkoutUrl` (`init_point`) para redirecionar o usuário ao Mercado Pago.
- Ao voltar para `/premium`, `GET /payments/status` tenta sincronizar a assinatura pendente consultando `GET /preapproval/{id}`; webhooks também atualizam pelo `mp_preapproval_id`.
- Quando Mercado Pago retornar assinatura `authorized`/`active`, o app marca `subscriptions.status = "active"`, aprova o pagamento local e atualiza `user.plan_status = "premium"`.

### 0.3 O que está implementado mas ainda não está validado de ponta a ponta

- Lifetime com Order API em sandbox: o endpoint e a UI existem, mas ainda precisa validar pagamento aprovado/rejeitado no navegador e conferir `payments`, `subscriptions` e `user.plan_status`.
- Webhooks reais do Mercado Pago: rota existe, valida assinatura quando `MP_WEBHOOK_SECRET` está configurado e consulta a API antes de alterar estado, mas ainda falta teste real vindo do painel/MP.
- O envio de `notification_url` nas chamadas de criação ainda precisa ser revisado. A documentação Mercado Pago Brasil de Webhooks indica que, para Assinaturas, a configuração via "Suas integrações" pode não cobrir o produto e pode ser necessário configurar notificações durante a criação do pagamento/assinatura.
- Cancelamento mensal: endpoint existe, mas ainda não foi validado com uma assinatura real do Mercado Pago.
- Produção real do Mercado Pago: ainda não foi validada com credenciais `APP_USR-*`.

### 0.4 Paywalls reais

Paywalls backend implementados:

- `POST /albums`: Free só cria 1 álbum. Bloqueia 2º com `403 { error: "premium_required", limit: "max_albums", upgradeUrl: "/premium" }`.
- Álbuns criados por usuário Free recebem limitação para uso acima do plano.
- `POST /albums/:id/stickers/:stickerId/increment`: álbum limitado só permite 325 figurinhas ativas.
- `POST /albums/:id/invite` e `POST /albums/join`: álbum limitado só aceita 2 membros.
- Usuário Premium mensal/lifetime passa pelos gates.

Ainda precisa validar manualmente:

- Criar 2º álbum como Free.
- Marcar a figurinha 326 em álbum Free.
- Convidar/entrar como 3º membro em álbum Free.
- Confirmar que Lifetime ativo remove os limites.
- Ajustar mensagens de UI onde o backend já retorna `premium_required`.

### 0.5 Estado real do bug Mercado Pago

Tentativas e erros observados:

- Sem `X-scope: stage`, o Mercado Pago retornou `404` com `message: "Card token service not found"`.
- Com `X-scope: stage`, passou a retornar `503` sem corpo (`details: null`) no `/preapproval`.
- O e-mail inicial do comprador teste estava inválido/sem domínio; o log mostrou `payerEmailDomain: "unknown"`.
- Depois foi configurado `MP_TEST_PAYER_EMAIL` no formato `test_user+3371119014@testuser.com`; o log passou para `payerEmailDomain: "testuser.com"`.
- Mesmo assim, o sandbox continuou retornando `503`.
- O checkout hospedado/redirecionado do Mercado Pago foi testado como alternativa, mas o usuario não conseguiu finalizar porque a tela exigia cartão salvo/adicionar cartão e não permitia concluir com cartão de teste.

**Descoberta em 2026-05-01:**

- A [Discussion #346 do sdk-nodejs](https://github.com/mercadopago/sdk-nodejs/discussions/346) confirma que o erro `404 "Card token service not found"` ocorre **porque o sandbox de Assinaturas não aceita cartões de teste**.
- O `X-scope: stage` apenas mudou o erro de `404` para `503`, mas não resolveu a limitação fundamental.
- **Isso é uma limitação conhecida do Mercado Pago Brasil, não um bug no nosso código.**

Conclusão prática:

- ~~Para desenvolvimento, manter o fluxo atual com Card Payment Brick e fallback sandbox.~~ ❌ Fallback removido em 2026-05-01.
- O teste real com Card Payment Brick + `/preapproval` avançou além do sandbox, mas falhou por CVV: `Card token was generated without cvv validation`.
- Para **produção real mensal**, testar o novo fluxo hospedado: criar assinatura `pending`, redirecionar para `init_point`, concluir no Mercado Pago e voltar para `/premium`.
- Se o checkout hospedado não concluir/ativar, as alternativas são abrir chamado no Mercado Pago, trocar o mensal para CardForm/Secure Fields com token CVV-validado, ou vender **passe mensal não recorrente via Order API**.

### 0.6 Variáveis de ambiente relevantes

Não documentar nem commitar valores reais de segredo. Em produção, os nomes esperados são:

```bash
MP_PUBLIC_KEY=...
MP_ACCESS_TOKEN=...
MP_WEBHOOK_SECRET=...
MP_PLAN_MONTHLY_ID=...
MP_BACK_URL=https://copatracker.app
MP_TEST_PAYER_EMAIL=...
```

Regras:

- Sandbox usa credenciais `TEST-*`.
- Produção usa credenciais `APP_USR-*`.
- `MP_TEST_PAYER_EMAIL` deve existir apenas para sandbox/teste; remover ou deixar vazio em produção real.
- `MP_BACK_URL` precisa ser HTTPS público.
- Depois que pagamentos estabilizarem, rotacionar segredos expostos durante debug: banco Neon, Google OAuth secret, Mercado Pago token/secret, `SESSION_SECRET` e `BETTER_AUTH_SECRET`.

### 0.7 Próximos passos concretos

1. ~~Confirmar no banco que a ativação Premium por fallback criou `subscriptions`, `payments` e atualizou `user.plan_status`.~~ ✅ Feito — fallback removido, usuário resetado para Free.
2. **Validar Lifetime sandbox** via Card Payment Brick com pagamento aprovado e rejeitado.
3. **Implementar paywalls backend**: album count, limite 325 figurinhas, limite 2 membros e gates de features Premium.
4. Adicionar testes ou pelo menos scripts manuais para Free bloqueado e Premium liberado.
5. Configurar webhook/notificações do Mercado Pago.
6. **Trocar para credenciais de produção `APP_USR-*` somente depois dos paywalls estarem fechados.**
7. Criar/confirmar plano mensal de produção no Mercado Pago, preencher `MP_PLAN_MONTHLY_ID` se o fluxo com plano for usado.
8. **Fazer teste real em produção com valor baixo/cartão real.** A assinatura mensal só pode ser validada com produção real; o sandbox de `/preapproval` não aceita cartões de teste no Brasil.
9. Conferir no banco e no painel Mercado Pago se o pagamento/assinatura real ficou consistente.
10. Rotacionar todos os segredos expostos durante a sessão.

### 0.8 Caminho para Mercado Pago produção

Checklist operacional para produção real:

1. No painel Mercado Pago, manter a aplicação `CopaTracker` com produto de pagamentos online e assinaturas/Checkout Bricks habilitados conforme disponível na conta.
2. Configurar URL do site em produção como `https://copatracker.app/`.
3. OAuth redirect URL não é necessária para Checkout Bricks/assinaturas diretas, a menos que o app vire plataforma/OAuth. Não usar `https://www.mercadopago.com` como redirect definitivo se OAuth não for usado.
4. Copiar credenciais de produção:
   - Public Key de produção para `MP_PUBLIC_KEY`
   - Access Token de produção para `MP_ACCESS_TOKEN`
5. Garantir que `MP_ACCESS_TOKEN` começa com `APP_USR-`; isso desativa o fallback sandbox.
6. Remover `MP_TEST_PAYER_EMAIL`.
7. Configurar `MP_BACK_URL=https://copatracker.app`.
8. Configurar webhook para `https://copatracker.app/api/v1/payments/webhook`.
9. Habilitar tópicos disponíveis de pagamento e assinatura, no mínimo `payment` e os tópicos de `preapproval`/assinatura que aparecerem no painel.
10. Validar na documentação/painel da conta se Assinaturas no Brasil exige `notification_url` durante a criação. Se exigir, adicionar essa URL no payload de `/preapproval` e no fluxo Lifetime/Order quando aplicável.
11. Rodar deploy.
12. Fazer compra Lifetime real de baixo valor se o preço for ajustado para teste, ou compra real normal se for aceitável.
13. Fazer assinatura mensal real.
14. Verificar logs, banco, `/api/v1/payments/status`, painel Mercado Pago e comportamento da UI.

Se a assinatura real falhar em produção:

- Coletar logs com `source:"payments"` e `Mercado Pago subscription create failed`.
- Confirmar `credentialMode:"production"`.
- Confirmar se está usando `authorized_with_plan` ou `authorized_without_plan`.
- Confirmar configuração do produto Assinaturas no painel.
- Se a conta/produto não aceitar assinatura autorizada com token de cartão, decidir entre abrir chamado/configuração no Mercado Pago ou mudar mensal para pagamento mensal manual via Order API.

### 0.9 Comandos uteis durante debug

```bash
cd /home/cristianstoe/projects/CopaTracker26
sudo COPA_SKIP_MIGRATIONS=1 npm run deploy

sudo journalctl -u copatracker26-server --since "3 minutes ago" --no-pager -l | grep -A20 -B8 'Mercado Pago subscription create'

sudo journalctl -u copatracker26-server --since "10 minutes ago" --no-pager -l | grep -Ei 'mercado|payment|subscription|preapproval|error'

curl -i http://127.0.0.1:3030/api/v1/health
```

---

## 1. Visão Geral do Modelo de Monetização

### 1.1 Planos

| Plano | Preço | Tipo | O que inclui |
|-------|-------|------|--------------|
| **Free** | R$ 0,00 | Gratuito | 1 álbum compartilhado. Limite de **325 figurinhas** no álbum. Acesso básico ao checklist. |
| **Premium Mensal** | **R$ 4,90/mês** | Assinatura recorrente | Álbuns ilimitados. Todas as 980+ figurinhas. Todas as features. |
| **Premium Lifetime** | **R$ 30,00** | Pagamento único | Álbuns ilimitados. Todas as 980+ figurinhas. Todas as features. **Para sempre.** |

### 1.2 Features Premium vs Free

| Feature | Free | Premium |
|---------|------|---------|
| Quantidade de álbuns | 1 | Ilimitado |
| Limite de figurinhas por álbum | 325 | 980 (completo) |
| Checklist completo (980 stickers) | ❌ (325 apenas) | ✅ |
| Faltantes / Repetidas / Coladas | ✅ | ✅ |
| Dashboard com progresso | ✅ (limitado) | ✅ (completo) |
| Histórico de alterações | ✅ | ✅ |
| Exportar listas (WhatsApp) | ✅ | ✅ |
| Dark Mode / Mission Control | ❌ | ✅ |
| Estatísticas avançadas | ❌ | ✅ |
| Membros por álbum | até 2 | Ilimitado |

### 1.3 Paywall — Quando o usuário bate no limite

- **Ao criar o 2º álbum:** mostra modal "Você atingiu o limite de 1 álbum grátis. Assine Premium para criar álbuns ilimitados."
- **Ao tentar marcar a figurinha #326:** mostra toast/banner "O álbum gratuito tem limite de 325 figurinhas. Libere o álbum completo com Premium."
- **Ao tentar ativar Dark Mode:** botão desabilitado com tooltip "Disponível apenas no Premium."
- **Ao gerar convite com >2 membros:** bloqueia com "Álbuns gratuitos suportam até 2 membros."

---

## 2. Stack Técnica de Pagamentos

| Camada | Tecnologia | Observação |
|--------|-----------|------------|
| **Gateway** | Mercado Pago | Conta de vendedor já criada. Aplicativo configurado com Bricks. |
| **Frontend — Brick** | Payment Brick (JS SDK) | UI segura/tokenização. O Brick não cobra sozinho; ele coleta dados e chama `onSubmit`. |
| **Backend — Lifetime** | Checkout API Orders (`/v1/orders`) | Backend cria/processa a order online. Toda chamada de criação/processamento usa `X-Idempotency-Key`. |
| **Backend — Subscriptions** | PreApprovalPlan + PreApproval | API de assinaturas do MP para recorrência mensal. Criação usa `card_token_id` e status MP `authorized`. |
| **Notificações** | Webhooks v2 | Endpoint `/api/v1/payments/webhook` recebe eventos do MP. |
| **Persistência** | PostgreSQL (produção) | Tabelas `plans`, `subscriptions`, `payments`. |

### 2.1 Papel de cada peça

- **Payment Brick:** renderiza o checkout no frontend, valida campos e gera os dados/token no callback `onSubmit`. Ele não confirma pagamento e não deve conter `MP_ACCESS_TOKEN`.
- **Backend CopaTracker26:** recebe o payload do Brick, valida usuário/plano/valor no banco, gera chave de idempotência e chama a API privada do Mercado Pago.
- **Order API:** é a fonte do pagamento único Lifetime. O app deve persistir `mp_order_id`, tentar extrair `mp_payment_id` quando disponível e mapear status reais da order para status internos.
- **PreApproval API:** é a fonte da assinatura mensal. O app deve persistir `mp_preapproval_id`, `mp_plan_id` e acompanhar renovações/cancelamentos por webhook e consulta à API.
- **Webhook:** é confirmação assíncrona. Ele nunca deve ser a única fonte de verdade; sempre confirmar o recurso no Mercado Pago antes de liberar ou remover Premium.

### 2.2 Decisões de meios de pagamento

- **Lifetime:** usar Payment Brick + Order API para pagamentos únicos.
- **Mensal:** aceitar somente cartão de crédito via PreApproval. Não oferecer Pix, boleto, débito, wallet, Apple Pay ou Google Pay para assinatura mensal enquanto a API de assinaturas não suportar esse fluxo de forma explícita.
- **Wallet/Conta Mercado Pago no Lifetime:** fica fora da primeira implementação. No Payment Brick, métodos `mercadoPago`/wallet exigem `preferenceId`; como o Lifetime usa Order API diretamente, não habilitar `wallet_purchase` até existir fluxo separado com Preference.
- **Apple Pay/Google Pay:** não tratar como garantido no MVP. Só habilitar depois de validar suporte real no Brick, domínio/carteira e retorno de payload em dispositivo real.

---

## 3. Arquitetura de Dados — Schema do Banco

### 3.1 Tabela `plans`

Define os planos disponíveis no sistema. Populada via seed.

```sql
CREATE TABLE plans (
  id          SERIAL PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,     -- 'free', 'premium_monthly', 'premium_lifetime'
  name        TEXT NOT NULL,             -- 'Gratuito', 'Premium Mensal', 'Premium Lifetime'
  price_cents INTEGER,                   -- NULL para free. 490 = R$4,90. 3000 = R$30,00.
  interval    TEXT NOT NULL,             -- 'one_time', 'month', 'year'
  description TEXT,                      -- 'Álbuns ilimitados, 980 figurinhas, dark mode...'
  features    JSONB,                     -- { maxAlbums: -1, maxStickers: 980, darkMode: true, ... }
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
```

**Seed inicial:**

| id | slug | name | price_cents | interval | features |
|----|------|------|-------------|----------|----------|
| 1 | `free` | Gratuito | NULL | `one_time` | `{"maxAlbums":1,"maxStickers":325,"darkMode":false}` |
| 2 | `premium_monthly` | Premium Mensal | 490 | `month` | `{"maxAlbums":-1,"maxStickers":980,"darkMode":true}` |
| 3 | `premium_lifetime` | Premium Lifetime | 3000 | `one_time` | `{"maxAlbums":-1,"maxStickers":980,"darkMode":true}` |

> `-1` = ilimitado

### 3.2 Tabela `subscriptions`

Rastreia o status de assinatura de cada usuário.

```sql
CREATE TABLE subscriptions (
  id                   SERIAL PRIMARY KEY,
  user_id              TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id              INTEGER NOT NULL REFERENCES plans(id),
  
  -- Dados do Mercado Pago
  mp_preapproval_id    TEXT,             -- ID da assinatura no MP (só para mensal)
  mp_plan_id           TEXT,             -- ID do plano no MP (só para mensal)
  
  status               TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','active','cancelled','past_due','expired')),
  
  -- Período (mais relevante para mensal)
  current_period_start TIMESTAMPTZ,
  current_period_end   TIMESTAMPTZ,
  
  -- Para lifetime: paid_at registra quando pagou
  paid_at              TIMESTAMPTZ,
  
  -- Cancelamento
  cancelled_at         TIMESTAMPTZ,
  cancel_reason        TEXT,
  
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  updated_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX subscriptions_user_id_idx ON subscriptions(user_id);
CREATE INDEX subscriptions_status_idx ON subscriptions(status);
CREATE UNIQUE INDEX subscriptions_active_user_idx 
  ON subscriptions(user_id) WHERE status = 'active';
```

### 3.3 Tabela `payments`

Registro imutável de todos os pagamentos (tanto lifetime quanto mensal).

```sql
CREATE TABLE payments (
  id                    SERIAL PRIMARY KEY,
  user_id               TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subscription_id       INTEGER REFERENCES subscriptions(id),
  plan_id               INTEGER NOT NULL REFERENCES plans(id),
  
  -- Dados do Mercado Pago
  mp_payment_id         TEXT,
  mp_order_id           TEXT,
  mp_preapproval_id     TEXT,
  mp_external_reference TEXT NOT NULL,   -- formato: "ct26_user_{userId}_{planSlug}_{timestamp}"
  idempotency_key       TEXT NOT NULL UNIQUE,
  
  -- Valor
  amount_cents          INTEGER NOT NULL,
  currency              TEXT NOT NULL DEFAULT 'BRL',
  
  -- Status
  status                TEXT NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending','approved','rejected','refunded','cancelled')),
  
  -- Metadados
  payment_method        TEXT,            -- 'credit_card','pix','debit_card','apple_pay','google_pay','wallet'
  payment_method_id     TEXT,            -- 'visa', 'master', 'pix', etc.
  installments          INTEGER DEFAULT 1,
  raw_mp_response       JSONB,
  processed_at          TIMESTAMPTZ,
  
  -- Timestamps
  paid_at               TIMESTAMPTZ,
  refunded_at           TIMESTAMPTZ,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX payments_user_id_idx ON payments(user_id);
CREATE INDEX payments_mp_payment_id_idx ON payments(mp_payment_id);
CREATE INDEX payments_mp_order_id_idx ON payments(mp_order_id);
CREATE INDEX payments_mp_preapproval_id_idx ON payments(mp_preapproval_id);
CREATE INDEX payments_external_ref_idx ON payments(mp_external_reference);
```

**Regras da tabela `payments`:**

- `idempotency_key` deve ser gerado no backend e reutilizado em retries da mesma tentativa de pagamento.
- `raw_mp_response` guarda o retorno relevante do Mercado Pago para auditoria/debug, sem salvar dados sensíveis de cartão.
- O app nunca deve confiar no valor enviado pelo frontend. `amount_cents`, `plan_id` e `external_reference` vêm sempre do banco/backend.

### 3.4 Alteração na tabela `users`

```sql
ALTER TABLE users ADD COLUMN plan_status TEXT NOT NULL DEFAULT 'free'
  CHECK (plan_status IN ('free','premium'));

ALTER TABLE users ADD COLUMN plan_expires_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN subscription_id INTEGER REFERENCES subscriptions(id);
```

> `plan_status` é um campo **denormalizado** para queries rápidas. A fonte da verdade é a tabela `subscriptions`. O webhook do MP atualiza ambos.

### 3.5 Alteração na tabela `albums`

```sql
ALTER TABLE albums ADD COLUMN is_limited BOOLEAN NOT NULL DEFAULT false;
```

> Álbuns criados no plano Free terão `is_limited = true` e só podem ter até 325 figurinhas ativas.

---

## 4. Fluxos de Pagamento

### 4.1 Fluxo — Premium Lifetime (Pagamento Único)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 1. Usuário clica "Assinar Premium" → escolhe "Lifetime - R$30,00"           │
├─────────────────────────────────────────────────────────────────────────────┤
│ 2. Frontend chama POST /api/v1/payments/intent                              │
│    Body: { planSlug: 'premium_lifetime' }                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│ 3. Backend:                                                                 │
│    a. Busca plano na tabela plans (preço: 3000 cents)                       │
│    b. Cria registro em payments com status='pending'                        │
│    c. Gera external_reference: "ct26_user_abc123_lifetime_1714501200000"    │
│    d. Gera idempotency_key UUID v4 para esta tentativa                      │
│    e. Retorna ao frontend: { paymentId, amount: 30.00, publicKey }          │
├─────────────────────────────────────────────────────────────────────────────┤
│ 4. Frontend renderiza Payment Brick com:                                    │
│    - amount: 30.00                                                          │
│    - sem preferenceId                                                       │
│    - paymentMethods: cartão, débito, Pix e boleto conforme suporte do Brick │
│    - wallet/Conta MP desabilitado nesta fase                                │
│    - theme: 'dark', customVariables.baseColor: '#4edea3'                    │
├─────────────────────────────────────────────────────────────────────────────┤
│ 5. Usuário preenche dados / escolhe método suportado pelo Brick             │
├─────────────────────────────────────────────────────────────────────────────┤
│ 6. Brick chama onSubmit(paymentData) → frontend POST /api/v1/payments/process│
│    Body: { paymentId, ...formDataDoBrick }                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│ 7. Backend:                                                                 │
│    a. Recupera registro payments pelo paymentId                             │
│    b. Valida usuário dono, plano, valor, status pending e método permitido  │
│    c. Chama Order API do MP com Authorization e X-Idempotency-Key:          │
│       POST /v1/orders {                                                     │
│         type: 'online',                                                     │
│         processing_mode: 'automatic',                                       │
│         external_reference: 'ct26_user_abc123_lifetime_1714501200000',      │
│         payer: { email: user.email },                                       │
│         transactions: {                                                     │
│           payments: [{                                                      │
│             amount: '30.00',                                                │
│             payment_method: {                                               │
│               id: formData.payment_method_id,                               │
│               type: formData.payment_type_id,                               │
│               token: formData.token,                                        │
│               installments: formData.installments || 1                      │
│             }                                                               │
│           }]                                                                │
│         }                                                                   │
│       }                                                                     │
│    d. Recebe resposta do MP e salva raw_mp_response                         │
│    e. Mapeia status real da order:                                          │
│       - processed/accredited → approved                                     │
│       - created/processing/pending/in_process → pending                     │
│       - rejected/cancelled/failed/expired → rejected ou cancelled           │
│    f. Só se aprovado: cria subscription lifetime active e libera Premium    │
│    g. Se pendente: mantém payment pending e aguarda webhook/status          │
│    h. Retorna { accepted, status, mpOrderId, mpPaymentId? }                 │
├─────────────────────────────────────────────────────────────────────────────┤
│ 8. Frontend mostra estado conforme retorno: aprovado, pendente ou recusado  │
├─────────────────────────────────────────────────────────────────────────────┤
│ 9. (Async) Webhook do MP confirma payment.updated → /api/v1/payments/webhook│
│    → Backend confirma na API, atualiza idempotentemente e libera Premium.   │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Contrato obrigatório do Lifetime:**

- `paymentId` identifica a tentativa local; não é ID do Mercado Pago.
- O frontend repassa o `formData` do Brick, mas o backend decide valor, plano, método permitido e usuário.
- O backend deve enviar `X-Idempotency-Key` em todas as chamadas de criação/processamento na Order API.
- Não marcar `approved` apenas porque a Order API respondeu HTTP 201. É preciso mapear o status retornado.
- Métodos sem token, como Pix/boleto, podem retornar pagamento pendente. Nesse caso, mostrar status pendente e depender de webhook/consulta posterior.

### 4.2 Fluxo — Premium Mensal (Assinatura Recorrente)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 1. Usuário clica "Assinar Premium" → escolhe "Mensal - R$4,90/mês"          │
├─────────────────────────────────────────────────────────────────────────────┤
│ 2. Frontend chama POST /api/v1/payments/subscription/intent                 │
│    Body: { planSlug: 'premium_monthly' }                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│ 3. Backend:                                                                 │
│    a. Busca plano na tabela plans (preço: 490 cents)                        │
│    b. Verifica se já existe subscription ativa para este usuário            │
│    c. Cria (ou reusa) PreApprovalPlan no MP via API:                        │
│       POST /preapproval_plan {                                              │
│         reason: 'CopaTracker26 Premium Mensal',                             │
│         auto_recurring: {                                                   │
│           frequency: 1,                                                     │
│           frequency_type: 'months',                                         │
│           transaction_amount: 4.90,                                         │
│           currency_id: 'BRL'                                                │
│         },                                                                  │
│         payment_methods_allowed: {                                          │
│           payment_types: [{ id: 'credit_card' }]                            │
│         },                                                                  │
│         back_url: 'https://dominio-publico-do-app'                          │
│       }                                                                     │
│    d. Retorna ao frontend: { mpPlanId, amount: 4.90, publicKey }            │
├─────────────────────────────────────────────────────────────────────────────┤
│ 4. Frontend renderiza Payment Brick somente com cartão de crédito           │
│    Importante: assinatura mensal não usa Pix/boleto/wallet nesta fase.      │
├─────────────────────────────────────────────────────────────────────────────┤
│ 5. Usuário preenche cartão de crédito                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│ 6. Brick chama onSubmit → frontend POST /api/v1/payments/subscription/create│
│    Body: { mpPlanId, cardToken, paymentMethodId, issuerId }                 │
├─────────────────────────────────────────────────────────────────────────────┤
│ 7. Backend:                                                                 │
│    a. Chama PreApproval.create no MP:                                       │
│       POST /preapproval {                                                   │
│         preapproval_plan_id: mpPlanId,                                      │
│         payer_email: user.email,                                            │
│         card_token_id: cardToken,                                           │
│         reason: 'CopaTracker26 Premium Mensal',                             │
│         external_reference: 'ct26_user_abc123_monthly_1714501200000',       │
│         auto_recurring: {                                                   │
│           frequency: 1,                                                     │
│           frequency_type: 'months',                                         │
│           transaction_amount: 4.90,                                         │
│           currency_id: 'BRL'                                                │
│         },                                                                  │
│         back_url: 'https://dominio-publico-do-app',                         │
│         status: 'authorized'                                                │
│       }                                                                     │
│    b. Recebe mp_preapproval_id e status do MP                               │
│    c. Cria subscription:                                                    │
│       - plan_id = 2 (premium_monthly)                                       │
│       - mp_preapproval_id = resposta do MP                                  │
│       - mp_plan_id = mpPlanId                                               │
│       - status = 'active' se MP retornar authorized/active                  │
│       - current_period_start = NOW()                                        │
│       - current_period_end = NOW() + 1 mês                                  │
│    d. Atualiza users: plan_status='premium', subscription_id=ref            │
│    e. Retorna { success: true, subscriptionId }                             │
├─────────────────────────────────────────────────────────────────────────────┤
│ 8. Frontend mostra "Assinatura ativa! Você é Premium 🏆"                    │
│    → Redireciona para dashboard                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│ 9. Webhooks futuros do MP:                                                  │
│    - subscription_preapproval/preapproval.updated → status da assinatura    │
│    - subscription_authorized_payment/payment.updated → cobranças recorrentes│
│    → Todos acionam /api/v1/payments/webhook                                 │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Contrato obrigatório da assinatura mensal:**

- O status do Mercado Pago `authorized` deve ser mapeado para status interno `active`.
- Se o MP retornar status diferente de `authorized`/`active`, manter assinatura local como `pending` ou `past_due` e não liberar Premium.
- O app não deve criar um novo PreApprovalPlan a cada clique. Deve reutilizar `MP_PLAN_MONTHLY_ID` quando existir ou criar uma única vez e persistir o ID.
- `back_url` é obrigatório no `preapproval_plan` e deve ser uma URL pública HTTPS. O Mercado Pago rejeita `localhost`.
- Cancelamento deve chamar `PUT /preapproval/{id}` com status `canceled` e atualizar localmente sem remover acesso antes de `current_period_end`, quando aplicável.

### 4.3 Fluxo — Webhook (Ambos os planos)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ MP envia POST para https://copatracker.app/api/v1/payments/webhook          │
├─────────────────────────────────────────────────────────────────────────────┤
│ Payload do webhook:                                                         │
│ {                                                                           │
│   "id": 123456789,                                                          │
│   "live_mode": true,                                                        │
│   "type": "payment",              -- ou tópico de assinatura disponível    │
│   "date_created": "2026-04-30T10:00:00.000-04:00",                          │
│   "application_id": 123456,                                                 │
│   "user_id": 123456789,                                                     │
│   "version": 1,                                                             │
│   "api_version": "v1",                                                      │
│   "action": "payment.updated",                                             │
│   "data": { "id": "9876543210" }                                            │
│ }                                                                           │
├─────────────────────────────────────────────────────────────────────────────┤
│ Backend:                                                                    │
│ 1. Valida assinatura x-signature quando MP_WEBHOOK_SECRET estiver definido  │
│ 2. Extrai data.id e type/action, loga evento recebido                       │
│ 3. Ignora ações irrelevantes, sempre respondendo 200 após processar/registrar│
│ 4. Para payment.updated ou tópico payment:                                  │
│    a. Faz GET /v1/payments/{data.id} com Access Token quando data.id é pay  │
│    b. Se data.id for order, faz GET /v1/orders/{data.id}                    │
│    c. Extrai external_reference e localiza payment/subscription local       │
│    d. Se aprovado/acreditado: marca payment approved e libera Premium       │
│    e. Se rejeitado/cancelado/expirado: atualiza payment sem liberar Premium │
│ 5. Para subscription_preapproval ou preapproval.updated:                    │
│    a. Faz GET /preapproval/{data.id}                                        │
│    b. Atualiza subscription pelo mp_preapproval_id                          │
│    c. authorized/active → active; paused/pending → past_due ou pending      │
│    d. canceled/cancelled → cancelled e agenda downgrade no fim do período   │
│ 6. Para subscription_authorized_payment:                                    │
│    a. Consulta recurso informado pelo MP                                    │
│    b. Registra cobrança recorrente em payments                              │
│    c. Se aprovada, renova current_period_start/end                          │
├─────────────────────────────────────────────────────────────────────────────┤
│ Resposta: HTTP 200 OK (qualquer outro código = retry do MP)                 │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Validação `x-signature`:**

Quando `MP_WEBHOOK_SECRET` estiver configurado, o backend deve:

1. Ler headers `x-signature` e `x-request-id`.
2. Extrair `ts` e `v1` de `x-signature`.
3. Montar o manifesto no formato oficial com `data.id`, `x-request-id` e `ts`.
4. Calcular HMAC-SHA256 usando `MP_WEBHOOK_SECRET`.
5. Comparar o hash calculado com `v1` usando comparação timing-safe.
6. Se falhar, responder `401` e não processar o evento.

Mesmo com assinatura válida, o backend ainda deve consultar a API do Mercado Pago antes de alterar plano do usuário.

---

## 5. API Backend — Endpoints de Pagamento

### 5.1 `POST /api/v1/payments/intent`
Cria uma intenção de pagamento (lifetime ou primeira cobrança de teste).

**Request:**
```json
{
  "planSlug": "premium_lifetime"
}
```

**Response:**
```json
{
  "paymentId": 42,
  "plan": {
    "slug": "premium_lifetime",
    "name": "Premium Lifetime",
    "priceCents": 3000,
    "priceFormatted": "R$ 30,00"
  },
  "amount": 30.00,
  "publicKey": "APP_USR-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "externalReference": "ct26_user_abc123_lifetime_1714501200000",
  "allowedPaymentMethods": ["credit_card", "debit_card", "pix", "ticket"]
}
```

### 5.2 `POST /api/v1/payments/process`
Processa o pagamento após o usuário confirmar no Brick.

**Request:**
```json
{
  "paymentId": 42,
  "formData": {
    "token": "ff8080814c11e237014c1ff593b57b4d",
    "payment_method_id": "visa",
    "payment_type_id": "credit_card",
    "installments": 1,
    "issuer_id": "123",
    "payer": {
      "email": "comprador@example.com"
    }
  },
  "deviceId": "..."
}
```

O backend deve ignorar qualquer valor de preço enviado pelo frontend e usar o preço salvo em `payments/plans`.

**Response:**
```json
{
  "accepted": true,
  "status": "approved",
  "mpPaymentId": "9876543210",
  "mpOrderId": "ord_123456",
  "message": "Pagamento aprovado!"
}
```

Respostas pendentes também são válidas:

```json
{
  "accepted": true,
  "status": "pending",
  "mpOrderId": "ORD01...",
  "message": "Pagamento recebido e aguardando confirmação."
}
```

Falhas reais usam `accepted: false`:

```json
{
  "accepted": false,
  "status": "rejected",
  "message": "Pagamento recusado."
}
```

### 5.3 `POST /api/v1/payments/subscription/intent`
Cria intenção de assinatura mensal.

**Request:**
```json
{ "planSlug": "premium_monthly" }
```

**Response:**
```json
{
  "mpPlanId": "2c938084726fca4801727500000000000",
  "plan": {
    "slug": "premium_monthly",
    "name": "Premium Mensal",
    "priceCents": 490,
    "priceFormatted": "R$ 4,90"
  },
  "amount": 4.90,
  "publicKey": "APP_USR-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
}
```

### 5.4 `POST /api/v1/payments/subscription/create`
Cria a assinatura no MP após o Brick retornar o token.

**Request:**
```json
{
  "mpPlanId": "2c938084726fca4801727500000000000",
  "cardToken": "ff8080814c11e237014c1ff593b57b4d",
  "paymentMethodId": "master",
  "issuerId": "123",
  "deviceId": "..."
}
```

**Response:**
```json
{
  "success": true,
  "subscriptionId": 15,
  "mpPreapprovalId": "2c938084726fca4801727500000000001",
  "status": "active",
  "currentPeriodEnd": "2026-05-30T10:00:00.000Z",
  "message": "Assinatura ativa!"
}
```

### 5.5 `POST /api/v1/payments/webhook`
Recebe notificações do Mercado Pago. Deve validar `x-signature` quando `MP_WEBHOOK_SECRET` estiver configurado e sempre confirmar o recurso consultando a API do MP antes de alterar plano/pagamento.

**Response sempre:** `200 OK` com body `{ "received": true }`

Exceção: assinatura inválida deve responder `401` e não processar o evento.

### 5.6 `GET /api/v1/payments/status`
Retorna o status atual do usuário logado.

**Response:**
```json
{
  "plan": {
    "slug": "premium_monthly",
    "name": "Premium Mensal",
    "status": "active",
    "currentPeriodEnd": "2026-05-30T10:00:00.000Z"
  },
  "isPremium": true,
  "features": {
    "maxAlbums": -1,
    "maxStickers": 980,
    "darkMode": true
  }
}
```

### 5.7 `POST /api/v1/payments/cancel`
Cancela uma assinatura mensal ativa.

**Response:**
```json
{
  "success": true,
  "message": "Sua assinatura será cancelada ao final do período atual (30/05/2026)."
}
```

---

## 6. Frontend — Payment Brick

### 6.1 Integração do SDK

Adicionar no `apps/web/index.html` antes do fechamento de `</body>`:

```html
<script src="https://sdk.mercadopago.com/js/v2"></script>
```

### 6.2 Componente React `<PaymentBrick />`

```tsx
// apps/web/src/components/payment-brick.tsx
import { useEffect, useRef } from 'react'

declare global {
  interface Window {
    MercadoPago: any
  }
}

interface PaymentBrickProps {
  publicKey: string
  amount: number
  allowedPaymentMethods: Array<'credit_card' | 'debit_card' | 'pix' | 'ticket'>
  onSubmit: (paymentData: any) => Promise<{ accepted: boolean; status: string }>
  onError?: (error: any) => void
}

export function PaymentBrick({ publicKey, amount, allowedPaymentMethods, onSubmit, onError }: PaymentBrickProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current || !window.MercadoPago) return

    const mp = new window.MercadoPago(publicKey, { locale: 'pt-BR' })
    const bricksBuilder = mp.bricks()

    let controller: any

    const paymentMethods: Record<string, unknown> = { maxInstallments: 1 }
    if (allowedPaymentMethods.includes('credit_card')) paymentMethods.creditCard = 'all'
    if (allowedPaymentMethods.includes('debit_card')) paymentMethods.debitCard = 'all'
    if (allowedPaymentMethods.includes('pix')) paymentMethods.pix = 'all'
    if (allowedPaymentMethods.includes('ticket')) paymentMethods.ticket = 'all'
    // wallet/Conta Mercado Pago exige preferenceId; manter desabilitado no fluxo Order API.

    const render = async () => {
      controller = await bricksBuilder.create('payment', 'payment-brick-container', {
        initialization: {
          amount: amount,
        },
        customization: {
          visual: {
            style: {
              theme: 'dark',
              customVariables: {
                baseColor: '#4edea3',
                baseColorFirstVariant: '#3ebd8e',
                baseColorSecondVariant: '#6fe8b8',
                textColor: '#ffffff',
                outlinePrimary: '#252525',
                outlineSecondary: '#353535',
                errorColor: '#ef4444',
                successColor: '#4edea3',
                formBackground: 'rgba(16, 16, 16, 0.7)',
                inputBackground: 'rgba(16, 16, 16, 0.5)',
                borderRadiusLarge: '8px',
                borderRadiusMedium: '4px',
                borderRadiusSmall: '2px',
              }
            }
          },
          paymentMethods
        },
        callbacks: {
          onReady: () => console.log('[PaymentBrick] ready'),
          onSubmit: async (paymentData: any) => {
            const result = await onSubmit(paymentData)
            if (!result.accepted) throw new Error('Payment failed')
          },
          onError: (error: any) => {
            console.error('[PaymentBrick]', error)
            onError?.(error)
          }
        }
      })
    }

    render()

    return () => {
      if (controller) controller.unmount()
    }
  }, [publicKey, amount, allowedPaymentMethods, onSubmit, onError])

  return <div id="payment-brick-container" ref={containerRef} />
}
```

### 6.3 Tela `/premium` (Upsell)

```tsx
// apps/web/src/routes/premium.tsx
// Mostra cards comparativos Free vs Premium
// Botões "Assinar Mensal" e "Comprar Lifetime"
// Ao clicar, abre modal com PaymentBrick
```

**Design:**
- Background: `#050505`
- Cards: glass morphism com blur
- Badge "Premium" em amber `#ffb95f`
- Botão primary: emerald `#4edea3`
- Botão secundário: outline com borda `#252525`

### 6.4 Paywall Components

```tsx
// apps/web/src/components/paywall-modal.tsx
// Modal que aparece quando usuário free tenta ação premium
// Mostra: "Você atingiu o limite do plano Gratuito"
// Botões: "Assinar Premium" (abre /premium) e "Talvez depois"
```

```tsx
// apps/web/src/components/premium-badge.tsx
// Badge verde "Premium" no header quando usuário é premium
```

---

## 7. Regras de Negócio — Feature Gates

### 7.1 Backend — Middleware `requirePremium`

```typescript
// apps/server/src/plugins/premium.ts
// Verifica se user.planStatus === 'premium'
// Se não, retorna 403 com { error: 'premium_required', plan: 'free' }
```

### 7.2 Onde aplicar gates

| Endpoint / Ação | Gate | Comportamento Free |
|-----------------|------|-------------------|
| `POST /albums` | Verificar count < 1 | Se já tem 1 álbum, retorna 403 + mensagem |
| `POST /albums/:id/stickers/:id/increment` | Verificar stickers count < 325 | Se 325 ativas, toast paywall |
| `POST /albums/:id/invite` | Verificar member count < 2 | Se 2 membros, bloqueia convite |
| Dark mode toggle | Frontend only | Botão desabilitado com tooltip |
| Estatísticas avançadas | Backend + Frontend | Endpoint retorna 403, tela mostra upsell |

### 7.3 Frontend — Hook `usePlanLimits`

```typescript
// apps/web/src/hooks/use-plan-limits.ts
// Retorna: { isPremium, maxAlbums, maxStickers, canCreateAlbum, canAddSticker, ... }
// Usado em todo lugar que precisa verificar limites
```

---

## 8. Webhooks — Configuração e Segurança

### 8.1 URL do Webhook

```
POST https://copatracker.app/api/v1/payments/webhook
```

### 8.2 Eventos a monitorar

| Evento | Quando ocorre | Ação no backend |
|--------|---------------|-----------------|
| `payment.updated` | Status de pagamento mudou | Consultar MP, atualizar `payments`, ativar premium se approved |
| `subscription_preapproval` / `preapproval.updated` | Status da assinatura mudou | Consultar `/preapproval/{id}`, atualizar `subscriptions` |
| `subscription_authorized_payment` | Cobrança recorrente autorizada/paga | Consultar recurso do MP, registrar em `payments`, renovar período |

> Os nomes exatos exibidos no painel podem variar por produto/conta. Antes do deploy, confirmar no painel de Webhooks do app Mercado Pago quais tópicos estão disponíveis e habilitar no mínimo `payment`, `subscription_preapproval` e `subscription_authorized_payment` quando estiverem disponíveis.

> Observação 2026-05-01: a documentação Mercado Pago Brasil de Webhooks indica que, para Assinaturas, a configuração via "Suas integrações" pode não cobrir o produto e pode ser necessário configurar notificações durante a criação. Antes de produção, validar se `/preapproval` precisa receber `notification_url: "https://copatracker.app/api/v1/payments/webhook"` no payload.

### 8.3 Validação de segurança

1. **Validar assinatura:** usar `x-signature`, `x-request-id` e `MP_WEBHOOK_SECRET` quando disponível.
2. **NUNCA confiar apenas no webhook:** sempre consultar a API do MP via GET para confirmar.
3. **Idempotência:** usar `mp_payment_id`, `mp_order_id`, `mp_preapproval_id`, `mp_external_reference` e `idempotency_key` para evitar processar duplicado.
4. **Resposta rápida:** retornar HTTP 200 em < 5 segundos para evitar retries desnecessários.
5. **HTTPS obrigatório** em produção.
6. **Logs sem segredo:** nunca logar `MP_ACCESS_TOKEN`, token de cartão, `x-signature` completo ou dados sensíveis.

---

## 9. Taxas e Custos

As taxas mudam por país, conta, prazo de recebimento, produto e meio de pagamento. Não hardcodar taxas no app e não usar este documento como fonte financeira oficial.

Antes de produção:

- Conferir a tabela oficial de tarifas do Mercado Pago Brasil.
- Validar se Pix, cartão, boleto e assinaturas recorrentes têm custos diferentes.
- Registrar a data da conferência em uma nota operacional separada.
- Manter `maxInstallments: 1` para evitar parcelamento/juros nesta fase.

---

## 10. Estados e Transições

### 10.1 Subscription Status

```
pending → active    (pagamento aprovado)
active  → past_due  (falha na cobrança recorrente)
active  → cancelled (usuário cancelou ou webhook de cancelamento)
past_due → active   (pagamento retentado com sucesso)
past_due → expired  (muitas falhas, MP cancela automaticamente)
cancelled → active  (reativação futura — não implementar no MVP)
```

**Mapeamento Mercado Pago → interno:**

| Status MP | Status interno |
|-----------|----------------|
| `authorized` / `active` | `active` |
| `pending` | `pending` |
| `paused` | `past_due` |
| `cancelled` / `canceled` | `cancelled` |
| `expired` | `expired` |

### 10.2 Payment Status

```
pending   → approved  (pagamento confirmado)
pending   → rejected  (cartão recusado, saldo insuficiente, etc)
pending   → cancelled (order/pagamento cancelado ou expirado)
approved  → refunded  (estorno manual — futuro)
```

**Mapeamento MP/Order → interno:**

| Status MP/Order | Status interno |
|-----------------|----------------|
| `approved`, `processed`, `accredited` | `approved` |
| `pending`, `in_process`, `created`, `authorized` | `pending` |
| `rejected`, `failed` | `rejected` |
| `cancelled`, `canceled`, `expired` | `cancelled` |

### 10.3 User.plan_status

```
free → premium  (qualquer pagamento approved)
premium → free   (subscription cancelled + current_period_end passou)
```

> Importante: para mensal, o usuário continua `premium` até `current_period_end` mesmo após cancelar.

---

## 11. Testes — Ambiente Sandbox

### 11.1 Cartões de Teste (Checkout Bricks)

Cartões de teste mudam por país/ambiente. Conferir sempre a página oficial "Realizar compra teste" do Mercado Pago antes de validar sandbox.

| Número | CVV | Vencimento | Resultado esperado |
|--------|-----|------------|-------------------|
| `5031 4332 1540 6351` | 123 | Futuro | Aprovado |
| `4235 6477 2802 5682` | 123 | Futuro | Rejeitado (falha genérica) |
| `3753 651535 56885` | 1234 | Futuro | Aprovado (Amex) |

### 11.2 Dados de Teste para Pix

No sandbox, o Pix aparece como opção mas não precisa de pagamento real. O status fica como `pending` até ser simulado.

### 11.3 Testar Webhook Local

Usar `ngrok` ou `cloudflared` para expor o localhost:

```bash
# Terminal 1
npm run dev:server  # roda em localhost:3000

# Terminal 2
npx ngrok http 3000  # gera URL pública https://xxx.ngrok.io
```

No painel do MP, configurar webhook para `https://xxx.ngrok.io/api/v1/payments/webhook`

Para assinatura mensal, configurar também `MP_BACK_URL` com uma URL pública HTTPS do app. Essa URL é enviada no `preapproval_plan`/`preapproval` e não pode ser `localhost`. Em produção do CopaTracker26, o valor esperado é o domínio público do deploy, por exemplo `https://copa.shbz.qzz.io`.

---

## 12. Checklist de Implementação

### Fase 1 — Schema e Seed
- [x] Criar tabelas `plans`, `subscriptions`, `payments`
- [x] Adicionar colunas em `users` (plan_status, plan_expires_at, subscription_id)
- [x] Adicionar coluna `is_limited` em `albums`
- [x] Criar seed para popular `plans` com os 3 planos
- [x] Gerar migration
- [x] Aplicar migration no banco

### Fase 2 — Backend
- [x] Decidir cliente HTTP direto em vez de instalar SDK, para manter controle explícito de payloads e headers oficiais
- [x] Criar `apps/server/src/routes/payments.ts`
- [x] Criar helper de `X-Idempotency-Key` e persistir por tentativa
- [x] Criar helper de mapeamento de status MP/Order para status interno
- [x] Criar helper de validação `x-signature` para webhook
- [x] Criar cliente HTTP base para Order API, Payments API e PreApproval API
- [x] Implementar `POST /payments/intent`
- [x] Implementar `POST /payments/process`
- [x] Implementar `POST /payments/subscription/intent`
- [x] Implementar `POST /payments/subscription/create`
- [x] Implementar `POST /payments/webhook`
- [x] Implementar `GET /payments/status`
- [x] Implementar `POST /payments/cancel`
- [x] Testar rotas backend sem cobrança real contra sandbox
- [ ] Criar middleware `requirePremium`
- [ ] Adicionar gates em rotas protegidas

### Fase 3 — Frontend
- [x] Instalar SDK React oficial `@mercadopago/sdk-react`
- [x] Inicializar MP no frontend via `initMercadoPago(publicKey)`
- [x] Criar componente `<PaymentBrick />`
- [x] Criar tela `/premium` (upsell + checkout)
- [x] Ligar `/premium` às rotas backend de intent/process/create
- [x] Adicionar entrada Premium no header de álbuns
- [ ] Criar modal `<PaywallModal />`
- [ ] Criar hook `usePlanLimits`
- [ ] Adicionar paywall em criação de álbum (>1)
- [ ] Adicionar paywall em adição de figurinhas (>325)
- [ ] Trocar entrada Premium por badge de status real quando `GET /payments/status` estiver integrado no header global
- [ ] Bloquear Dark Mode para free

### Fase 4 — Webhooks e Produção
- [ ] Configurar webhook no painel do MP
- [ ] Copiar secret do webhook para `MP_WEBHOOK_SECRET`
- [ ] Habilitar tópicos `payment`, `subscription_preapproval`, `subscription_authorized_payment` se disponíveis
- [ ] Testar pagamento aprovado (sandbox)
- [ ] Testar pagamento rejeitado (sandbox)
- [ ] Testar pagamento pendente (Pix/boleto, quando habilitado)
- [ ] Testar webhook de pagamento
- [ ] Testar assinatura mensal (sandbox)
- [ ] Conferir tarifas atuais no painel/site oficial antes de produção
- [ ] Avaliar Apple Pay/Google Pay em etapa futura, com teste em dispositivos reais

### Checkpoint 2026-04-30 — Base de Pagamentos

**Status:** concluído parcialmente. A base de schema, migration e helpers está pronta; os fluxos HTTP ainda não foram expostos por rotas.

**Arquivos criados/alterados:**

- `apps/server/src/db/schema.ts`: adicionadas tabelas `plans`, `subscriptions`, `payments`, campos de plano em `user` e `albums.is_limited`.
- `apps/server/migrations/0001_watery_white_queen.sql`: migration gerada com seed dos planos Free, Premium Mensal e Premium Lifetime.
- `apps/server/src/lib/env.ts`: adicionadas variáveis `MP_PUBLIC_KEY`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `MP_PLAN_MONTHLY_ID`.
- `apps/server/src/lib/payments.ts`: helpers de referência externa, idempotência, preços, limites e mapeamento de status.
- `apps/server/src/lib/mercadopago.ts`: cliente HTTP base para Mercado Pago, Order API, Payments API, PreApproval API e validação `x-signature`.
- `.env.example`: documentadas variáveis do Mercado Pago sem credenciais reais.

**Validação executada:**

- `npm run db:generate -w apps/server`
- `npm run build:server`

**Próximo passo:**

Implementar `apps/server/src/routes/payments.ts`, registrar as rotas e aplicar a migration antes de testar os endpoints contra o sandbox do Mercado Pago.

### Checkpoint 2026-04-30 — Rotas Backend de Pagamento

**Status:** concluído parcialmente. As rotas backend foram implementadas e compilam, mas ainda não foram testadas em runtime porque a migration ainda não foi aplicada e o frontend do Brick ainda não existe.

**Arquivos criados/alterados:**

- `apps/server/src/routes/payments.ts`: endpoints `POST /intent`, `POST /process`, `POST /subscription/intent`, `POST /subscription/create`, `POST /webhook`, `GET /status`, `POST /cancel`.
- `apps/server/src/routes/index.ts`: registro das rotas em `/api/v1/payments`.

**Contratos oficiais aplicados:**

- Card Payment Brick envia dados/token no `onSubmit`; backend valida contexto antes de chamar Mercado Pago.
- Order API usa `POST /v1/orders` com `processing_mode: automatic`, `total_amount`, `payer.email`, `transactions.payments.payment_method` e header `X-Idempotency-Key`.
- Assinatura mensal usa `/preapproval_plan` e `/preapproval` com `card_token_id` e status `authorized`.
- Webhook valida `x-signature`/`x-request-id` quando `MP_WEBHOOK_SECRET` estiver configurado e consulta a API antes de atualizar estado local.

**Validação executada:**

- `npm run build:server`

**Próximo passo:**

Aplicar migration, configurar credenciais de teste em `.env`, testar rotas backend em sandbox e só depois avançar para o frontend Payment Brick/paywalls.

### Checkpoint 2026-04-30 — Migration e Credenciais de Teste

**Status:** concluído. A migration de pagamentos foi aplicada no Postgres local e as credenciais de teste do Mercado Pago foram configuradas no `.env` local.

**Arquivos/ambiente alterados:**

- `.env`: `DATABASE_URL` agora aponta explicitamente para o Postgres local e as credenciais de teste do Mercado Pago foram adicionadas.
- Banco local: migration `0001_watery_white_queen` aplicada com sucesso.

**Validação executada:**

- `npm run db:migrate -w apps/server`
- Consulta SQL confirmou os planos:
  - `free`
  - `premium_monthly` por `490` centavos
  - `premium_lifetime` por `3000` centavos
- Consulta SQL confirmou colunas `user.plan_status`, `user.plan_expires_at`, `user.subscription_id`.
- Consulta SQL confirmou coluna `albums.is_limited`.
- `npm run build:server`
- API Mercado Pago `/v1/payment_methods` respondeu HTTP `200` usando o Access Token de teste.
- MCP Mercado Pago listou a aplicação `CopaTracker` com AppID `1444476913396661`.

**Próximo passo:**

Testar rotas backend localmente com usuário autenticado e, em seguida, implementar o frontend Payment Brick. Antes de teste de pagamento real em sandbox, será necessário criar/usar um usuário logado no app e obter token de cartão pelo Brick no navegador.

### Checkpoint 2026-04-30 — Testes Backend sem Cobrança

**Status:** concluído. As rotas backend que não exigem token de cartão foram testadas em runtime no backend local isolado em `PORT=3131`.

**Correções feitas durante o teste:**

- `apps/server/src/lib/mercadopago.ts`: `preapproval_plan` e `preapproval` agora enviam `back_url`, exigido pela API de assinaturas do Mercado Pago.
- `apps/server/src/lib/mercadopago.ts`: `MP_BACK_URL` agora precisa ser HTTPS e público; `localhost` é rejeitado antes da chamada externa.
- `apps/server/src/lib/mercadopago.ts`: cancelamento de assinatura envia status MP `canceled`, mantendo normalização interna para `cancelled`.
- `apps/server/src/lib/env.ts`, `.env.example`, `apps/server/.env.production`: adicionada/documentada variável `MP_BACK_URL`.
- `apps/server/.env`: credenciais de teste e `MP_BACK_URL=https://copa.shbz.qzz.io` configurados para validação local.

**Validação executada:**

- `GET /api/v1/payments/status` autenticado retornou plano Free e limites esperados.
- `POST /api/v1/payments/intent` para `premium_lifetime` criou tentativa local e retornou Public Key, valor e `externalReference`.
- `POST /api/v1/payments/subscription/intent` para `premium_monthly` criou/reutilizou `preapproval_plan` sandbox no Mercado Pago e persistiu `mpPlanId`.
- `npm run build:server`
- MCP Mercado Pago confirmou acesso à aplicação `CopaTracker`.

**O que ainda não foi testado:**

- `POST /api/v1/payments/process`, porque exige token de cartão gerado pelo Payment Brick no navegador.
- `POST /api/v1/payments/subscription/create`, pelo mesmo motivo.
- Webhook real assinado pelo painel do Mercado Pago.

**Próximo passo:**

Implementar o frontend Payment Brick/tela Premium para gerar `card_token_id` em ambiente sandbox. Depois disso, testar pagamento Lifetime aprovado/rejeitado e assinatura mensal completa.

### Checkpoint 2026-04-30 — Frontend Premium e Card Payment Brick

**Status:** concluído parcialmente. A tela Premium e o Card Payment Brick estão implementados e compilam, mas ainda não foi feito teste manual de cartão no navegador.

**Arquivos criados/alterados:**

- `apps/web/package.json` e `package-lock.json`: instalado SDK React oficial `@mercadopago/sdk-react`.
- `apps/web/src/lib/api.ts`: adicionados tipos e métodos `paymentsApi` para status, intents, processamento Lifetime, criação mensal e cancelamento.
- `apps/web/src/components/payment-brick.tsx`: componente dedicado ao Card Payment Brick, com `initMercadoPago(publicKey)`, locale `pt-BR`, cartão de crédito incluso e 1 parcela.
- `apps/web/src/routes/premium.tsx`: tela `/premium` com seleção Mensal/Lifetime, criação de intent, submissão do Brick e refresh de status.
- `apps/web/src/App.tsx`: rota `/premium` registrada.
- `apps/web/src/routes/albums/list.tsx`: botão Premium adicionado ao header da lista de álbuns.

**Contratos oficiais aplicados:**

- O frontend usa `CardPayment` do SDK React oficial, não formulário próprio de cartão.
- O SDK é inicializado com a Public Key retornada pelo backend; o Access Token nunca vai para o frontend.
- O callback `onSubmit` recebe o token do cartão e envia os dados ao backend.
- O tipo oficial do `CardPayment` não entrega `payment_type_id` diretamente no `formData`; o frontend preenche esse campo a partir de `additionalData.paymentTypeId` e usa `credit_card` apenas porque o Brick está configurado para incluir somente cartão de crédito.
- O Brick mensal e Lifetime fica limitado a cartão de crédito e 1 parcela nesta fase.

**Validação executada:**

- `npm exec -w apps/web -- tsc --noEmit`
- `npm exec -w apps/web -- vite build --outDir /tmp/copatracker26-web-dist --emptyOutDir`
- Smoke test Vite: `GET http://localhost:5174/premium` respondeu HTTP `200`

**Observação de build local:**

- `npm run build:web` falhou ao limpar `apps/web/dist/assets` porque o diretório atual pertence a `root`. O bundle foi validado em `/tmp/copatracker26-web-dist` sem mexer no artefato protegido. Para voltar a usar o build padrão, corrigir a propriedade de `apps/web/dist` ou remover o diretório com permissões adequadas.

**O que ainda não foi testado:**

- Submissão real do Card Payment Brick no navegador com cartão sandbox.
- Lifetime aprovado/rejeitado via `POST /payments/process`.
- Mensal completo via `POST /payments/subscription/create`.
- Fluxo 3DS/Status Screen Brick, caso o Mercado Pago retorne `pending_challenge`.

**Próximo passo:**

Subir web + backend locais, abrir `/premium`, gerar token pelo Card Payment Brick com cartão sandbox e validar primeiro o Lifetime. Depois validar assinatura mensal e só então avançar para paywalls/gates.

---

## 13. Handoff para Próxima Sessão

### 13.1 Estado consolidado

**Integração Mercado Pago está parcialmente implementada e documentada.** A base de banco, backend de pagamentos e primeira tela frontend `/premium` existem. O que ainda não foi validado é a submissão real do cartão sandbox no navegador, porque isso depende do Card Payment Brick gerar token no browser.

**Funcionando/verificado:**

- Migration `apps/server/migrations/0001_watery_white_queen.sql` aplicada no Postgres local.
- Tabelas `plans`, `subscriptions`, `payments` criadas.
- Colunas `user.plan_status`, `user.plan_expires_at`, `user.subscription_id` criadas.
- Coluna `albums.is_limited` criada.
- Seed local de planos criada:
  - `free`
  - `premium_monthly` por `490` centavos
  - `premium_lifetime` por `3000` centavos
- Credenciais de teste Mercado Pago configuradas localmente em `.env` e `apps/server/.env`.
- MCP Mercado Pago respondeu `application_list` e mostrou o app `CopaTracker`.
- API Mercado Pago `/v1/payment_methods` respondeu HTTP `200` com Access Token de teste.
- Backend compila com `npm run build:server`.
- Rotas backend sem cobrança real testadas:
  - `GET /api/v1/payments/status`
  - `POST /api/v1/payments/intent`
  - `POST /api/v1/payments/subscription/intent`
- `POST /api/v1/payments/subscription/intent` criou/reutilizou `preapproval_plan` sandbox e persistiu `mpPlanId`.
- Frontend TypeScript passa com `npm exec -w apps/web -- tsc --noEmit`.
- Bundle web foi validado com `npm exec -w apps/web -- vite build --outDir /tmp/copatracker26-web-dist --emptyOutDir`.
- Smoke test da rota `/premium` no Vite respondeu HTTP `200`.

**Implementado mas ainda não validado com cartão sandbox:**

- `POST /api/v1/payments/process` para Lifetime.
- `POST /api/v1/payments/subscription/create` para Mensal.
- Fluxo completo do Card Payment Brick no navegador.
- Webhook real assinado pelo Mercado Pago.
- Cancelamento real de assinatura no Mercado Pago.

**Ainda não implementado:**

- Middleware `requirePremium`.
- Gates/paywalls nas rotas backend de álbum/figurinhas/membros.
- Modal `<PaywallModal />`.
- Hook `usePlanLimits`.
- Badge Premium real no header global usando `GET /payments/status`.
- Bloqueio de criação do 2º álbum para Free.
- Bloqueio de figurinha acima de 325 para Free.
- Bloqueio de membros acima de 2 para Free.
- Bloqueio de Dark Mode para Free.
- Status Screen Brick/fluxo 3DS caso MP retorne `pending_challenge`.

### 13.2 Arquivos relevantes

**Backend:**

- `apps/server/src/db/schema.ts`: schema de usuários, álbuns, planos, assinaturas e pagamentos.
- `apps/server/migrations/0001_watery_white_queen.sql`: migration de pagamentos com seed dos planos.
- `apps/server/src/lib/payments.ts`: limites, preços, external reference, idempotência e mapeamento de status.
- `apps/server/src/lib/mercadopago.ts`: cliente HTTP Mercado Pago, Order API, Payments API, PreApproval API, webhook signature.
- `apps/server/src/routes/payments.ts`: endpoints de pagamento.
- `apps/server/src/routes/index.ts`: registro de `/api/v1/payments`.
- `apps/server/src/lib/env.ts`: variáveis MP.
- `.env.example` e `apps/server/.env.production`: documentação de envs MP.

**Frontend:**

- `apps/web/src/lib/api.ts`: `paymentsApi` e tipos dos contratos.
- `apps/web/src/components/payment-brick.tsx`: wrapper do Card Payment Brick.
- `apps/web/src/routes/premium.tsx`: tela Premium/checkout.
- `apps/web/src/App.tsx`: rota `/premium`.
- `apps/web/src/routes/albums/list.tsx`: botão Premium no header.
- `apps/web/package.json` e `package-lock.json`: dependência `@mercadopago/sdk-react`.

### 13.3 Contratos e decisões que não devem ser quebrados

- O frontend nunca recebe `MP_ACCESS_TOKEN`.
- Public Key vem do backend nas intents.
- Lifetime usa Order API `POST /v1/orders`.
- Mensal usa `POST /preapproval_plan` + `POST /preapproval`.
- Todas as chamadas de criação/processamento no backend usam ou preservam `X-Idempotency-Key` quando aplicável.
- Mensal e Lifetime aceitam somente cartão de crédito e 1 parcela nesta fase.
- Wallet/Conta Mercado Pago, Pix, boleto, Apple Pay e Google Pay estão fora da primeira implementação.
- `back_url` é obrigatório para assinatura mensal e precisa ser URL pública HTTPS. Mercado Pago rejeita `localhost`.
- Cancelamento de assinatura envia status MP `canceled`; internamente o app usa `cancelled`.
- Webhook, mesmo com assinatura válida, sempre consulta a API do Mercado Pago antes de alterar plano local.
- `users.plan_status` é denormalizado para consulta rápida; a fonte forte é `subscriptions`.

### 13.4 Riscos e pontos de atenção

- `npm run build:web` falha no diretório padrão porque `apps/web/dist`/`apps/web/dist/assets` pertence a `root`. O código compila; o problema é permissão de artefato antigo. Para build padrão, corrigir propriedade/remover `dist` com permissão adequada.
- O MCP `search_documentation` do Mercado Pago falhou várias vezes com erro interno Lucene `read past EOF`; quando isso acontecer, usar MCP para ferramentas que funcionam e complementar com documentação oficial do Mercado Pago.
- O `CardPayment` do SDK React não entrega `payment_type_id` diretamente no `formData`; no frontend atual ele é preenchido via `additionalData.paymentTypeId`, com fallback `credit_card` porque o Brick só inclui cartão de crédito.
- O fluxo 3DS ainda não está implementado. Se a Order API retornar `pending_challenge`/`three_ds_info`, será necessário integrar Status Screen Brick ou seguir a doc oficial de 3DS.
- O teste de assinatura mensal pode criar recursos sandbox no Mercado Pago (`preapproval_plan`, `preapproval`). Isso é esperado em sandbox.
- O repositório já estava com muitos arquivos modificados/untracked antes/durante esta etapa. Não reverter nada sem conferir.
- `docs/payments-plan.md` aparece como untracked no status atual; preservar esse arquivo, pois ele é a documentação oficial desta implementação.
- `apps/web/src/routes/albums/list.tsx` também aparece como untracked no status atual, apesar de ser usado no app. Conferir com cuidado antes de qualquer operação git.

### 13.5 Próxima sequência recomendada

1. Corrigir permissão de `apps/web/dist` ou continuar usando build temporário para validação.
2. Subir backend local com as credenciais MP:
   - `PORT=3131 npm run dev:server` ou porta livre equivalente.
3. Subir frontend local apontando para o backend:
   - `npm run dev -w apps/web -- --host 0.0.0.0 --port 5174`
   - garantir `VITE_API_URL` correto ou proxy para o backend.
4. Abrir `/premium` autenticado.
5. Testar primeiro Lifetime com cartão sandbox aprovado.
6. Conferir no banco:
   - `payments.status`
   - `payments.mp_order_id`
   - `payments.mp_payment_id`
   - `subscriptions.status`
   - `user.plan_status`
7. Testar Lifetime rejeitado.
8. Testar Mensal com cartão sandbox.
9. Só depois implementar `requirePremium` e paywalls.
10. Configurar webhook no painel do Mercado Pago e testar evento real assinado.

### 13.6 Situação de ambientes e deploy

**Local dev:**

- Existe fluxo local de desenvolvimento, não é um deploy separado.
- Banco local via Docker: `npm run db:up`.
- Migration local: `npm run db:migrate -w apps/server`.
- Backend local: `npm run dev:server`.
- Frontend local: `npm run dev:web`.
- Para o frontend falar com o backend certo, garantir `VITE_API_URL=http://localhost:3030/api/v1` no ambiente do Vite ou criar `apps/web/.env.local`. Sem isso, o fallback atual do frontend aponta para `http://localhost:3000/api/v1`, que pode não bater com o backend padrão `3030`.
- Para testes de assinatura Mercado Pago, `MP_BACK_URL` não pode ser `localhost`. O local pode rodar em `localhost`, mas o payload enviado ao MP deve usar uma URL pública HTTPS, hoje configurada como `https://copa.shbz.qzz.io`.

**Deploy dev/staging:**

- Não existe ambiente dev/staging configurado.
- O que existe hoje é local dev e produção self-host.
- Se quiser staging antes de produção, criar um domínio separado, por exemplo `dev.copa.shbz.qzz.io`, com env próprio, banco próprio e app/credenciais MP de teste.

**Produção self-host:**

- Deploy configurado via `npm run deploy`.
- Script: `scripts/deploy.sh`.
- Infra esperada: Caddy + Cloudflare Tunnel + systemd + Docker Postgres.
- Domínio documentado: `https://copa.shbz.qzz.io`.
- Env de produção base: `apps/server/.env.production`, copiado para `/etc/copatracker26/server.env`.
- O script faz `npm install`, build backend, build frontend com `VITE_API_URL=/api/v1`, sobe Postgres local se `DATABASE_URL` for local, roda migrations, reinicia systemd e faz health check.
- O script remove `apps/web/dist` com `sudo rm -rf dist`, então o problema local de `dist` root-owned não bloqueia o deploy de produção, mas atrapalha `npm run build:web` manual.

**Login e Google em produção:**

- `apps/server/src/lib/env.ts` exige `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` e `CLIENT_ORIGIN` em `NODE_ENV=production`.
- Google OAuth é opcional. O provedor só é registrado quando `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` existem.
- Se apenas uma das envs Google estiver configurada, o servidor falha no boot com erro explícito para evitar configuração pela metade.
- Para habilitar Google no domínio público, cadastrar o redirect URI `https://copa.shbz.qzz.io/api/auth/callback/google` no Google Cloud e configurar as duas envs no `/etc/copatracker26/server.env`.
- Sem Google configurado, login/cadastro por email e senha deve continuar funcionando em produção.

**Migration 0002:**

- `apps/server/migrations/0002_fix_missing_columns.sql` foi revisada.
- Ela é idempotente e serve para completar colunas/tabelas/índices caso a migration `0001_watery_white_queen` tenha sido aplicada parcialmente em algum ambiente.
- Ela não remove dados e não muda preços/planos.
- Foi ajustada para também garantir o índice único parcial `subscriptions_active_user_idx`.

### 13.7 Checkpoint 2026-05-01 — Login/Google Produção e Repair Migrations

**Status:** concluído no código e no banco local. Produção apresentou HTTP 500 em `/api/auth/get-session` e `/api/auth/sign-in/email`; o journal confirmou que a causa imediata era schema incompleto no Postgres de produção, não Google OAuth.

Erro observado em produção:

```text
PostgresError: column "plan_status" does not exist
select "id", "name", "email", "email_verified", "image", "password_hash", "plan_status", ...
```

Interpretação: o código já consulta as colunas de plano/pagamento no modelo `user`, mas o banco de produção não tinha `user.plan_status`, `user.plan_expires_at` e `user.subscription_id`. Como `drizzle-kit migrate` indicou migrations antigas já processadas, foi criada uma nova migration de reparo com tag nova para forçar o deploy a aplicar o schema esperado.

**Correções feitas:**

- `apps/server/src/lib/env.ts`: Google OAuth deixou de ser obrigatório em `NODE_ENV=production`.
- `apps/server/src/lib/env.ts`: se só uma das variáveis `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` existir, o boot falha com erro explícito.
- `apps/server/src/lib/better-auth.ts`: `trustedOrigins` agora usa apenas origin normalizada de `CLIENT_ORIGIN`/`BETTER_AUTH_URL` e inclui `http://localhost:3030`.
- `apps/server/.env.production`: adicionadas `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`; domínio operacional atualizado para `https://copatracker.app`.
- `.env.example`: documentadas envs Better Auth e Google opcional.
- `deploy/DEPLOY.md`: documentado que Google é opcional e qual redirect URI usar quando for habilitado.
- `apps/server/migrations/0002_fix_missing_columns.sql`: revisada e ajustada para garantir também `subscriptions_active_user_idx`.
- `apps/server/migrations/0003_repair_payment_schema.sql`: adicionada como migration idempotente de reparo para produção quando `0001`/`0002` já constam no journal, mas o schema real ainda está incompleto.
- `apps/server/migrations/meta/_journal.json`: atualizado para registrar a tag `0003_repair_payment_schema`.
- `scripts/repair-payment-schema.ts` e script `npm run db:repair:payments`: adicionados para aplicar o SQL de reparo diretamente no `DATABASE_URL` ativo quando o journal do Drizzle marcar a migration como sem pendência, mas o schema real continuar incompleto.

**Validação executada:**

- `npm run build:server`
- Validação production sem Google: passou.
- Validação production com apenas `GOOGLE_CLIENT_ID`: falhou corretamente com `GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured together`.
- `npm run db:migrate -w apps/server`: migration 0002 e depois 0003 aplicadas com sucesso no Postgres local.
- `npm run build:server`
- SQL local confirmou `drizzle.__drizzle_migrations` com `id=4`, correspondente à migration `0003_repair_payment_schema`.
- `npm run db:repair:payments`: executado localmente e validou `user.plan_status`, `user.plan_expires_at` e `user.subscription_id`.
- SQL confirmou planos intactos:
  - `free`
  - `premium_monthly` por `490` centavos
  - `premium_lifetime` por `3000` centavos
- SQL confirmou colunas `user.plan_status`, `user.plan_expires_at`, `user.subscription_id`.
- SQL confirmou índices `payments_status_idx`, `subscriptions_mp_preapproval_id_idx` e `subscriptions_active_user_idx`.
- Smoke test production sem Google em `PORT=3132`:
  - `GET /api/v1/health` respondeu HTTP `200`.
  - `GET /api/auth/get-session` respondeu HTTP `200` com `null`, confirmando que rota Better Auth sobe sem Google configurado.

**Ação manual necessária em produção:**

Atualizar `/etc/copatracker26/server.env` com o domínio real de produção:

```env
BETTER_AUTH_SECRET=<secret forte diferente do SESSION_SECRET>
BETTER_AUTH_URL=https://copatracker.app
CLIENT_ORIGIN=https://copatracker.app
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
MP_BACK_URL=https://copatracker.app
```

Com Google vazio, email/senha continua funcionando. Para ligar Google depois, preencher `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` juntos e cadastrar no Google Cloud:

```text
https://copatracker.app/api/auth/callback/google
```

Aplicar o reparo em produção rodando novamente:

```bash
sudo npm run deploy
```

Depois validar:

```bash
curl -i http://127.0.0.1:3030/api/v1/health
sudo journalctl -u copatracker26-server -n 120 --no-pager
```

Se o Drizzle disser que não há pendência, mas o log continuar com `column "plan_status" does not exist`, aplicar reparo direto:

```bash
sudo bash -lc 'cd /home/cristianstoe/projects/CopaTracker26 && set -a && source /etc/copatracker26/server.env && set +a && npm run db:repair:payments'
sudo systemctl restart copatracker26-server
```

### 13.8 Checkpoint 2026-05-01 — Teste Produção com MP Sandbox

> Checkpoint historico, superado pelo 13.9. A tentativa com checkout hospedado foi descartada depois que o usuario não conseguiu finalizar a transação no Mercado Pago com cartão de teste. O estado atual é Card Payment Brick mensal + fallback sandbox.

**Status:** login, sessão, schema e intent de assinatura funcionando. Mensal chegou até `POST /api/v1/payments/subscription/create`, mas Mercado Pago retornou erro e o backend respondeu `502`.

**O que foi confirmado em produção:**

- Google OAuth funcionou: callback `/api/auth/callback/google` retornou `302`, criou/atualizou `user`, `account` e `session`.
- `GET /api/auth/get-session` retornou `200`.
- `GET /api/v1/payments/status` retornou `200`.
- `POST /api/v1/payments/subscription/intent` retornou `200` e entregou `mpPlanId`.
- Card Payment Brick renderizou e gerou `cardToken`.
- O erro antigo `column "plan_status" does not exist` foi resolvido.

**Pendente neste checkpoint:**

- `POST /api/v1/payments/subscription/create` retornou `502`.
- O browser exibiu uma página HTML de `502 Bad Gateway` do Cloudflare em vez do JSON de erro do backend.
- O journal de performance registrou apenas `statusCode=502`, sem o corpo `details` retornado pelo Mercado Pago.

**Correção de observabilidade adicionada:**

- `apps/server/src/routes/payments.ts` agora registra no journal `Mercado Pago subscription create failed` com `status` e `details` quando o erro vier da API do Mercado Pago.
- Também registra `Mercado Pago subscription create returned no preapproval id` quando a chamada retorna um corpo válido, mas sem `id`, que é o caso que gera `missing_preapproval_id`.
- Após o primeiro deploy com observabilidade, foi identificado que o `catch` detalhado estava no endpoint de processamento Lifetime, não no endpoint mensal. A rota `/subscription/create` foi corrigida e também passa a emitir uma linha `console.error` JSON com `source: "payments"` para facilitar busca no `journalctl`.
- `scripts/deploy.sh` agora tenta o health check por até 20 segundos depois do restart, evitando falha falsa quando o Node ainda está subindo.
- O journal de produção capturou o erro real do Mercado Pago em 2026-05-01 01:39 UTC: `status=404`, `message="Card token service not found"`.
- A documentação oficial de assinaturas com pagamento autorizado no Brasil mostra o header `X-scope: stage` para requisições de teste com Access Token `TEST-*`. O cliente Mercado Pago passou a enviar esse header automaticamente quando `MP_ACCESS_TOKEN` começa com `TEST-`.
- O log de erro de pagamento agora inclui `credentialMode` (`test`, `production`, `missing` ou `unknown`) sem expor credenciais. Isso ajuda a confirmar se o ambiente está usando credenciais sandbox ou produção.
- Novo teste em produção em 2026-05-01 01:43 UTC confirmou `credentialMode:"test"`, mas o Mercado Pago respondeu `503` sem corpo no fluxo autorizado com `card_token_id`. Decisão pragmática: trocar o mensal para assinatura pendente com `init_point`, fluxo oficial em que o usuário conclui o pagamento no checkout hospedado do Mercado Pago.
- Implementado: o frontend mensal deixa de renderizar CardPayment Brick; chama `/payments/subscription/create`, recebe `checkoutUrl` e redireciona. Lifetime continua usando CardPayment Brick + Order API.

**Próximo passo naquele momento, antes de ser descartado pelo 13.9:**

1. Rodar `sudo COPA_SKIP_MIGRATIONS=1 npm run deploy`.
2. Repetir o teste mensal.
3. Ler o journal no horário da tentativa com `-l` e procurar `source":"payments"` ou `Mercado Pago subscription create failed`.
4. Confirmar que o clique no mensal redireciona para o `init_point` do Mercado Pago.
5. Concluir a assinatura no checkout hospedado e verificar se o app recebe webhook/retorno suficiente para ativar Premium; se não receber, usar `GET /preapproval/{id}` no retorno ou polling de status.

**Nota operacional:** em 2026-05-01 o deploy parou em `drizzle-kit migrate` antes do restart, então o binário novo não entrou em produção. Como o schema já foi reparado com `npm run db:repair:payments`, o deploy script passou a aceitar `COPA_SKIP_MIGRATIONS=1` para permitir build + restart quando a migration estiver travada pelo journal do Drizzle.

### 13.9 Checkpoint 2026-05-01 — Brick Mensal Restaurado e Fallback Sandbox

**Status:** o fluxo mensal voltou para Card Payment Brick dentro do CopaTracker. O Premium ativou no app em sandbox, mas por fallback local controlado, porque o Mercado Pago continuou retornando `503` no `/preapproval`.

**O que mudou depois do checkpoint anterior:**

- O redirecionamento para checkout hospedado do Mercado Pago foi descartado para o mensal neste momento.
- Motivo: o usuario chegou ao Mercado Pago, mas não conseguiu finalizar porque a tela exigia selecionar/adicionar cartão da conta e não permitiu concluir com o cartão de teste.
- O frontend mensal voltou a renderizar Card Payment Brick e enviar `cardToken` para `POST /api/v1/payments/subscription/create`.
- O backend tenta criar assinatura autorizada via `/preapproval`.
- Em sandbox (`MP_ACCESS_TOKEN` começando com `TEST-*`), o backend omite `preapproval_plan_id` no create autorizado e usa `authorized_without_plan`, porque o teste com plano associado também vinha falhando.
- O backend envia `X-scope: stage` automaticamente no `/preapproval` quando a credencial é `TEST-*`.
- Foi adicionada a variavel `MP_TEST_PAYER_EMAIL`; em sandbox ela substitui o e-mail do usuario/app no payload enviado ao Mercado Pago.
- O e-mail teste usado precisa ter formato de e-mail. O User ID do comprador teste não mostra e-mail no painel, então foi usado o formato operacional `test_user+3371119014@testuser.com`.

**Resultado observado:**

- Logs passaram a mostrar:
  - `credentialMode:"test"`
  - `subscriptionMode:"authorized_without_plan"`
  - `hasCardToken:true`
  - `hasPlanId:true`
  - `hasPayerEmail:true`
  - `payerEmailMode:"configured_test_user"`
  - `payerEmailDomain:"testuser.com"`
- Mesmo assim, Mercado Pago sandbox respondeu `503` com `details:null`.
- Como isso é falha do sandbox no endpoint de assinatura, o backend ativou o fallback local.
- O fallback criou assinatura mensal local ativa, criou pagamento aprovado local, gravou `sandboxFallback:true` em `raw_mp_response` e atualizou `user.plan_status='premium'`.
- O usuario confirmou visualmente que a assinatura ativou Premium no app.

**Importante para produção:**

- Esse fallback só roda em credenciais `TEST-*`.
- Com credencial de produção `APP_USR-*`, se o Mercado Pago retornar erro, o backend deve retornar erro e não liberar Premium.
- Portanto, o sucesso atual prova que o app consegue liberar Premium e persistir a assinatura local, mas não prova que a recorrência real do Mercado Pago está funcionando.

**Arquivos tocados nesse ciclo:**

- `apps/server/src/routes/payments.ts`: logs de criação mensal, uso de `MP_TEST_PAYER_EMAIL`, modo sandbox autorizado sem plano, fallback sandbox.
- `apps/server/src/lib/mercadopago.ts`: `X-scope: stage`, `start_date`/`end_date`, `status:"authorized"` no `/preapproval`.
- `apps/server/src/lib/env.ts`: `MP_TEST_PAYER_EMAIL`.
- `apps/web/src/routes/premium.tsx`: mensal usando Card Payment Brick novamente.
- `apps/web/src/lib/api.ts`: payload de assinatura com `payerEmail`.
- `apps/web/src/main.tsx` e `apps/web/public/sw.js`: remoção/desativação do Service Worker antigo para resolver tela preta por chunks 404.

**Proximos passos reais:**

1. Conferir no banco a assinatura que foi criada pelo fallback:

```sql
select id, user_id, plan_id, mp_preapproval_id, status, current_period_start, current_period_end, paid_at
from subscriptions
order by id desc
limit 5;

select id, user_id, plan_id, mp_preapproval_id, status, amount_cents, raw_mp_response, paid_at
from payments
order by id desc
limit 5;

select id, email, plan_status, plan_expires_at, subscription_id
from "user"
order by updated_at desc
limit 5;
```

2. Testar Lifetime sandbox com cartão aprovado e rejeitado.
3. Implementar paywalls backend antes de considerar pagamento pronto.
4. Validar webhook/notificação real do Mercado Pago, incluindo a pendência de `notification_url` para Assinaturas no Brasil.
5. Só depois trocar para credenciais de produção e fazer teste real.

### 13.10 Checkpoint 2026-05-01 — Fallback Sandbox Removido e Erro Real Confirmado

**Contexto:**

- O fallback sandbox de 503 foi removido de `apps/server/src/routes/payments.ts`.
- O usuário `cristian3300@gmail.com` foi resetado para Free no banco de produção via SQL direto no Neon.
- Deploy foi feito com `sudo COPA_SKIP_MIGRATIONS=1 npm run deploy`.

**O que foi feito:**

1. **Remoção do fallback:** O bloco `if (env.MP_ACCESS_TOKEN.startsWith('TEST-') && error instanceof MercadoPagoApiError && error.status === 503 ...)` foi removido do catch de `/subscription/create`. A função `activateSandboxSubscriptionFallback` também foi removida.
2. **Reset do usuário:**
   ```sql
   update "user" set plan_status = 'free', plan_expires_at = null, subscription_id = null ...
   update subscriptions set status = 'cancelled' ... where user_id = ... and status = 'active';
   ```
3. **Build passou:** `npm run build --workspace=apps/server` sem erros.

**Resultado observado no teste real:**

- `POST /api/v1/payments/subscription/create` retornou `502` para o frontend.
- Logs do systemd confirmaram:
  - `credentialMode:"test"`
  - `subscriptionMode:"authorized_without_plan"`
  - `hasCardToken:true`
  - `payerEmailMode:"configured_test_user"`
  - `payerEmailDomain:"testuser.com"`
  - `status:503`, `details:null`
- **Premium NÃO foi ativado** — o fallback foi removido com sucesso.

**Pesquisa e descoberta:**

- [Discussion #346 do sdk-nodejs](https://github.com/mercadopago/sdk-nodejs/discussions/346) reporta exatamente o mesmo erro `404 "Card token service not found"` ao usar `PreApproval.create` com `card_token_id`.
- A resposta marcada como solução: **"The error occurs because of using a test card."**
- Isso confirma que o sandbox de Assinaturas Recorrentes (`/preapproval`) do Mercado Pago **não aceita cartões de teste** no Brasil.
- O `X-scope: stage` apenas mudou o erro de `404` para `503`, mas não resolveu a limitação fundamental.

**Conclusão:**

- O sandbox de assinaturas mensais com `card_token_id` **não funciona** no Mercado Pago Brasil.
- Não adianta continuar tentando no sandbox.
- A única forma de validar a assinatura mensal é com **credenciais de produção (`APP_USR-*`) e cartão real**.

**Arquivos tocados nesse ciclo:**

- `apps/server/src/routes/payments.ts`: remoção do fallback sandbox e da função `activateSandboxSubscriptionFallback`.

**Próximos passos reais (prioridade):**

1. **Testar Lifetime sandbox** com cartão de teste aprovado e rejeitado (Order API é produto diferente; pode funcionar).
2. **Implementar paywalls backend** antes de trocar para produção:
   - Bloquear criação do 2º álbum para Free.
   - Bloquear figurinha #326+ em álbum Free.
   - Bloquear >2 membros em álbum Free.
   - Bloquear features Premium no backend.
3. **Validar webhook** com evento real do Mercado Pago (pode ser testado com pagamento de produção).
4. **Só depois de paywalls fechados**: trocar para `APP_USR-*` e testar assinatura mensal com cartão real de baixo valor (R$ 4,90).
5. Se assinatura real falhar, coletar logs `credentialMode:"production"` e decidir entre abrir chamado no Mercado Pago ou mudar mensal para **passe mensal não recorrente via Order API**.

### 13.11 Checkpoint 2026-05-01 — Correções P0 Implementadas

**Contexto:**

Após análise cruzada com outra IA e pesquisa na documentação oficial do Mercado Pago, foram identificados e corrigidos problemas críticos (P0) antes de produção real.

**O que foi feito:**

1. **Sanitização de token de cartão (PCI/security):**
   - Criada função `sanitizeMpResponse()` em `apps/server/src/lib/payments.ts` que remove/replace `token` de `payment_method` em respostas do MP.
   - Aplicada em: `raw_mp_response` do banco, logs do systemd, respostas de erro 502 para o frontend.
   - O token de cartão (`card_token_id`) não mais vaza em logs, banco ou respostas HTTP.

2. **`notification_url` nos payloads:**
   - Adicionada função `getNotificationUrl()` em `mercadopago.ts`.
   - Incluída em `createMercadoPagoOrder` (Lifetime), `createPreapproval` e `createPendingPreapproval` (Mensal).
   - Garante que o MP envie webhooks mesmo se a configuração no painel falhar.

3. **Regra de entitlement (cancelamento respeita `currentPeriodEnd`):**
   - Webhook `updateFromPreapprovalResource`: quando assinatura é cancelada, atualiza `users.planStatus = 'premium'` e `planExpiresAt = currentPeriodEnd` (modelo Netflix/Spotify).
   - Endpoint `/payments/status`: se não há subscription `active`, verifica `isUserPremium(planStatus, planExpiresAt)` e retorna Premium até o fim do período.
   - Função `isUserPremium()` adicionada em `lib/payments.ts`.

4. **Paywalls backend:**
   - `POST /albums`: Free só cria 1 álbum. Bloqueia 2º com `403 { error: 'premium_required', limit: 'max_albums' }`.
   - `POST /albums/join` e `POST /albums/:id/invite`: álbum `isLimited` só aceita 2 membros. Bloqueia com `403 { error: 'premium_required', limit: 'max_members' }`.
   - `POST /albums/:id/stickers/:stickerId/increment`: álbum `isLimited` só permite 325 figurinhas ativas (`quantity >= 1`). Bloqueia 326ª com `403 { error: 'premium_required', limit: 'max_stickers' }`.
   - Álbuns criados por Free recebem `isLimited = true` automaticamente.

5. **CPF do pagador:**
   - NÃO adicionado input manual no frontend (o Card Payment Brick do Mercado Pago já coleta CPF automaticamente no Brasil).
   - Backend lê `formData.payer.identification.number` do Brick e envia no `payer.identification` da Order API e PreApproval API.
   - Schema `processPaymentSchema` atualizado para aceitar `payer.identification`.

**Arquivos tocados:**

- `apps/server/src/lib/payments.ts`: `isUserPremium`, `sanitizeMpResponse`.
- `apps/server/src/lib/mercadopago.ts`: `getNotificationUrl`, `notification_url` em todos os payloads, `payer.identification` com CPF.
- `apps/server/src/routes/payments.ts`: sanitização de logs/respostas, entitlement em `/status`, webhook de cancelamento, CPF nos schemas.
- `apps/server/src/routes/albums.ts`: paywalls de álbum e membros, `isLimited` na criação.
- `apps/server/src/routes/stickers.ts`: paywall de figurinhas.
- `apps/web/src/lib/api.ts`: removido `payerCpf` manual (Brick já coleta).
- `apps/web/src/routes/premium.tsx`: removido input manual de CPF.

**Build:**

- Backend (`tsc`): ✅ sem erros.
- Frontend (`tsc`): ✅ sem erros. Build do Vite falhou apenas por permissão `root:root` no `dist/` (corrigido no deploy com `sudo`).

### 13.12 Checkpoint — 3DS em Lifetime/Orders

**Data:** 2026-05-01

**Motivo:** após testes reais em produção com valor baixo, o pagamento Lifetime continuava falhando. A revisão do código mostrou que as correções P0 anteriores ainda não ativavam 3DS no payload da Order API. Pela documentação oficial do Mercado Pago para Checkout Transparente via Orders, quando `config.online.transaction_security` não é enviado, `validation` fica como `never`, ou seja, o Challenge 3DS não é executado. Isso aumenta a chance de rejeição `high_risk`.

**Correções aplicadas:**

- `apps/server/src/lib/mercadopago.ts`: `createMercadoPagoOrder()` agora envia:
  - `config.online.transaction_security.validation = "on_fraud_risk"`
  - `config.online.transaction_security.liability_shift = "required"`
  - Observação pós-teste real: `notification_url` foi removido de `/v1/orders`, porque a API retornou `400 unsupported_properties` com `additionalProperties '$.notification_url' not allowed`. Notificações de Orders devem ficar pela configuração de Webhooks do app/painel. `notification_url` permanece nos fluxos `/preapproval` até validação específica de Assinaturas.
- `apps/server/src/routes/payments.ts`:
  - `extractOrderSummary()` agora extrai `challengeUrl` de `transactions.payments[0].payment_method.transaction_security.url`.
  - `POST /api/v1/payments/process` retorna `requiresAction`, `paymentId` e `challengeUrl` quando a Order fica pendente de Challenge.
  - Criado `POST /api/v1/payments/refresh` para usuário autenticado reconsultar a Order no Mercado Pago pelo `mpOrderId`, atualizar `payments`, e ativar Premium se o status final vier aprovado.
  - `accepted` agora só é `true` quando o status interno é `approved`; `pending` não deve ser exibido como sucesso final.
- `apps/web/src/lib/api.ts`: adicionado `paymentsApi.refreshPayment()`, `requiresAction` e `challengeUrl` ao contrato.
- `apps/web/src/routes/premium.tsx`: quando o backend retorna `challengeUrl`, a tela renderiza iframe 3DS e um botão para verificar novamente. Também escuta `postMessage` `status === "COMPLETE"` para tentar atualizar automaticamente.

**Validação local:**

- Backend `npm run build -w apps/server`: ✅ passou.
- Frontend `npm exec -w apps/web tsc -- --noEmit`: ✅ passou.
- Frontend `npm run build -w apps/web`: falhou em Vite por `EACCES` ao remover `apps/web/dist/assets`, porque `dist` está `root:root`. Não foi erro TypeScript/código.

**Próximo teste real:**

1. Fazer deploy com `sudo COPA_SKIP_MIGRATIONS=1 npm run deploy`.
2. Testar Lifetime em produção com cartão real e valor baixo.
3. Se aparecer iframe 3DS, concluir a autenticação e clicar em "Já concluí a autenticação" se a atualização automática não ocorrer.
4. Coletar logs se ainda falhar:

```bash
journalctl -u copatracker26-server --since "30 minutes ago" --no-pager -l \
  | grep -Ei 'Mercado Pago .*failed|Mercado Pago .*request|/api/v1/payments/process|/api/v1/payments/refresh|high_risk|cc_rejected|pending_challenge|action_required|3ds'
```

**Ainda pendente:** Mensal via `/preapproval` não recebeu equivalente de 3DS, porque a documentação revisada aqui cobre Orders. Se a assinatura mensal continuar retornando `cc_rejected_high_risk`, pode ser limitação do produto/risco do PreApproval com cartão direto; alternativa pragmática a avaliar é vender "passe mensal não recorrente" via Orders até validar Assinaturas em produção.

### 13.13 Checkpoint — Lifetime aprovado em produção

**Data:** 2026-05-01

**Resultado:** ✅ Primeiro pagamento real Lifetime aprovado em produção com cartão real.

**Evidência operacional:**

- Deploy feito após remover `notification_url` de `/v1/orders`.
- `POST /api/v1/payments/process` retornou `200`.
- Mercado Pago cobrou o cartão real corretamente.
- Backend atualizou:
  - `payments.status`
  - `payments.mp_payment_id`
  - `payments.mp_order_id`
  - `payments.raw_mp_response` sanitizado
  - criou registro `subscriptions` ativo para Lifetime
  - atualizou `user.plan_status = 'premium'`
  - atualizou `user.subscription_id`
- `GET /api/v1/payments/status` retornou resposta maior após a ativação, indicando Premium reconhecido pelo backend.

**Log-chave observado:**

```text
POST /api/v1/payments/process statusCode=200
dbQueries=8
update payments ...
insert into subscriptions ...
update user set plan_status, plan_expires_at, subscription_id ...
```

**Status atualizado:**

- Lifetime via Orders API: ✅ validado em produção com cobrança real.
- Sanitização de token: ✅ sem token real nos logs colados; `raw_mp_response` passa por `sanitizeMpResponse`.
- 3DS Orders: ✅ payload aceito após remover `notification_url`; neste teste o fluxo aprovou direto, sem challenge visível.
- Mensal via PreApproval: ⚠️ ainda não testado em produção após as últimas correções.

**Próximos passos:**

1. Confirmar no painel Mercado Pago se a cobrança Lifetime aparece como aprovada/acreditada.
2. Verificar no banco os registros de `payments`, `subscriptions` e `user` para o usuário comprador.
3. Testar paywalls com usuário Free e usuário Premium.
4. Decidir se testa Mensal recorrente em produção com cartão real ou se adia e implementa alternativa de passe mensal não recorrente via Orders API.
5. Antes de voltar preço normal, conferir `plans.price_cents` no banco e restaurar os valores finais.

### 13.14 Prompt recomendado para a próxima sessão

```text
Você está no projeto /home/cristianstoe/projects/CopaTracker26. Continue a implementação de pagamentos Mercado Pago exatamente de onde parou. Leia primeiro docs/payments-plan.md, especialmente a seção "Handoff para Próxima Sessão" e os checkpoints de 2026-04-30.

Contexto: o usuário quer implementação gradual, sem achismo, usando MCP Mercado Pago como fonte principal sempre que funcionar, e documentação oficial Mercado Pago como fallback. Depois de cada checkpoint grande, pare, reporte o que foi feito, o que falta, próximos passos, e atualize docs/payments-plan.md.

Estado atual:
- Produção atual está em https://copatracker.app.
- Backend systemd: copatracker26-server.service.
- Deploy operacional: sudo COPA_SKIP_MIGRATIONS=1 npm run deploy.
- Schema/migration de pagamentos implementados e schema de produção reparado.
- Backend /api/v1/payments implementado.
- Frontend /premium implementado com @mercadopago/sdk-react e CardPayment.
- Mensal usa Card Payment Brick, não checkout hospedado.
- **Fallback sandbox de 503 foi removido.** O backend agora retorna erro 502 para o frontend quando o Mercado Pago sandbox falha.
- **O erro 503 no /preapproval com card_token_id foi confirmado como limitação conhecida do sandbox de Assinaturas do Mercado Pago Brasil** (não aceita cartões de teste no endpoint /preapproval).
- O usuário cristian3300@gmail.com foi resetado para Free no banco de produção.
- Service Worker antigo causou tela preta por chunks 404; app agora remove SW/caches no boot.
- Não exponha Access Token ou segredos nas respostas.

Arquivos principais:
- docs/payments-plan.md
- apps/server/src/routes/payments.ts
- apps/server/src/lib/mercadopago.ts
- apps/server/src/lib/payments.ts
- apps/server/src/db/schema.ts
- apps/server/migrations/0001_watery_white_queen.sql
- apps/web/src/routes/premium.tsx
- apps/web/src/components/payment-brick.tsx
- apps/web/src/lib/api.ts
- apps/web/src/App.tsx
- apps/web/src/routes/albums/list.tsx

O que fazer agora:
1. Não recomece do zero.
2. Leia a seção 0 "Estado Atual Real — 2026-05-01" deste documento e os checkpoints 13.10 e 13.11.
3. Faça deploy com `sudo COPA_SKIP_MIGRATIONS=1 npm run deploy`.
4. Teste os paywalls: crie 1 álbum como Free, tente criar 2º (deve bloquear). Tente adicionar figurinha #326 (deve bloquear). Tente convidar 3º membro (deve bloquear).
5. Teste Lifetime em produção com valor baixo (R$ 0,10 ou R$ 1,00) e cartão real.
6. Teste Mensal em produção com valor baixo e cartão real.
7. Colete logs reais do systemd e verifique se token de cartão NÃO aparece nos logs.
8. Valide webhook com evento real do Mercado Pago.
9. Se pagamento real falhar com `high_risk`, tentar com CPF preenchido no Brick e verificar se melhora.
10. Atualize docs/payments-plan.md a cada checkpoint.

Riscos:
- MCP search_documentation pode falhar com erro Lucene read past EOF. Use outras ferramentas MCP quando funcionarem e docs oficiais via web como fallback.
- Não exponha Access Token.
- Não reverta arquivos não relacionados; o repo está sujo e há arquivos untracked importantes.
- Cartões de teste NÃO funcionam com credenciais APP_USR-*. Use cartão real para teste em produção.
- Webhook real ainda não foi testado.
```

### 13.15 Checkpoint — 2026-05-01 UI Premium e paywall UX

Status: implementado localmente, aguardando deploy.

Arquivos alterados:
- `apps/web/src/routes/premium.tsx`
- `apps/web/src/lib/api.ts`
- `apps/web/src/routes/albums/create.tsx`
- `apps/web/src/routes/albums/join.tsx`
- `apps/web/src/routes/albums/members.tsx`
- `apps/web/src/routes/dashboard.tsx`
- `apps/web/src/routes/checklist.tsx`
- `apps/web/src/routes/missing.tsx`
- `apps/web/src/routes/owned.tsx`

Mudancas:
- `/premium` foi redesenhada com layout mobile-first, cards de planos mais claros e area de checkout mais contida.
- Quando `/api/v1/payments/status` retorna `isPremium=true`, a tela nao cria nova intent, nao monta Brick e mostra um painel de Premium ativo.
- Lifetime ativo mostra acesso permanente e oculta qualquer acao de nova compra.
- Mensal ativo mostra estado ativo e mantem acao de cancelamento.
- Pagamento aprovado dispara toast de confirmacao e modal celebratorio com particulas.
- Resultado aprovado fecha o checkout para evitar cobranca duplicada.
- Mensagens de paywall do backend agora aparecem no frontend usando `data.message` antes de `data.error`.

Paywalls verificados em codigo:
- Free cria no maximo 1 album como owner: `apps/server/src/routes/albums.ts`.
- Album limitado bloqueia convite/entrada quando chega a 2 membros: `apps/server/src/routes/albums.ts`.
- Album limitado bloqueia nova figurinha ativa a partir da 326a: `apps/server/src/routes/stickers.ts`.

Validacao local:
- `npm exec -w apps/web tsc -- --noEmit`: OK.
- `npm exec -w apps/web vite -- build --outDir /tmp/copa-web-dist --emptyOutDir`: OK.
- `npm run build -w apps/server`: OK.
- `npm run build -w apps/web` no `dist` real ainda falha por permissao em `apps/web/dist/assets` quando executado sem `sudo`, porque o diretorio foi criado por root em deploy anterior.

Proximos testes reais:
1. Deploy com `sudo COPA_SKIP_MIGRATIONS=1 npm run deploy`.
2. Entrar com usuario Lifetime ativo e confirmar que `/premium` nao exibe Brick.
3. Resetar usuario Free de teste, abrir `/premium` no mobile e confirmar que os planos/checkout ficam legiveis.
4. Tentar criar 2o album Free e confirmar mensagem de paywall.
5. Tentar gerar convite em album Free com 2 membros e confirmar mensagem de paywall.
6. Tentar adicionar a 326a figurinha ativa em album Free e confirmar mensagem de paywall.

### 13.16 Checkpoint — 2026-05-01 Deploy sem `COPA_SKIP_MIGRATIONS`

Problema observado:
- `sudo npm run deploy` rodava `drizzle-kit migrate` sempre.
- O banco remoto Neon ja tinha o schema de pagamentos aplicado/reparado, mas o ledger de migrations do Drizzle ficou inconsistente por causa das correcoes manuais/idempotentes.
- Resultado: Drizzle tentava aplicar migrations antigas e saia com erro, exigindo `COPA_SKIP_MIGRATIONS=1`.

Mudanca:
- `scripts/deploy.sh` agora usa `COPA_MIGRATIONS_MODE=auto` por padrao.
- Em banco local, continua rodando migrations normalmente.
- Em banco remoto, antes de migrar, roda `npm run db:check-schema`.
- Se o schema necessario de pagamentos/paywalls ja existir, o deploy pula migrations automaticamente.
- Se faltar coluna/tabela necessaria, o deploy tenta rodar `drizzle-kit migrate`.

Comandos:
- Deploy normal: `sudo npm run deploy`.
- Forcar migrations: `sudo COPA_MIGRATIONS_MODE=run npm run deploy`.
- Pular explicitamente: `sudo COPA_MIGRATIONS_MODE=skip npm run deploy` ou `sudo COPA_SKIP_MIGRATIONS=1 npm run deploy`.

Validacao local:
- `bash -n scripts/deploy.sh`: OK.
- `npx tsc --noEmit --module NodeNext --moduleResolution NodeNext --target ES2022 --skipLibCheck scripts/check-deploy-schema.ts`: OK.
- `npm run build -w apps/server`: OK.
- `npm exec -w apps/web tsc -- --noEmit`: OK.
- Correcao posterior: a condicao do modo `auto` precisa chamar `uses_local_postgres` fora de `[[ ... ]]`; caso contrario o Bash trata o nome da funcao como string e cai no bloco antigo de migrations.

---

## 14. Anexos

### 14.1 Estrutura de Pastas (novos arquivos)

```
apps/server/src/
  routes/
    payments.ts          # Endpoints de pagamento
  plugins/
    premium.ts           # Middleware requirePremium
  lib/
    mercadopago.ts       # Cliente MP configurado
    payments.ts          # Helpers de processamento

apps/web/src/
  routes/
    premium.tsx          # Tela de upsell/assinatura
  components/
    payment-brick.tsx    # Componente do Brick
    paywall-modal.tsx    # Modal de bloqueio
    premium-badge.tsx    # Badge no header
  hooks/
    use-plan-limits.ts   # Hook de verificação de limites
```

### 14.2 Variáveis de Ambiente

```env
# Mercado Pago
MP_PUBLIC_KEY=APP_USR-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
MP_ACCESS_TOKEN=APP_USR-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
MP_WEBHOOK_SECRET=          # secret exibido na configuração de Webhooks do app MP

# Plano padrão (para seed)
MP_PLAN_MONTHLY_ID=         # preapproval_plan_id criado no MP (opcional, pode criar via API)
MP_BACK_URL=https://copa.shbz.qzz.io  # URL pública HTTPS usada em preapproval_plan/preapproval
```

### 14.3 Decisões Registradas

| ID | Decisão | Status |
|----|---------|--------|
| P1 | Usar Order API para Lifetime (pagamento único) | Confirmado |
| P2 | Usar PreApprovalPlan/PreApproval para Mensal | Confirmado |
| P3 | Free = 1 álbum, 325 figurinhas | Confirmado |
| P4 | Preços: R$4,90/mês e R$30,00 lifetime | Confirmado |
| P5 | Não permitir parcelamento (maxInstallments: 1) | Confirmado |
| P6 | Assinatura mensal só aceita cartão (não Pix/boleto) | Confirmado |
| P7 | Webhook validado por assinatura e por consulta idempotente à API do MP | Confirmado |
| P8 | Campo users.plan_status denormalizado para queries rápidas | Confirmado |
| P9 | Wallet/Conta MP, Apple Pay e Google Pay ficam fora da primeira implementação | Confirmado |
| P10 | Order API exige `X-Idempotency-Key` em criação/processamento | Confirmado |
| P11 | Brick é UI/tokenização; cobrança real sempre acontece no backend | Confirmado |
| P12 | Assinaturas exigem `MP_BACK_URL` público HTTPS; `localhost` não é aceito pelo Mercado Pago | Confirmado |
| P13 | Fallback sandbox de 503 foi removido; erro 503 é limitação de plataforma, não bug nosso | Confirmado |
| P14 | Sandbox de Assinaturas MP Brasil não aceita cartões de teste no `/preapproval`; validação real só com produção | Confirmado |

---

*Documento criado em: 30/04/2026*
*Última atualização: 01/05/2026*
*Responsável: CopaTracker26 Dev Team*
