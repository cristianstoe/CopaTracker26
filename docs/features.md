# CopaTracker26 — Especificação de Produto

## 1. Visão Geral do Produto

O **CopaTracker26** é um webapp mobile-first, self-hosted, para tracking compartilhado do álbum Panini FIFA World Cup 2026.

A proposta central é permitir que múltiplas pessoas gerenciem juntas o mesmo álbum de figurinhas, visualizando progresso, atualizando quantidades e registrando histórico de alterações — tudo em tempo próprio, sem depender de serviços de terceiros para autenticação ou hospedagem de dados.

### 1.1. Público-Alvo Inicial
- Cristian e seu irmão (2 usuários iniciais).
- Arquitetura pensada para suportar expansão para mais membros no futuro.

### 1.2. Diferencial
A entidade central não é o usuário isolado, mas o **Álbum Compartilhado**. O inventário pertence ao álbum, não a uma pessoa. Qualquer membro autorizado pode alterar quantidades, e todas as mudanças são rastreáveis.

---

## 2. Entidade Central: O Álbum Compartilhado

O modelo mental do produto é:

```
Usuário
  → participa de um Álbum Compartilhado
    → o Álbum tem uma Coleção (ex: Copa 2026)
      → a Coleção tem Figurinhas
        → cada Figurinha tem uma Quantidade dentro daquele Álbum
          → qualquer membro autorizado pode alterar a quantidade
            → alterações geram histórico
```

### Exemplo Prático
- **Álbum:** "Copa 2026 - Cristian e Irmão"
- **Membros:**
  - Cristian: admin
  - Irmão: editor
- **Figurinha:** BRA18 - Vinícius Jr.
- **Quantidade no álbum:** 3
  - 1 figurinha conta como obtida/colada.
  - 2 figurinhas extras são repetidas.

---

## 3. Fonte da Verdade da Checklist

### 3.1. Fonte Operacional
A fonte inicial para importação da lista de figurinhas será o site **LastSticker**:
- URL: https://www.laststicker.com/cards/panini_world_cup_2026/

### 3.2. Estratégia de Importação
O app **NÃO depende do LastSticker em runtime**. A lógica correta é:

1. Criar um script de importação (`scripts/import-laststicker.ts`).
2. O script lê/parseia o HTML da página do LastSticker.
3. Extrai os dados necessários (código, nome, seção, tipo, ordem).
4. Normaliza os dados (limpa espaços, padroniza seções, valida códigos).
5. Filtra apenas as categorias aceitas.
6. Gera uma seed local (arquivo JSON ou insert direto no banco).
7. O app usa o banco local SQLite como única fonte de verdade em runtime.

### 3.3. Restrições de Conteúdo
- **NÃO usar imagens das figurinhas.**
- **NÃO baixar imagens.**
- **NÃO exibir fotos oficiais.**
- Apenas dados textuais: código, nome/título, seção, tipo, ordem e grupo.

---

## 4. Total da Coleção: Álbum Principal (980) vs Extras Opcionais

O LastSticker lista aproximadamente 1175 itens porque inclui múltiplas seções Coca-Cola de diferentes localidades e extras regionais.

Para o CopaTracker26, existem **dois escopos distintos**:

1. **Álbum Principal (MAIN_ALBUM)**: exatamente **980 figurinhas** — este é o núcleo obrigatório do álbum Panini FIFA World Cup 2026.
2. **Extras Opcionais (OPTIONAL_EXTRA)**: figurinhas extras/promocionais rastreáveis, mas **fora da contagem principal** e do percentual de progresso.

### 4.1. Composição do Álbum Principal (980)

Com base nos dados reais do LastSticker:

| Tipo | Quantidade | Observação |
|------|-----------|------------|
| Base (`type = "-"`) | 912 | Figurinhas padrão do álbum |
| Foil (`type = "foil"`) | 68 | Emblemas, histórico, hosts, logo Panini |
| **Total MAIN_ALBUM** | **980** | **Regra obrigatória e imutável** |

> **Regra de Ouro:** O importador deve produzir exatamente **980 stickers** classificados como `MAIN_ALBUM`. Se `MAIN_ALBUM !== 980`, o comando deve encerrar com erro e salvar um relatório de auditoria para revisão manual.

**Não é aceitável:**
- Aceitar mais ou menos silenciosamente.
- Arredondar, aproximar ou ignorar a divergência.
- Commitar uma seed sem validação do total de MAIN_ALBUM.
- Incluir extras opcionais (Coca-Cola LA, Extra/Base) na contagem dos 980.

### 4.2. Relatório de Auditoria da Importação

O script deve gerar um arquivo de relatório (ex: `import-report-YYYYMMDD-HHMMSS.json`) contendo:

- **total_bruto**: total de itens encontrados no LastSticker antes de qualquer filtro.
- **total_main_album**: total classificado como `MAIN_ALBUM` (deve ser 980).
- **total_optional_extra**: total classificado como `OPTIONAL_EXTRA`.
- **total_excluded**: total classificado como `EXCLUDED`.
- **total_needs_manual_review**: total classificado como `NEEDS_MANUAL_REVIEW`.
- **categorias_incluidas_main**: lista de seções/categorias que entraram em MAIN_ALBUM.
- **categorias_opcionais**: lista de seções/categorias que entraram em OPTIONAL_EXTRA.
- **categorias_excluidas**: lista de seções/categorias que foram descartadas.
- **itens_suspeitos**: itens com código duplicado, título vazio, ou seção não reconhecida.
- **itens_descartados**: lista completa do que foi removido, com código, título e motivo do descarte.
- **erro_final**: mensagem explícita indicando a divergência, se houver.

O script deve retornar código de saída diferente de zero (`process.exit(1)`) se:
- `MAIN_ALBUM !== 980`
- Houver qualquer item `NEEDS_MANUAL_REVIEW`

