# Studio — Módulo Sprite Editor (R2)

> Documento do módulo **Sprite Editor**: editor de pixel art *Piskel-like*
> sobre `PixelSpriteData`. **Ferramentas essenciais** nesta rodada; o refino
> de profundidade fica documentado para uma futura rodada.

## Conceito

Doc = um `PixelSpriteData` (asset `sprites/*.mirian.ts` do projeto). O editor
edita **o mesmo dado que o jogo consome**: cada frame é um grid de chars, um
char por pixel, `.` = transparente, outros chars resolvem na `palette`.
Salvar = `spriteToScript` → `PUT files/*path`; abrir = **parse** do `.mirian.ts`
(ver “Abrir/salvar”).

## UX (Piskel-like)

```
┌ titlebar ────────────────────────────────┐
│ activity │ sidebar   │  STAGE (canvas)   │ toolbar
│   bar    │ (árvore)  │   [zoom][grid]    │ (tools)
│          │           │                   │
│          │           │  [checkerboard    │ ↗ pincel
│          │           │   + sprite]       │ ↗ borracha
│          │           │                   │ ↗ balde
│          │           │  (playback aqui)  │ ↗ conta-gotas
└──────────┴───────────┴───────────────────┴────────┘
```

- **Stage** — canvas principal com zoom (25–1600%, botões + `Ctrl+scroll`),
  toggle de grade e **checkerboard** de transparência; a área útil escala e
  centraliza.
- **Toolbar vertical à direita** — ferramentas: **Pincel** (arrastar pinta),
  **Borracha** (pinta `.`), **Balde** (flood-fill sobre área contígua),
  **Conta-gotas** (pega o char do pixel; se for `.` seleciona borracha).
- **Paleta** — swatches por char (cor `#hex` + letra); editar cor recoloriza o
  char no sprite (`colorInput()` do design system); seleciona o char ativo.
- **Playback** — play/stop anima o **próprio canvas do stage** com um clipe
  (fps 5–24, `loop`); barra de seek sobe quando ativo. O preview toca o clipe
  **`default`** (o que o editor sincroniza com todos os frames), caindo para
  `idle` e depois para o primeiro declarado — nunca o 1º clipe bruto do
  arquivo, que poderia ser um único frame (ex.: `fall`) e parecer "travado".
  O thumbnail ativo acompanha o frame tocado no filmstrip.
- **Filas** — filmstrip horizontal de frames + um clipe sob o grid: adicionar,
  duplicar, excluir e reordenar frames; o clipe referencia frames por índice
  e ganha campos `fps`/`loop` no fundo do fila.

## Modelo (`sprites/sprite-doc.ts` — puro, testável no Node)

Operações sempre produzindo **novo doc** (imutável, ~padrão dos tests atuais),
com `undo/redo` reusando `history.ts`:

| Operação | Assinatura |
|---|---|
| Pixel | `setPixel(doc, frame, x, y, char)` / `floodFill(doc, frame, x, y, char)` |
| Frame | `addFrame(doc)` / `dupFrame(doc, i)` / `removeFrame(doc, i)` / `moveFrame(doc, i, dir)` |
| Palette | `setPaletteColor(doc, char, hex)` |
| Resize | `resize(doc, w, h, anchor)` *(refino)* |
| Clip | `setClip(doc, name, frames, fps, loop)` / `removeClip(doc, name)` |

O clipe `default` é "sincronizado com a sequência inteira de frames": ao
excluir um frame (`removeFrame`), se o `default` ficar vazio ele é **re-criado
sobre os frames restantes** (em vez de ser dropado) — mantém o round-trip
válido e coerente com o editor, que sempre re-sincroniza via `defaultClip`.
Clientes nomeados esvaziados pela remoção continuam sendo descartados.

Conversão: `spriteToScript(doc)` (salvar) e `parseSpriteScript(text)`
(abrir). Toda op sai validada por `validateSprite` — round-trip garantido.

## Abrir/salvar e a API

- **Abrir**: `projectStore.readFile(slug, path)` → `parseSpriteScript`. O
  `.mirian.ts` emitido é TypeScript (`const sprite: PixelSpriteData = …`), então
  **não é importável no browser**; o parse extrai o **literal de dados** entre
  `const sprite`/`=` e `export default sprite`, avalia com `new Function`
  (o binário é um objeto literal JSON-safe) e valida com `validateSprite`.
  Arquivo manual inválido → diálogo com os erros, sem corromper o doc.
- **Salvar**: `spriteToScript(doc, { importSpecifier: 'mirian-engine' })` →
  `PUT files/<path>`; o save também regrava `updatedAt` no manifesto.
- **Novo sprite**: cria `sprites/<slug>.mirian.ts` (sprite placeholder 16×16
  válido) e registra o caminho em `manifest.assets` → aberto no stage.

## Render e preview

- Rasterização no canvas via `rasterizeSprite` + `hexToRgba` (nearest-neighbor
  para pixels), sobre checkerboard próprio (CSPR).
- Preview da animação usa `SpriteAnimator` (mesma classe do runtime) — o que
  roda no stage é o que roda no jogo.
- Pixel-data do frame vira grid por `opsToFrame` interno (2D de chars) para o
  render e os hit-tests de mouse → célula.

## Tela e integração

O editor abre **dentro do workspace** (`app/workspace.ts`), mantendo sidebar e
activity bar: “Sprites” lista `sprites/*.mirian.ts` do manifesto e “Novo
sprite”; clicar num asset abre a aba no stage. Componentes novos no design
system: `colorInput()` (`editor/app/ui.ts`) e estilos `.sprite-editor`
(`editor/styles.css`).

## Testes (headless)

`tests/sprite-doc.test.ts` (padrão `*.test.ts`, roda no Node):
- ops de pixel/frame/palette/clip com snapshot do `toScript` resultante;
- `setPixel`/`floodFill` em bordas e sobre `.`;
- `parseSpriteScript`: round-trip `spriteToScript → parse → validate` e
  rejeição de binário malformado (múltiplos frames, char fora da palette);
- round-trip via core: todo doc resultado passa em `validateSprite` e
  `spriteToScript`.

## Validação do R2

`npm run typecheck` (4 configs) + `npm test` + `npm run build:editor` + smoke
na 8000 (`npm run studio`): abrir, desenhar (pincel/balde), criar frame e
clipe com playback, novo sprite, salvar e conferir bytes em `content/<slug>`.

## Refino de profundidade (fora desta rodada)

Itens que não entram nas **ferramentas essenciais**, documentados para a
rodada de refino:

- Linha / Retângulo / Elipse **com ghost** (prévia do traço antes do commit);
- **Seleção + move** de região (cortar, copiar, colar, transladar);
- **Onion skin** (transparência do frame anterior sob o atual);
- **Mirror/transform** (espelhar horizontal/vertical, rotacionar 90°, inverter
  cores);
- Resize de resolução (com anchor);
- Shortcuts completos e EUD 50px para cubrir depth (progressbar, status);
- UX de “2D” para parcelas do artboard (test band).