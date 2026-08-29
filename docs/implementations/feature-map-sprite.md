# feat-map-sprite — Mapas com sprites (tiles texturizados)

> Referência: [`plan.md`](../plan.md) → `feat-map-sprite`

## Objetivo

Rodadas 7 (`feat-sprite`) e 6 (`feat-map`) criaram dois mundos por dados: mapas e sprites — ambos `.mirian.ts`. Esta rodada é o **casamento**: o mapa **declara os propres sprites** e cada tile vira **textura por célula**. O mesmo arquivo de mapa descreve o layout E a arte que o veste. "O chão vira pedra pixelada", com variação de mosaico de célula para célula.

Decisões-chave (aprovadas com o usuário — opção "Tiles texturizados"):
- **Sprites inline no mapa**: `MapData.sprites: Record<string, PixelSpriteData>` — o sprite é um valor do script do mapa (import do `.mirian.ts` do sprite, **até gerado por função**), não uma referência mágica por nome global.
- **`TileDef.sprite`**: o tile referencia um sprite pelo nome; toda célula populada com esse tile recebe a textura.
- **Frame por célula determinístico**: `frame = row + col` → células vizinhas usam frames diferentes (mosaico variado com poucos frames), sem relógio/runtime.
- **Núcleo agnóstico**: o componente stampa via interface `Sprite` (a mesma que `renderer.drawSprite` usa); a sheet real fica no browser.

## Refino — auto-tile: quina, borda e "meio" (`TileDef.auto`)

**Problema**: com `sprite` fixo cada célula era um "bloco com borda em volta" — não lia como superfície contínua. Faltava posição: saber quem é vizinho p/ desenhar **quina** (canto), **borda** (face exposta) ou **meio** (sem borda lateral).

**Solução (auto-tile por máscara)**: `TileDef.auto` referencia um sprite com **exatamente 16 frames**, indexados pela máscara de vizinhos da célula na camada:

```
bit = cima:1  direita:2  baixo:4  esquerda:8   →  frame 0..15
```

- A máscara usa a presença do **mesmo índice de palette** na vizinhança (fora do mapa = vazio).
- **`sprite` e `auto` são exclusivos** (validação rejeita os dois juntos); `auto` também exige nome existente em `sprites` e `frames.length === 16` (`palette[1].auto "x" precisa de 16 frames (máscara 0–15)`).
- O loader resolve `frame = mask` por célula — nada muda em `TileSpriteLayer` (só os valores de `frame`).

**Exemplos de máscara** (bloco sólido): meio `15` (sem borda — continuidade), parede vertical `5`, quina sup-esq `6`, borda de topo `14`, ilha `0` (cresta nas 4 faces).

## Arquitetura

### 1. Dados + validação — `src/core/map/map-data.ts`

```ts
interface TileDef {
  color: string
  solid?: boolean
  oneWay?: boolean
  sprite?: string          // nome em MapData.sprites — textura por célula
  auto?: string            // auto-tile: 16 frames por máscara de vizinhos (0..15)
}
type MapSprites = Record<string, PixelSpriteData>
interface MapData { ...; sprites?: MapSprites }
```

- `validateMap` agora: valida cada `PixelSpriteData` em `sprites` (via `validateSprite` — mesmo rigor dos sprites, com erro prefixado `sprites.<nome>: ...`), nomes não vazios, objeto não vazio; e cruza `palette[i].sprite`/`.auto` → precisa **existir** em `sprites` (`"nope" não existe em sprites`), `auto` com **16 frames** e sem conviver com `sprite`.

### 2. Runtime — `src/core/map/map-components.ts` + `map-loader.ts`