### 4.3. Regra de Escopo por Categoria

| Seção/Categoria | Escopo | Decisão | Justificativa |
|----------------|--------|---------|---------------|
| Base (`type = "-"`) | MAIN_ALBUM | **Incluir** | Núcleo da coleção — 912 stickers |
| Foil (`type = "foil"`) | MAIN_ALBUM | **Incluir** | Parte oficial do álbum — 68 stickers |
| Coca Cola / Latin America | OPTIONAL_EXTRA | **Incluir como extra** | Válida para rastreamento, mas fora dos 980 |
| Coca Cola / Serbia | EXCLUDED | **Excluir** | Fora do escopo regional |
| Coca Cola / Spain | EXCLUDED | **Excluir** | Fora do escopo regional |
| Coca Cola / USA Canada | EXCLUDED | **Excluir** | Fora do escopo regional |
| Extra / Base | Ver regra abaixo | **Não entra no automático** | Requer validação objetiva item a item |

**Regra da Coca-Cola:**
- O app deve rastrear **"Coca Cola / Latin America"** como extra opcional.
- Todas as outras variações regionais (Serbia, Spain, USA Canada, ou qualquer outra) devem ser **explicitamente excluídas**.
- Coca-Cola LA **nunca entra** na contagem dos 980 nem no percentual de progresso principal.

### 4.4. Tratamento Objetivo de "Extra / Base"

A categoria "Extra / Base" do LastSticker **não pode ser aceita automaticamente** no álbum principal. Ela deve passar por validação objetiva item a item.

O script deve:
1. Listar separadamente todos os itens "Extra / Base" encontrados.
2. Classificar cada um com um dos seguintes status:
   - `MAIN_ALBUM`: item confirmado como parte dos 980 oficiais (improvável, mas possível em caso de reedição).
   - `OPTIONAL_EXTRA`: item identificado como extra promocional rastreável.
   - `EXCLUDED`: item identificado como extra fora de qualquer escopo válido.
   - `NEEDS_MANUAL_REVIEW`: item cuja classificação não pode ser determinada automaticamente.
3. **Falhar** se houver qualquer item "Extra / Base" com status `NEEDS_MANUAL_REVIEW`.
4. Incluir na seed apenas os classificados como `MAIN_ALBUM` ou `OPTIONAL_EXTRA`.

A regra de ouro continua valendo: o total de `MAIN_ALBUM` deve ser **exatamente 980**, independentemente de quantos `OPTIONAL_EXTRA` existam.

### 4.5. Estratégia de Classificação

Cada figurinha importada do LastSticker será classificada com:

- `collection_scope`: `MAIN_ALBUM`, `OPTIONAL_EXTRA`, `EXCLUDED`, ou `NEEDS_MANUAL_REVIEW`
- `is_base_album`: faz parte do núcleo de 980?
- `is_promo`: é promocional (Coca-Cola, etc)?
- `is_foil`: é foil especial?
- `source_section`: nome exato da seção no LastSticker

O script de importação deve:
1. Mapear todas as seções do LastSticker.
2. Classificar cada figurinha conforme a tabela de escopo.
3. Contar apenas itens com `collection_scope = MAIN_ALBUM`.
4. Validar que `MAIN_ALBUM === 980`.
5. Validar que não há itens `NEEDS_MANUAL_REVIEW`.
6. Se houver divergência, logar para análise manual antes de commitar a seed.

---

## 5. Regras de Negócio de Quantidade/Status

O status da figurinha é **sempre derivado da quantidade**. Não existem campos manuais como `is_missing`, `is_owned` ou `is_duplicate`.

### 5.1. Tabela de Estados

| Quantidade | Faltando | Obtida | Repetidas |
|-----------|----------|--------|-----------|
| 0 | Sim | Não | 0 |
| 1 | Não | Sim | 0 |
| >= 2 | Não | Sim | `quantity - 1` |

### 5.2. Fórmulas
```
duplicates = max(quantity - 1, 0)
is_missing = (quantity == 0)
is_owned   = (quantity >= 1)
```

### 5.3. Exemplos
- **Quantidade 0:** faltando, não obtida, 0 repetidas.
- **Quantidade 1:** não faltando, obtida, 0 repetidas.
- **Quantidade 4:** não faltando, obtida, 3 repetidas.

### 5.4. Benefício
Essa modelagem evita inconsistências de estado. Não é possível ter `is_owned = false` e `quantity = 3` simultaneamente.

---

## 6. MVP Obrigatório vs Pós-MVP

### 6.1. MVP Obrigatório

O MVP é o conjunto mínimo de funcionalidades que permite Cristian e o irmão começarem a usar o app imediatamente. Tudo abaixo é obrigatório para a primeira versão funcional:

- Mobile-first, layout otimizado para celular.
- Login simples com usuário/senha e sessão segura.
- Criação de álbum compartilhado.
- Convite/código de entrada no álbum.
- Checklist importada do LastSticker e validada com regra dos 980.
- SQLite como banco único.
- Quantidade por figurinha no álbum compartilhado.
- Lista geral de figurinhas (checklist completa).
- Busca por código e nome.
- Filtros básicos por seção, time, tipo e status.
- Tela "O que está colado no álbum" (quantity >= 1).
- Tela de faltantes (quantity = 0).
- Tela de repetidas (quantity >= 2).
- Progresso geral do álbum (percentual e contagens).
- Progresso por seção/grupo.
- Histórico básico de alterações (quem mudou o quê e quando).
- Exportação de texto para WhatsApp (copiar para área de transferência).
- Backup simples do arquivo SQLite.
- Deploy self-hosted com Caddy e Cloudflare Tunnel.

