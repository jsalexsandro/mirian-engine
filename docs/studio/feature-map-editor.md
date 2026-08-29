# Studio — Módulo Map Editor + Playtest (R3)

> Documento do módulo **Map Editor**: editor visual de `MapData` *Piskel-like* +
> **playtest dentro do editor**. **Ferramentas essenciais** nesta rodada; o
> refino de profundidade fica documentado para uma futura rodada.

> **Status (R3): implementado.** Editores de tile (pincel/borracha/pick),
> camada, palette, objeto, zona e spawn + playtest (Tecla `T`) + pan/zoom +
> `parseMapScript` tolerante a mapas com sprites externos. 303 testes verdes,
> 4 configs de typecheck ok.

## Conceito

Doc = um `MapData` (asset `maps/*.mirian.ts` do projeto). O editor edita **o
mesmo dado que o jogo consome**: `size`, `background`, `tileSize`, `palette`,
camadas de tiles (grade de índices), `objects`, `zones` e `spawns`. Salvar =
`MapSerializer.toScript` → `PUT files/*path`; abrir = `parseMapScript` (mesmo
padrão do `parseSpriteScript`). O que o editor produz é **textual,
determinístico, versionável** (API-first).

## Modelo (`maps/map-doc.ts` — puro, testável no Node)

Operações sempre produzindo **novo doc** (imutável), com `undo/redo`
reusando `history.ts`:

| Operação | Assinatura |
|---|---|
| Parse/Serialize | `parseMapScript(text)` / `toScript(doc)` |
| Tiles | `setTile(doc, layer, col, row, tileId)` / borrar = tileId `0` |
| Layer | `setLayer(doc, i, { cols, rows, z, name })` |
| Objeto | `addObject(doc, obj)` / `moveObject(doc, id, x, y)` / `setObjectProps(doc, id, props)` / `removeObject(doc, id)` |
| Zona | `addZone(doc, zone)` / `moveZone(doc, id, x, y)` / `resizeZone(doc, id, w, h)` / `removeZone(doc, id)` |
| Spawn | `setSpawn(doc, name, x, y)` / `removeSpawn(doc, name)` |
| Props do mapa | `setSize`, `setBackground`, `setTileSize`, `setTileDef(doc, index, def)`, `addTile` / `removeTile` |

Toda op sai validada por `validateMap` (round-trip garantido). A conversão usa
o `MapSerializer` do core com `importSpecifier: 'mirian-engine'`.

## Render e viewport (`maps/map-canvas.ts` + `maps/map-view.ts`)

- **Canvas**: rasteriza o mapa — tiles por cor da palette (ou textura via
  `PixelSpriteSheet`/auto-tile quando `MapData.sprites` está presente),
  camadas desenhadas por `z`, checkerboard de fundo, grade por célula, e
  objetos/zonas/spawns como **gizmos** (retângulos, ícones, rótulos).
- **Viewport**: pan (arrastar) e zoom (`Ctrl+scroll`, botões, zoom-fit) via o
  `ZoomPan` puro de `canvas-zoom.ts`; hit-test de célula
  (`ZoomPan.screenToWorld` → célula) para pintar tiles e selecionar/mover
  objetos/zonas.

## Editor (`maps/map-editor.ts` — UI no stage)

Entra **dentro do workspace** (`app/workspace.ts`, aba "Mapas"): lista
`maps/*.mirian.ts` do manifesto, "Novo mapa", clicar abre a aba no stage.

- **Toolbar**: ferramentas — pincel de tile, borracha, seleção/mover,
  conta-gotas de tile, zona, spawn — + camadas (ativar, `z`) + palette.
- **Palette de tiles**: swatches por índice (`color` + flags `solid`/`oneWay`
  /`sprite`/`auto`), editar cor/def, adicionar/remover tile.
- **Palette de objetos**: derivada de `PrefabRegistry.all()` →
  `PrefabDef.{type,category,label,icon,props}` (categorias: enemy/item/
  trigger/world/fx/misc) — inserir objeto na posição clicada.
- **Inspector**: seleciona objeto/zona → edita `props` conforme `PrefabPropDef`
  (key/type/min/max/step), posição (x/y), tamanho (w/h); zonas/spawns/
  background/tileSize editáveis.
- **Salvar**: `PUT files/<path>` (MapSerializer) + regrava `updatedAt` no
  manifesto (mesmo padrão do `saveSprite`).

## Playtest (`maps/map-playtest.ts` — "todo asset = scripts")

O botão **Testar** monta o boot real do jogo a partir dos **próprios
`.mirian.ts`** do projeto:

- `createBrowserGame(canvas)` + `Scene` + `MapLoader(registry).load(scene,
  map, { context })` com os `PixelSpriteSheet` dos sprites do mapa;
- um **registry de prefabs padrão do editor** (`maps/prefabs.ts`) com os tipos
  genéricos (`platform`, `spike`, `coin`, `checkpoint`, `goal`, spawn de
  player…) — descritos em `PrefabDef` (categoria/label/icon/props), o mesmo
  formato que a palette/inspector leem;
- **player controlável** com teclado real (A/D, setas, Espaço, Shift dash)
  montado sobre `AABBCollider`+`RigidBody`;
- `MapSerializer.toObject({ syncPositions: true })` na volta — os moves do
  jogo viram posições salvas, provando o ciclo completo.

O que roda no Testar **é o que rodaria no jogo** (filosofia "tudo é scripts").

## Testes (headless)

- `tests/map-doc.test.ts`: ops de tile/objeto/zona/spawn/palette com snapshot
  do `toScript`; `parseMapScript` round-trip e rejeição de malformado;
  round-trip via core (`validateMap`).
- `tests/map-playtest.test.ts`: monta o playtest com `createHeadlessGame`,
  carrega o mapa via loader, move o player com input sintético e confirma que
  `toObject(syncPositions)` reflete os moves.

## Validação do R3

`npm run typecheck` (4 configs) + `npm test` + `npm run build:editor` + smoke
na 8000 (`npm run studio`): abrir mapa, pintar/borrar, alternar camada,
inserir/mover objeto, criar zona/spawn, editar props, salvar e conferir bytes
em `content/<slug>/maps/`, e "Testar" rodando o playtest com teclado real.

## Refino de profundidade (fora desta rodada)

- **Seleção + move** de região de tiles (retângulo), copy/paste.
- **Auto-tile assistido** (preview da máscara ao pintar).
- Resize do grid do mapa com âncora.
- **Tile palette** com múltiplas camadas simultâneas e blending.
- Playtest multiplayer/headless remoto, profiler de erros do runtime (R4+).
