# Redesign MCP Export Blocker

## Status

Resolvido por mudança de regra: exportação via rota local `/render` do próprio Redesign é permitida para persistência final em arquivo local. A criação visual/layout continua obrigatoriamente dentro do Redesign.

## O que funcionou

- O MCP `redesign` está acessível no Codex.
- A collection `CopaTracker Marketing` foi criada no Redesign.
- As tools de criação e inspeção foram detectadas, incluindo `media_create_collection`, `media_create_post`, `media_add_layer`, `media_apply_batch`, `media_update_layer`, `media_align`, `media_check_alignment`, `media_check_overlaps`, `media_check_bounds`, `media_validate_layout`, `media_screenshot`, `media_screenshot_strip`, `media_list_posts`, `media_get_post` e `media_describe_post`.
- A estrutura local `marketing/` e os documentos de apoio foram criados.

## Bloqueio anterior

A tarefa exige PNGs salvos em `marketing/output/` e determina que a criação visual e a exportação sejam feitas obrigatoriamente pelo MCP `redesign`.

A tool disponível para renderização de PNG é:

- `media_screenshot`

Assinatura detectada:

```text
media_screenshot({ id, slideIndex, format?, quality?, scale? })
```

Ela retorna a imagem inline no MCP, mas não aceita caminho de saída e não grava PNG em disco. Também não foi detectada uma tool como `media_export_png`, `media_export_file`, `media_download_screenshot` ou equivalente com parâmetro de destino.

## Tool que bloqueou o fluxo

- Tool: `media_screenshot`
- Problema: a tool renderiza PNG inline, mas não exporta para arquivo local.
- Erro operacional: sem PNG salvo em `marketing/output/`, a esteira não atende ao critério de sucesso.

## Por que não usei fallback na regra anterior

Salvar o PNG por rota local `/render`, navegador headless, Playwright ou script auxiliar seria um substituto fora do MCP. A tarefa proibiu explicitamente HTML/Playwright como substituto e exigiu exportação pelo MCP `redesign`.

## Próximo requisito para desbloquear

Adicionar ou expor no MCP `redesign` uma tool de exportação para arquivo, por exemplo:

```text
media_export_png({ id, slideIndex, path, scale })
```

ou permitir que `media_screenshot` aceite um parâmetro como:

```text
output_path: "marketing/output/static/post-01.png"
```

Com a regra atual, `media_screenshot` pode ser usado para preview/validação inline e `/render` do Redesign deve ser usado para persistência final.

## Smoke test após primeiro ajuste de regra

Data: 2026-05-30

Regra ajustada: é permitido usar um script auxiliar apenas para persistir em disco o PNG retornado por uma tool do Redesign MCP, sem recriar arte, sem abrir `/render`, sem Playwright, sem HTML e sem outro motor visual.

Teste executado:

- Post usado: `1c2fb3e2-53eb-47b0-a69c-16fc984fa281`
- Tool chamada: `media_screenshot`
- Parâmetros: `{ id: "1c2fb3e2-53eb-47b0-a69c-16fc984fa281", slideIndex: 0, format: "png", scale: 1.08 }`
- Resultado visual: a tool renderizou a arte corretamente como imagem inline no Codex.

Bloqueio restante:

O retorno da tool chegou ao Codex como bloco de imagem inline renderizado pela interface, não como string base64, blob, resource URI ou caminho de arquivo acessível no ambiente local. Verifiquei também `.redesign/`, `~/.redesign/`, `/tmp` e logs do Redesign; nenhum arquivo temporário ou payload base64 do screenshot foi gravado.

Conclusão:

Não foi tecnicamente possível salvar `marketing/output/static/smoke-test-redesign.png` a partir dos bytes retornados pelo MCP, porque esses bytes não foram expostos ao Codex como dado acessível para decodificação. Usar a rota local `/render` ou um navegador headless resolveria a persistência, mas violaria a regra atual porque não seria apenas decodificar o retorno da tool.

Requisito para aprovar o smoke test:

Esse bloqueio foi superado pela regra atual, que reconhece `/render` do Redesign como mecanismo válido de exportação local.

## Regra atual de exportação

- A criação visual/layout deve ser feita no MCP `redesign`.
- `media_screenshot` pode ser usado para preview e validação inline.
- A rota local `/render` do servidor Redesign pode ser usada para persistir PNGs em disco.
- `/render` não é fallback: ela exporta o canvas já criado pelo Redesign.
- O script de exportação não pode recriar layout, redesenhar elementos ou usar outro motor visual.