> **Nota sobre realtime:** Para dois usuários, refresh manual ou refetch após alterações já é suficiente inicialmente. Realtime via WebSocket não é obrigatório no MVP.

### 6.2. Pós-MVP (Features Bonitas)

Funcionalidades desejáveis, mas que não bloqueiam o uso inicial. Podem ser implementadas após o MVP estar estável:

- PWA completo com cache e offline sync.
- Scanner/OCR de códigos via câmera.
- Exibição de imagens das figurinhas (se legalmente viável no futuro).
- Realtime com WebSocket (atualizações instantâneas entre usuários).
- Push notifications.
- Múltiplos álbuns públicos ou comunidade aberta.
- Marketplace/trocas entre desconhecidos.
- Rankings ou gamificação.
- Modo dark avançado com tema customizável.
- Animações complexas e micro-interactions elaboradas.
- Importação automática recorrente do LastSticker.
- Aplicativo nativo (iOS/Android).
- Permissões avançadas (viewer role, moderação).
- Integração com login social (Google, etc).
- Troca inteligente entre dois álbuns internos (sugestão de troca equilibrada).
- Filtros avançados no histórico (por usuário, por figurinha, por período).

---

## 7. Features do MVP — Especificação e Critérios de Aceite

### 7.1. Autenticação Simples

Como o app é self-hosted, não utiliza Supabase, Auth0, Firebase ou serviços de auth de terceiros.

**Requisitos:**
- Cadastro com nome, e-mail/username e senha.
- Login e logout.
- Sessão persistente (cookie httpOnly).
- Hash seguro de senha (bcrypt/argon2).
- Proteção de rotas autenticadas.
- Usuário admin inicial (primeiro cadastro ou definido via env).
- Possibilidade de convidar outro usuário para um álbum.

**Abordagem sugerida:**
- SQLite para tabela de usuários.
- Senha com hash seguro (bcrypt).
- Sessão via cookie httpOnly + secure (em produção).
- Segredo de sessão via variável de ambiente.
- Proteção CSRF para endpoints de escrita.

**Critérios de Aceite:**
- Dado que um visitante acessa a tela de cadastro, quando ele preenche nome, email e senha e confirma, então um novo usuário é criado no banco com senha hasheada.
- Dado que um usuário cadastrado acessa a tela de login, quando ele informa email e senha corretos, então um cookie de sessão httpOnly é definido e ele é redirecionado para o app.
- Dado que um usuário não autenticado tenta acessar uma rota protegida, quando a requisição chega ao servidor, então o servidor deve retornar 401/403 e redirecionar para login.
- Dado que um usuário clica em logout, quando a ação é processada, então o cookie de sessão é invalidado e o usuário é deslogado.

---

### 7.2. Álbuns Compartilhados

Feature central do produto.

**Funcionalidades:**
- Criar um álbum compartilhado.
- Dar nome ao álbum.
- Escolher a coleção (inicialmente apenas Copa 2026).
- Gerar convite/código para outra pessoa entrar.
- Visualizar membros do álbum.
- Remover membro (se for admin).
- Definir papéis simples.

**Papéis Iniciais:**
| Papel | Permissões |
|-------|-----------|
| admin | Gerencia membros, configurações e convites. Pode editar quantidades. |
| editor | Pode marcar figurinhas, visualizar tudo. Não gerencia membros. |
| viewer | *(Pós-MVP)* Apenas leitura. |

Para o MVP, **admin** e **editor** são suficientes.

**Critérios de Aceite:**
- Dado que um usuário autenticado acessa a tela de criação de álbum, quando ele informa um nome e confirma, então um novo álbum é criado e ele é definido como admin.
- Dado que um admin acessa as configurações do álbum, quando ele gera um código de convite, então um código alfanumérico único é criado e pode ser compartilhado.
- Dado que um usuário recebe um código de convite válido, quando ele o utiliza, então ele é adicionado como membro editor do álbum.
- Dado que um admin visualiza a lista de membros, quando ele remove um editor, então o membro perde o acesso ao álbum imediatamente.
- Dado que um editor tenta gerar um convite, quando a requisição chega ao servidor, então o servidor deve retornar 403 (proibido).

---

### 7.3. Importação da Checklist LastSticker

Será criado um script de importação (`scripts/import-laststicker.ts`).

**Responsabilidades do script:**
- Buscar ou ler HTML da página do LastSticker.
- Extrair lista completa de figurinhas.
- Capturar: código, título, seção, tipo e ordem.
- Normalizar nomes de seções (trim, lowercase consistente).
- Filtrar apenas categorias aceitas.
- Incluir somente **Coca Cola / Latin America**.
- Excluir: Coca Cola / Serbia, Coca Cola / Spain, Coca Cola / USA Canada, e qualquer outra variação regional de Coca-Cola.
- Garantir total esperado de **980 figurinhas**.
- Gerar arquivo seed JSON ou insert direto no banco.
- Permitir reimportação controlada (comparar versões).
- Registrar versão/fonte/data da importação na tabela `collections`.
- Gerar relatório de auditoria em caso de falha.

**Campos mínimos por figurinha:**
- `id` (interno, UUID ou auto-increment)
- `code` (ex: BRA18, FWC3, CC-LAM9)
- `title` (nome do jogador/título)
- `section` (seção normalizada)
- `group` (grupo do álbum, se aplicável)
- `type` (tipo: player, team, logo, special, etc)
- `team` (seleção/time, se aplicável)
- `sort_order` (ordem no álbum)
- `source_name` (LastSticker)
- `source_url` (URL da página)
- `source_section` (nome original da seção no LastSticker)
- `collection_scope` (MAIN_ALBUM, OPTIONAL_EXTRA, EXCLUDED, NEEDS_MANUAL_REVIEW)
- `is_base_album` (boolean)
- `is_promo` (boolean)
- `is_foil` (boolean)
- `is_enabled` (boolean, para desativar sem deletar)

