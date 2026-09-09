# CopaTracker Marketing Agents

## Regra central

Toda arte visual deve ser criada e exportada usando obrigatoriamente o MCP `redesign`.

Não use Canva. Não use Figma. Não use HTML, Playwright, SVG solto, Markdown, JSON ou texto como substituto da criação visual. Um post só conta como concluído quando houver PNG exportado a partir do fluxo do Redesign e legenda TXT em `marketing/output/`.

É permitida persistência auxiliar de screenshot gerado pelo Redesign. Para preview/validação inline, use `media_screenshot` ou `media_screenshot_strip`. Para persistência final em arquivo local, use a rota local `/render` do servidor Redesign, porque ela é o mecanismo de exportação local do próprio Redesign.

O uso de `/render` não é fallback visual. Ele só pode exportar posts/canvas já criados pelo Redesign. O script auxiliar não pode alterar layout, recriar arte, redesenhar elementos, gerar HTML próprio, montar SVG ou renderizar visualmente nada fora do Redesign. A única fonte visual válida do arquivo salvo é o canvas do Redesign.

## Produto

CopaTracker é um app multiplataforma para controle compartilhado de figurinhas do álbum da Copa 2026. O foco de comunicação é controle em grupo: faltantes, repetidas, progresso e oportunidades de troca.

## Tom

Brasileiro, leve, divertido, próximo e natural. Pode brincar com a bagunça de WhatsApp, prints e planilhas, mas sem infantilizar. Evite tom corporativo.

## Português

Revise toda copy antes da arte. Nenhum texto sem acento deve ir para imagem. Em caso de dúvida, simplifique a frase.

Termos de atenção: álbum, figurinhas, repetidas, faltantes, ninguém, você, está, também, rápido, bagunça, trocar, compartilhado.

## Proibições

Não usar:

- "único no mercado"
- promessas de integração oficial com Panini, FIFA ou Copa
- "solução inovadora"
- "experiência otimizada"
- "ecossistema robusto"
- "gerencie de forma eficiente"
- copy genérica de startup

## QA obrigatório

Antes de considerar qualquer arte concluída:

- validar português, acentuação, naturalidade e tom;
- checar CTA e nome CopaTracker;
- rodar validações do Redesign: bounds, overlaps, alinhamento e layout;
- corrigir no Redesign e reexportar se algo falhar.