- **`TileSpriteLayer extends Component`**: recebe `stamps: TileSpriteStamp[]` (pré-computados: `{x, y, w, h, sheet: Sprite, frame}`) e no `onDraw` faz `sheet.draw(renderer, ...)` por stamp. Sem renderer/sem stamps → nada.
- **`LoadMapContext.spriteSheet?: (sprite) => Sprite | null`**: a plataforma injeta as sheets (browser: `new PixelSpriteSheet(s, canvas)`; headless: ausente/null → sem texturas).
- `MapLoader.buildLayer` ganha um **cache de sheets por nome de sprite** (crucial: `PixelSpriteSheet` rasteriza na construção — não dá pra chamar por célula). Para cada célula: `sprite` → `frame = row + col`; `auto` → **máscara dos 4 vizinhos = frame**. Sem sheet nada é stampado.
- O `TileSpriteLayer` é anexado **depois do `TileLayerDraw`** da mesma camada → o retângulo de cor fica de "reserva" e a textura cobre por cima; sem sheet a camada segue um retângulo sólido (headless intacto).
- `LoadMapResult.sprites` reporta quantas células receberam textura (0 no headless).

### 3. Serializer — `src/core/map/map-serializer.ts`

- `canonical()` agora inclui `sprites` (chaves ordenadas, palette por sprite ordenada, frames copiados, clipes de animação canônicos) e `palette[i].sprite`/`.auto`.
- Round-trip `toObject` espalha `MapRuntime.data` → `sprites` preservados automaticamente; `toScript` emite o bloco `sprites` via o emitter genérico com saída determinística.

## Demo — fortaleza de pedra

- **`demo/sprites/ground.mirian.ts`** — auto-tile de pedra 20×20 (ratio exato 2× p/ tiles de 40px → pixels uniformes), símbolos `B/D/L/H`. **16 frames gerados por função** (`buildFrame(mask)`): cresta `B/D` nas faces expostas, seixos (`H`/`D`) só no interior e **em posições por linha iguais a todos os frames** (não quebra continuidade entre células). O **meio (`15`) não tem borda** — as células internas leem como uma superfície só.
- **`demo/maps/level.mirian.ts`** — `sprites: { ground }` (import do script) e `palette."1"`: `solid`, `auto: "ground"`. Teto/paredes/piso da fortaleza ganham a textura com quinas/bordas automáticas onde encostam no vazio.
- **`demo/main.ts`** — `context.spriteSheet: (s) => new PixelSpriteSheet(s, canvas)` — qualquer sprite declarado no mapa vira sheet na hora (sem registro manual por nome).

## Critérios de aceite

- [x] `validateMap` aceitando mapa com `sprites` válidos e rejeitando: sprite inválido (fora da palette), nome vazio, `sprites` vazio, `palette[i].sprite` sem referência existente
- [x] `validateMap` com `auto`: referência desconhecida, **16 frames obrigatórios**, `sprite`+`auto` simultâneos rejeitados
- [x] `MapLoader` com `spriteSheet`: textura por célula, `sprite` → `row+col`, **`auto` → máscara de vizinhos (frame 0–15)**; sem `spriteSheet` (headless) → `sprites: 0`, retângulos preservados, loader não desenha
- [x] `TileSpriteLayer` imprime via interface `Sprite` (fake `ProbeSprite` conta chamadas no `createHeadlessGame`); bloco 3×3: frames `[6,14,12,7,15,13,3,11,9]`, central `15`
- [x] `MapSerializer` com determinismo (`toScript` idêntico entre execuções e emitindo `sprites`) e **round-trip** preservando `sprites`/`auto`
- [x] Demo: `ground` auto gerado (16 frames) declarado no mapa; `main.ts` injeta `spriteSheet`; player continua pousando no piso (nível integrado)
- [x] `typecheck` (3 tsconfigs) limpo; suite **136 testes verdes**; build/`build:demo` e smoke de serve 200

## Próximos passos naturais (fora desta rodada)

- **Camadas decorativas** não-sólidas (a opção B do plano: flores/grama/nuvens com `scale` por célula) agora é trivial — basta `TileDef.sprite` num tile sem `solid`.
- **Terrain com mais bits** (máscara 47/48 com cantos-duplos) para terreno orgânico; hoje as 16 máscaras de 4 vizinhos já cobrem quina/borda/meio.
- **Efeitos animados** nas texturas (torcha piscando, água vivo) ligando `SpriteAnimator` por stamp.