**Critérios de Aceite:**
- Dado que o script de importação é executado, quando ele finaliza a normalização e aplicação dos filtros, então o total classificado como `MAIN_ALBUM` deve ser exatamente 980 figurinhas.
- Dado que `MAIN_ALBUM` é diferente de 980, quando o script termina, então ele deve encerrar com código de erro diferente de zero e gerar um relatório de auditoria detalhado.
- Dado que existem categorias Coca-Cola regionais no HTML do LastSticker, quando a importação roda, então "Coca Cola / Latin America" deve ser classificada como `OPTIONAL_EXTRA` e todas as outras variações regionais devem ser classificadas como `EXCLUDED`.
- Dado que há itens "Extra / Base" no LastSticker, quando a importação roda, então cada item dessa categoria deve ser classificado como `MAIN_ALBUM`, `OPTIONAL_EXTRA`, `EXCLUDED`, ou `NEEDS_MANUAL_REVIEW`.
- Dado que há itens "Extra / Base" com status `NEEDS_MANUAL_REVIEW`, quando a importação roda, então o script deve falhar e exigir revisão manual antes de prosseguir.
- Dado que a importação é bem-sucedida, quando o script finaliza, então ele deve gerar uma seed validada e registrar a versão/fonte/data na tabela collections.

---

### 7.4. Dashboard/Home

Tela inicial mobile-first.

**Informações exibidas:**
- Nome do álbum atual.
- Progresso geral (percentual completo).
- Total obtidas / faltantes / repetidas.
- Progresso por grupo ou seleção (cards resumidos).
- Últimas alterações (feed resumido).
- Atalhos principais.

**Exemplo de cards (Progresso Principal):**
- 312 / 980 obtidas
- 668 faltando
- 48 repetidas
- Brasil: 18 / 20

**Exemplo de cards (Extras Opcionais — seção separada):**
- Coca-Cola Latin America: 8 / 14

**Botões principais (atalhos):**
- Adicionar rápido
- Checklist
- Faltantes
- Repetidas
- Trocas
- Histórico

**Critérios de Aceite:**
- Dado que o usuário acessa o app, quando o dashboard carrega, então ele deve ver o nome do álbum ativo e o progresso geral baseado **somente nos 980 stickers do álbum principal** (ex: "312 / 980 obtidas").
- Dado que há extras opcionais rastreados, quando o dashboard carrega, então eles devem aparecer em uma seção separada, claramente distinta do progresso principal, sem afetar o percentual de conclusão.
- Dado que há alterações recentes no álbum, quando o dashboard carrega, então as últimas 5-10 alterações devem ser exibidas em um feed cronológico.
- Dado que o usuário toca em um atalho (ex: "Faltantes"), quando a ação é processada, então ele deve ser redirecionado para a tela correspondente.

---

### 7.5. Checklist Completa

Tela principal do app. Mobile-first.

**Funcionalidades:**
- Lista de figurinhas da coleção.
- Busca por código (ex: BRA18).
- Busca por nome/título.
- Filtro por seleção/time.
- Filtro por seção.
- Filtro por tipo.
- Filtro por status: todas, faltando, obtidas, repetidas.
- Filtro por Coca-Cola Latin America.
- Ordenação igual à ordem do álbum/fonte (`sort_order`).
- Botões rápidos de `[-]` e `[+]`.
- Exibição clara da quantidade.

**Layout sugerido por item:**
```
BRA18
Vinícius Jr.
Brazil
Quantidade: 2 | Repetidas: 1
[-]  [+]
```

**Interações:**
- Toque em `+`: incrementa quantidade em 1.
- Toque em `-`: decrementa quantidade em 1, mínimo 0.
- Toque no card: pode abrir detalhes ou edição manual (MVP ou pós-MVP).

**Regras de alteração:**
- Atualiza `album_stickers`.
- Registra evento em `album_events`.
- Atualiza dashboard (ao recarregar).
- Reflete para outros usuários ao recarregar a página.

**Critérios de Aceite:**
- Dado que o usuário acessa a checklist, quando a tela carrega, então todas as 980 figurinhas devem ser listadas na ordem oficial do álbum.
- Dado que o usuário digita "BRA18" na busca, quando a busca é processada, então apenas a figurinha com código BRA18 deve ser exibida.
- Dado que o usuário aplica o filtro "Faltando", quando a lista é atualizada, então apenas figurinhas com quantity = 0 devem aparecer.
- Dado que o usuário toca no botão `[+]` de uma figurinha com quantity = 0, quando a ação é processada, então a quantidade deve mudar para 1 e um evento `sticker_incremented` deve ser registrado no histórico.
- Dado que o usuário toca no botão `[-]` de uma figurinha com quantity = 0, quando a ação é processada, então a quantidade deve permanecer 0 (não permitir negativo).

---

### 7.6. Adição Rápida

Tela ou modal focado em abertura de pacotinhos.

**Modo A: Uma figurinha por código**
1. Usuário digita `BRA18`.
2. App valida se o código existe na coleção.
3. Mostra preview (nome, seleção).
4. Usuário confirma ou pressiona Enter.
5. Quantidade incrementa em 1.

**Modo B: Várias em lote**
1. Usuário cola: `BRA18 MEX1 ARG7 FWC3 CC-LAM9`.
2. App separa por espaço, vírgula ou quebra de linha.
3. Valida todos os códigos.
4. Mostra resumo: válidos, inválidos, duplicados.
5. Adiciona os válidos (incrementa +1 cada).
6. Lista inválidos para correção.

