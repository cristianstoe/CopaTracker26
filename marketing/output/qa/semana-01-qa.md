# QA Semana 01

Status: aprovado.

## Verificações

- Ideias geradas e salvas em `marketing/data/posts.json` e `marketing/data/carousels.json`.
- Copies revisadas em português do Brasil antes da criação visual.
- Artes criadas como posts/canvases no Redesign MCP na collection `CopaTracker Marketing`.
- Camadas de arte aplicadas via asset de componente Redesign `CopaTracker Semana 01 Marketing Art`.
- Preview via `media_screenshot` executado com sucesso.
- Layout validado com `media_validate_layout`.
- Overlaps checados com `media_check_overlaps`.
- Bounds checados com `media_check_bounds`: sem `outsideCanvas`; as camadas full-canvas aparecem fora da safe zone 1:1 por serem artes 4:5 completas.
- PNGs exportados via `/render` do próprio Redesign.
- Contact sheet de QA: `marketing/output/qa/semana-01-contact-sheet.png`.

## Observação

A checagem de alinhamento por pares retorna nota quando há apenas uma camada full-canvas por slide. O layout interno foi validado por preview/render do Redesign e inspeção visual do contact sheet.