**Regras:**
- Códigos case-insensitive (`bra18` == `BRA18`).
- Normalizar espaços (trim, collapse múltiplos espaços).
- Aceitar hífens quando existirem (`CC-LAM9`).
- NÃO criar figurinha inexistente automaticamente.
- Inválidas devem ser exibidas ao usuário com clareza.

**Critérios de Aceite:**
- Dado que o usuário digita "bra18" no modo de adição rápida, quando ele confirma, então a quantidade da figurinha BRA18 deve ser incrementada em 1.
- Dado que o usuário cola "BRA18 MEX1 INVALIDO FWC3", quando ele confirma, então BRA18, MEX1 e FWC3 devem ser incrementados, e "INVALIDO" deve aparecer na lista de códigos inválidos.
- Dado que o usuário tenta adicionar um código que não existe na coleção, quando a validação ocorre, então o app deve exibir uma mensagem clara de "código não encontrado" e não deve criar a figurinha.

---

### 7.7. O que está colado no álbum

Tela dedicada para visualizar apenas as figurinhas que já foram obtidas/coladas no álbum compartilhado.

**Lógica derivada de quantidade:**
- `quantity = 0`: não está colada / faltando.
- `quantity >= 1`: está colada / já temos no álbum.
- `quantity >= 2`: está colada e também possui repetidas.

**Esta tela não depende de um status manual separado.** O estado é sempre derivado da quantidade.

**Funcionalidades:**
- Lista de todas as figurinhas com `quantity >= 1`.
- Filtros por seção, time e categoria.
- Busca por código e nome.
- Contador de coladas (ex: "312 coladas").
- Percentual de conclusão do álbum.
- Opção de ver "coladas por seção" (agrupamento visual).
- Opção de ver "faltam nesta seção" (toggle para mostrar o que falta dentro do grupo selecionado).
- Destaque visual para itens com repetidas (badge, cor diferente ou ícone).
- Layout mobile-first com cards ou lista limpa.

**Diferenciação clara de conceitos:**
- **Coladas** = tudo com `quantity >= 1` (tela atual).
- **Faltantes** = tudo com `quantity = 0`.
- **Repetidas** = `quantity - 1` quando `quantity >= 2`.

Uma figurinha com `quantity = 3` aparece em **Coladas** (sim, temos ela) e em **Repetidas** (2 repetidas), mas nunca em **Faltantes**.

**Critérios de Aceite:**
- Dado que uma figurinha possui quantity = 1, quando o usuário acessa a tela "Coladas", então essa figurinha deve aparecer na lista.
- Dado que uma figurinha possui quantity = 0, quando o usuário acessa a tela "Coladas", então essa figurinha não deve aparecer.
- Dado que uma figurinha possui quantity = 3, quando o usuário acessa a tela "Coladas", então ela deve aparecer com um destaque visual indicando que possui repetidas.
- Dado que o usuário aplica o filtro por seção "Brasil", quando a lista é atualizada, então apenas figurinhas da seção Brasil com quantity >= 1 devem ser exibidas.
- Dado que o usuário ativa a opção "mostrar faltantes nesta seção", quando o filtro está ativo, então a lista deve incluir também as figurinhas daquela seção com quantity = 0, diferenciadas visualmente das coladas.

---

### 7.8. Faltantes

Tela dedicada para figurinhas com `quantity = 0`.

**Funcionalidades:**
- Listar todas as faltantes.
- Filtros por seção/time/tipo.
- Busca por código/nome.
- Total de faltantes (contador).
- Ação rápida para marcar como obtida (toque em +).
- Botão para copiar lista em formato WhatsApp/texto.

**Formato de compartilhamento:**
```
Faltam no álbum Copa 2026:
BRA4, BRA7, BRA18
ARG2, ARG9
FWC3, FWC8
CC-LAM9
```

> No MVP, o compartilhamento é apenas "copiar texto para a área de transferência". Integração nativa com apps (WhatsApp, etc) fica fora do MVP.

**Critérios de Aceite:**
- Dado que uma figurinha possui quantity = 0, quando o usuário acessa a tela de faltantes, então essa figurinha deve aparecer na lista.
- Dado que uma figurinha possui quantity >= 1, quando o usuário acessa a tela de faltantes, então essa figurinha não deve aparecer.
- Dado que o usuário altera quantity de 0 para 1, quando a lista de faltantes for recarregada, então a figurinha deve desaparecer da lista.
- Dado que o usuário toca em "copiar lista", quando a ação é processada, então o texto formatado com todos os códigos faltantes deve ser copiado para a área de transferência.

---

### 7.9. Repetidas

Tela dedicada para figurinhas com `quantity >= 2`.

**Regras:**
- `repetidas = quantity - 1`.
- Se `quantity = 3`, mostrar `x2 repetidas`.
- Permitir filtrar por seção/time/tipo.
- Permitir copiar lista para WhatsApp/texto.

**Formato de compartilhamento:**
```
Repetidas para troca:
BRA18 x2 - Vinícius Jr.
MEX10 x1 - Nome do Jogador
FWC1 x1 - Nome
```

**Critérios de Aceite:**
- Dado que uma figurinha possui quantity = 1, quando o usuário acessa a tela de repetidas, então essa figurinha não deve aparecer.
- Dado que uma figurinha possui quantity = 2, quando o usuário acessa a tela de repetidas, então ela deve aparecer com quantidade repetida igual a 1.
- Dado que uma figurinha possui quantity = 5, quando o usuário acessa a tela de repetidas, então ela deve aparecer com quantidade repetida igual a 4.
- Dado que o usuário toca em "copiar lista de repetidas", quando a ação é processada, então o texto formatado com código, quantidade repetida e nome deve ser copiado para a área de transferência.

---

### 7.10. Histórico de Alterações

Como o álbum é compartilhado, todo histórico é essencial.

**Eventos registrados:**
- `sticker_incremented`
- `sticker_decremented`
- `sticker_set_quantity` (edição manual direta)
- `member_joined`
- `member_removed`
- `album_created`
- `checklist_imported`

**Dados de cada evento:**
- `album_id`
- `user_id` (quem fez a ação)
- `sticker_id` (quando aplicável)
- `action` (tipo do evento)
- `quantity_before`
- `quantity_after`
- `metadata_json` (dados extras flexíveis)
- `created_at`

**Tela de histórico:**
- Lista cronológica (mais recente primeiro).
- Textos amigáveis para leitura.
- Filtro por usuário ou figurinha: **pós-MVP**.

**Exemplos de mensagens:**
- "Cristian adicionou BRA18. Quantidade: 1 → 2."
- "Irmão removeu MEX2. Quantidade: 1 → 0."
- "Cristian convidou Irmão para o álbum."

**Critérios de Aceite:**
- Dado que um usuário incrementa a quantidade de BRA18 de 1 para 2, quando a ação é salva, então um evento `sticker_incremented` deve ser registrado com quantity_before=1 e quantity_after=2.
- Dado que um novo membro entra no álbum via convite, quando ele é adicionado, então um evento `member_joined` deve ser registrado com o nome do usuário que aceitou o convite.
- Dado que o histórico possui múltiplos eventos, quando a tela de histórico carrega, então os eventos devem ser exibidos do mais recente para o mais antigo.

---

### 7.11. Trocas

#### MVP
- Listar repetidas do álbum.
- Listar faltantes do álbum.
- Copiar textos para WhatsApp/manual.

#### Pós-MVP (Fase 2)
- Comparar dois álbuns internos (se um usuário tiver múltiplos álbuns ou convites cruzados).
- Mostrar o que o Álbum A pode dar para o Álbum B.
- Mostrar o que o Álbum B pode dar para o Álbum A.
- Sugerir troca equilibrada (mesmo número de figurinhas).
- Gerar resumo de troca otimizado.

> Marketplace, chat, GPS, radar de colecionadores e pagamento ficam **explicitamente fora** do escopo do produto.

---

### 7.12. PWA / Mobile-First

O app é projetado para uso primário em celular.

**Requisitos de UX:**
- Layout responsivo, mas otimizado para telas pequenas.
- Bottom navigation (navegação inferior).
- Botões grandes e áreas de toque generosas.
- Busca fácil e acessível.
- Evitar tabelas largas; usar cards e listas.
- Feedback visual após adicionar (toast ou animação sutil).
- Tela de adição rápida extremamente simples (máximo 2 toques).

**PWA (futuro):**
- Manifesto para instalação no celular.
- Ícone customizado.
- Cache básico de assets.
- Offline completo (sync complexo) fica fora do MVP.

---

## 8. Arquitetura Self-Hosted

### 8.1. Ambiente Esperado
- Servidor próprio já existente.
- Domínio próprio já existente.
- Caddy como reverse proxy.
- Cloudflare Tunnel para exposição segura do serviço.
- SQLite como banco local.
- Aplicação rodando em container Docker ou processo Node.
- Sem Supabase, Firebase, Auth0 ou serviços de backend gerenciados.

### 8.2. Stack Enxuta

#### Frontend
- React 18+
- TypeScript
- Vite
- Tailwind CSS
- Mobile-first
- Chamadas REST para o backend

#### Backend
- Node.js
- Fastify ou Hono
- API REST simples (JSON)
- Autenticação por sessão/cookie (httpOnly, secure em produção)
- Validação de entrada em todos os endpoints
- Logs simples (stdout/stderr)

#### Banco de Dados
- SQLite em arquivo persistente (`data/album.sqlite`)
- WAL mode habilitado
- Busy timeout configurado
- Migrations versionadas
- Seed importada do LastSticker via script
- Backups periódicos do arquivo `.sqlite`

#### Deploy
- Processo Node escutando localmente em `127.0.0.1:PORT` (ex: 3000)
- Caddy como reverse proxy (HTTPS automático se exposto diretamente, ou proxy para o tunnel)
- Cloudflare Tunnel apontando para o serviço local
- Domínio próprio configurado
- Variáveis de ambiente para segredos (SESSION_SECRET, PORT, etc)
- Pasta persistente para banco (`data/`) e backups

### 8.3. Por que SQLite + Caddy + Cloudflare Tunnel?

**SQLite com WAL** é adequado para este caso porque:
- Poucos usuários (inicialmente 2, possivelmente < 20 no futuro próximo).
- Operações simples (CRUD, poucas joins, baixa concorrência).
- Muitas leituras, poucas escritas concorrentes.
- Zero configuração e manutenção.
- Backup é copiar um arquivo.

**Caddy** faz sentido porque:
- Atua como reverse proxy com configuração mínima.
- HTTPS automático se exposto diretamente.
- Pode servir o frontend estático e fazer proxy para o backend.

**Cloudflare Tunnel** faz sentido porque:
- Permite publicar o serviço via domínio próprio.
- Não exige abrir portas diretamente na máquina.
- Adiciona uma camada de segurança (DDoS, WAF) sem configuração complexa.

**Cuidados necessários:**
- Habilitar WAL mode no SQLite.
- Configurar busy timeout.
- Backups regulares (cron ou script).
- Evitar múltiplas instâncias do app escrevendo no mesmo arquivo SQLite simultaneamente (use um único processo Node).
- Se usar Docker, garantir volume persistente para o arquivo `.sqlite`.

---

## 9. Arquitetura de Pastas Sugerida

```
album-copa-2026/
├── docs/
│   ├── features.md          # Este documento
│   └── decisions/           # ADRs futuras
│
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── routes/
│   │   │   ├── features/
│   │   │   ├── lib/
│   │   │   └── main.tsx
│   │   ├── index.html
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   └── server/
│       ├── src/
│       │   ├── routes/
│       │   ├── db/
│       │   ├── auth/
│       │   ├── services/
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
│
├── scripts/
│   ├── import-laststicker.ts
│   └── seed-db.ts
│
├── data/
│   └── album.sqlite         # Banco local (gitignored)
│
├── docker/
│   ├── Dockerfile
│   └── compose.yml
│
├── shared/
│   └── types/               # Tipos compartilhados entre web e server
│
├── package.json             # Root, pode usar workspaces ou não
└── README.md
```

> Pode evoluir para monorepo simples (npm workspaces, pnpm workspaces ou turbo) se necessário, mas sem complicar no início.

---

## 10. Modelo de Dados Conceitual

### 10.1. Tabelas

#### `users`
| Campo | Tipo | Observação |
|-------|------|------------|
| id | UUID / INTEGER PK | |
| name | TEXT | Nome de exibição |
| email | TEXT UNIQUE | Login |
| password_hash | TEXT | bcrypt/argon2 |
| created_at | DATETIME | |
| updated_at | DATETIME | |

#### `sessions`
| Campo | Tipo | Observação |
|-------|------|------------|
| id | UUID / INTEGER PK | |
| user_id | FK → users.id | |
| token_hash | TEXT | Hash do token de sessão |
| expires_at | DATETIME | |
| created_at | DATETIME | |

#### `collections`
| Campo | Tipo | Observação |
|-------|------|------------|
| id | UUID / INTEGER PK | |
| name | TEXT | "Copa do Mundo 2026" |
| year | INTEGER | 2026 |
| source_name | TEXT | "LastSticker" |
| source_url | TEXT | URL da fonte |
| total_stickers | INTEGER | 980 |
| version | TEXT | Versão da importação |
| imported_at | DATETIME | |

#### `stickers`
| Campo | Tipo | Observação |
|-------|------|------------|
| id | UUID / INTEGER PK | |
| collection_id | FK → collections.id | |
| code | TEXT | Ex: BRA18 |
| title | TEXT | Nome do jogador/título |
| section | TEXT | Seção normalizada |
| group_name | TEXT | Grupo do álbum |
| type | TEXT | player, team, logo, special... |
| team | TEXT | Seleção/time |
| sort_order | INTEGER | Ordem no álbum |
| source_section | TEXT | Nome original no LastSticker |
| is_promo | BOOLEAN | |
| is_foil | BOOLEAN | |
| is_base_album | BOOLEAN | |
| is_enabled | BOOLEAN | Padrão: true |

#### `albums`
| Campo | Tipo | Observação |
|-------|------|------------|
| id | UUID / INTEGER PK | |
| collection_id | FK → collections.id | |
| name | TEXT | "Copa 2026 - Cristian e Irmão" |
| owner_user_id | FK → users.id | Criador/admin principal |
| invite_code | TEXT UNIQUE | Código para convite |
| created_at | DATETIME | |
| updated_at | DATETIME | |

#### `album_members`
| Campo | Tipo | Observação |
|-------|------|------------|
| id | UUID / INTEGER PK | |
| album_id | FK → albums.id | |
| user_id | FK → users.id | |
| role | TEXT | admin, editor, viewer |
| joined_at | DATETIME | |

#### `album_stickers`
| Campo | Tipo | Observação |
|-------|------|------------|
| album_id | FK → albums.id | Parte da PK |
| sticker_id | FK → stickers.id | Parte da PK |
| quantity | INTEGER | >= 0 |
| updated_by | FK → users.id | Quem alterou por último |
| updated_at | DATETIME | |

#### `album_events`
| Campo | Tipo | Observação |
|-------|------|------------|
| id | UUID / INTEGER PK | |
| album_id | FK → albums.id | |
| user_id | FK → users.id | Quem fez a ação |
| sticker_id | FK → stickers.id | Opcional |
| action | TEXT | Tipo do evento |
| quantity_before | INTEGER | Opcional |
| quantity_after | INTEGER | Opcional |
| metadata_json | TEXT | JSON flexível |
| created_at | DATETIME | |

### 10.2. Restrições de Negócio
- `album_stickers`: chave única composta `(album_id, sticker_id)`.
- `album_stickers.quantity`: não pode ser negativo (check constraint).
- `stickers.code`: deve ser único por `collection_id`.
- Usuários só podem visualizar álbuns onde são membros (`album_members`).
- Apenas `admin` gerencia membros e configurações do álbum.
- `editor` pode alterar quantidades e visualizar.
- `viewer` (quando implementado) só visualiza.

---

## 11. Escopo Fora do MVP

As seguintes funcionalidades e conteúdos estão **explicitamente fora** do escopo inicial:

- Imagens das figurinhas (oficiais ou não).
- OCR de códigos.
- Scanner de câmera.
- Radar de colecionadores próximos.
- Chat entre usuários.
- Marketplace de compra/venda.
- Pagamentos integrados.
- Notificações push.
- Aplicativo nativo (iOS/Android).
- Sincronização offline complexa (PWA offline completo).
- Scraping automático recorrente em produção (importação é script manual).
- Múltiplas regiões Coca-Cola simultâneas.
- Coca-Cola Serbia, Spain e USA Canada.
- Realtime/WebSocket (recarregar a página é aceitável no MVP).
- Viewer role (apenas leitura).
- Troca inteligente entre álbuns (fase 2).
- Filtros avançados no histórico.
- Importação automática recorrente do LastSticker.
- Login social.
- Gamificação/rankings.

---

## 12. Checklist de Decisões Pendentes

Antes de iniciar o desenvolvimento, as seguintes decisões precisam ser confirmadas:

- [ ] **Stack final do backend:** Fastify ou Hono?
- [ ] **ORM:** Drizzle ou outra alternativa leve para SQLite?
- [ ] **Monorepo:** Workspaces simples (npm/pnpm) ou repo separado para web/server?
- [ ] **Deploy:** Docker container ou processo Node direto no servidor?
- [ ] **Primeiro usuário:** Criado via seed/env ou primeiro cadastro vira admin automaticamente?
- [ ] **Convite:** Código alfanumérico simples ou link com token?
- [ ] **Schema do LastSticker:** Precisa de uma inspeção manual inicial do HTML para mapear seções e confirmar a estrutura antes de codificar o parser?
- [x] **Extra / Base:** Mapa hardcoded no importador com classificação em `MAIN_ALBUM`, `OPTIONAL_EXTRA`, `EXCLUDED`, ou `NEEDS_MANUAL_REVIEW`.
- [ ] **Backup:** Cron no servidor ou script manual? Frequência?
- [ ] **PWA:** Gerar manifesto e ícone no MVP ou deixar para pós-MVP?

---

## 13. Ordem de Implementação Sugerida

Para manter o projeto incremental e entregável, sugerimos a seguinte ordem:

1. **Scaffolding:** Estrutura de pastas, configs, Docker (se usar), variáveis de ambiente.
2. **Banco e Migrations:** Criar tabelas conforme modelo de dados.
3. **Auth:** Cadastro, login, logout, proteção de rotas.
4. **Script de Importação:** Parsear LastSticker, aplicar filtros, validar 980, gerar seed.
5. **Seed do Banco:** Popular stickers e collections a partir da seed validada.
6. **Álbuns Compartilhados:** Criar álbum, convites, membros, papéis.
7. **Checklist Completa:** Listar figurinhas, busca, filtros básicos.
8. **Quantidade:** Endpoints de increment/decrement, regras de negócio, validações.
9. **Tela Coladas:** Filtrar quantity >= 1, progresso por seção.
10. **Tela Faltantes:** Filtrar quantity = 0, exportação de texto.
11. **Tela Repetidas:** Filtrar quantity >= 2, cálculo de repetidas, exportação.
12. **Dashboard:** Progresso geral, cards resumidos, últimas alterações.
13. **Adição Rápida:** Input por código individual e lote.
14. **Histórico:** Registrar eventos, tela de listagem cronológica.
15. **Backup:** Script de backup do SQLite e documentação de restauração.
16. **Deploy:** Configurar Caddy, Cloudflare Tunnel, domínio, variáveis de ambiente.
17. **Polish Mobile:** Bottom nav, botões grandes, feedback visual, ajustes de UX.

---

## 14. Critérios de Aceite do Documento

Este documento responde às seguintes perguntas:

1. **O que é o produto?** → Webapp mobile-first, self-hosted, para tracking compartilhado do álbum Panini FIFA World Cup 2026.
2. **Quem usa?** → Cristian e seu irmão inicialmente; arquitetura preparada para mais membros.
3. **Qual é a entidade central?** → O Álbum Compartilhado.
4. **Como funciona o álbum compartilhado?** → Membros com papéis (admin/editor) acessam o mesmo inventário; alterações são compartilhadas e rastreáveis.
5. **Como a checklist será importada?** → Script `scripts/import-laststicker.ts` que parseia o LastSticker, filtra, normaliza e gera seed local; app usa SQLite em runtime.
6. **Por que o total usado é 980 e não 1175?** → O LastSticker inclui extras regionais; nosso álbum principal contém exatamente 980 stickers (base 912 + foil 68). As outras 195 figurinhas são extras regionais Coca-Cola e itens promocionais fora do escopo principal.
7. **Como tratar Coca-Cola Latin America?** → Importada como `OPTIONAL_EXTRA` (rastreável, mas fora do progresso principal). Todas as outras variações regionais são `EXCLUDED`.
8. **Quais categorias ficam fora do álbum principal?** → Coca-Cola Serbia, Spain, USA Canada; Extra / Base (a menos que classificado diferente); itens não reconhecidos.
9. **Quais são as features do MVP?** → Auth simples, álbuns compartilhados, importação LastSticker, dashboard, checklist completa, adição rápida, tela coladas, faltantes, repetidas, histórico, trocas básicas, mobile-first.
10. **Quais são as features pós-MVP?** → Realtime, viewer role, troca inteligente entre álbuns, filtros avançados de histórico, PWA completo com offline sync, scanner/OCR, app nativo.
11. **Quais são as regras de quantidade/status?** → Status derivado da quantidade: 0=faltando, 1=obtida, >=2=obtida+repetidas; duplicates = max(qty-1, 0).
12. **Como funciona a adição rápida?** → Entrada por código individual ou lote; validação; incremento de quantidade; lista de inválidos.
13. **Como funcionam faltantes e repetidas?** → Telas filtradas por quantity=0 e quantity>=2; cálculo de repetidas; exportação para texto/WhatsApp.
14. **Como funciona o histórico?** → Registro cronológico de eventos (increment, decrement, join, etc) com before/after e metadados.
15. **Como será a arquitetura self-hosted?** → React+Vite+Tailwind no frontend; Node+Fastify/Hono+SQLite no backend; Caddy+Cloudflare Tunnel no deploy.
16. **Como o deploy com Caddy/Cloudflare Tunnel deve ser considerado?** → App escuta localmente; Caddy faz reverse proxy; Cloudflare Tunnel expõe o hostname; dados em volume persistente.
17. **Qual é o modelo de dados conceitual?** → 8 tabelas: users, sessions, collections, stickers, albums, album_members, album_stickers, album_events.
18. **O que não deve ser implementado agora?** → Imagens, OCR, scanner, radar, chat, marketplace, pagamento, push, app nativo, offline sync, scraping recorrente, outras regiões Coca-Cola.
