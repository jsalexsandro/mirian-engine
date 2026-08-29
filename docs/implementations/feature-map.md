# feat-map — Sistema de mapas (por dados)

> Referência: [`plan.md`](../plan.md) → `feat-map`

## Objetivo

Criar a fundação de **mapas na Mirian Engine**: um formato de dados neutro (`MapData`) que é a fonte da verdade de qualquer level, conectado ao runtime via um **registry de prefabs** (tipos de objeto registrados pelo jogo). Isso desbloqueia: mapas escritos à mão em código (DSL), mapas 100% dados que um editor pode ler/escrever (round-trip), e a futura habilidade do **Ambient Editor** salvar o mapa como **script** (`.mirian.ts`).

Decisões-chave (aprovadas com o usuário):
- **Dados primeiro**: o mapa é sempre `MapData` serializável; o código é açúcar de autoria (`MapBuilder`).
- **Arquivo salvo**: `.mirian.ts` — `import type { MapData }` + `const level: MapData = {...}` + `export default level` (é script, git-friendly, e o editor trata como dados).
- **Tiles básicos agora** (camadas, `solid`, `oneWay`) + objetos + zonas + hash espacial.
- **Gênero-agnóstico**: o módulo de mapa conhece só *estrutura*; plataforma, top-down, RPG e mundo aberto são apenas prefabs registrados pelo jogo.

## Arquitetura — 3 pilares

### 1. `MapData` — schema neutro (`src/core/map/map-data.ts`)

```ts
interface MapData {
  version: 1
  name: string
  size: { x: number; y: number }
  background: string
  tileSize?: number            // default 32 quando ausente
  palette: TilePalette         // índice (>=1) → { color, solid?, oneWay? }
  layers: LayerData[]          // { name, z, cols, rows, data: number[] (0 = vazio) }
  objects: ObjectData[]        // { id, type, x, y, w?, h?, props? } — x/y = CENTRO
  zones: ZoneData[]            // { id, name, x, y, w, h, props? } — regiões nomeadas
  spawns?: Record<string, [number, number]>
}
```

- `propNumber/propBoolean/propString` — leitura de props com fallback (prefabs).
- `validateMap(data)` → `{ valid, errors }` (zero-dep, mensagens legíveis): version, size, tileSize, palette, camadas (`cols×rows`, índices na palette), objects (id único, type, números finitos), zones e spawns.

### 2. `PrefabRegistry` — descritores + fábricas (`map-registry.ts`)

```ts
interface PrefabDef {
  type: string
  category: 'enemy' | 'item' | 'trigger' | 'world' | 'fx' | 'misc'
  label?: string
  icon?: string                       // editor: palette
  props?: PrefabPropDef[]             // editor: inspector (key/type/min/max/default)
  create(ctx: PrefabContext, data: ObjectData): Entity   // runtime: materializa
}
```

- `PrefabContext` carrega `registry`, `scene`, `assets/renderer`, `tileSize`, `extras` (p/ assets específicos do browser, ex. `coinSheet`) e `props`.
- É a ponte runtime **e** do editor: `type/category/label/props` descrevem o tipo sem o editor conhecer o jogo.

### 3. Loader + Serializer + componentes de runtime

- **`MapLoader(registry).load(scene, data, { tileSize?, loose?, context? })`** (`map-loader.ts`):
  - valida (lança em inválido; `loose: true` pula prefabs desconhecidos),
  - cria a entidade `'map'` com `MapRuntime` (fonte canônica: data + tileSize + `getSpawn`),
  - **tiles** → runs por linha (RLE): cada run vira entidade `'tile:<layer>:<row>:<col>'`; runs `solid`/`oneWay` geram `AABBCollider` (1 collider por run, não por tile); camada inteira desenhada por `TileLayerDraw`,
  - **objetos** → `registry.create` + `MapStamp({ object })` + `setPosition(x, y)` (centro),
  - **zonas** → entidade `'zone:<id>'` com `AABBCollider` trigger + `ZoneSensor(name)` (entra/sai) + `MapStamp({ zone })`.
- **`MapSerializer`** (`map-serializer.ts`):
  - `toObject(scene, { syncPositions = true })` → reconstrói `MapData`: tiles/palette/spawns vem do `MapRuntime`, objects/zones dos `MapStamp` (round-trip fiel; `syncPositions` reflete moves do editor). `null` se a cena não veio do loader.
  - `toScript(map, { importSpecifier })` → texto `.mirian.ts` **determinístico** (chaves canônicas: palette/spawns/props ordenados, arrays compactos).
- **`MapStamp`/`MapRuntime`/`TileLayerDraw`/`ZoneSensor`** (`map-components.ts`): os selos e sensores de runtime.
- **`CellIndex<T>`** (`cell-index.ts`): hash espacial (`insert/remove/query(rect)`, unicidade) p/ mundos grandes e para o hit-test do futuro editor.

### 4. `MapBuilder` — autoria em código (`map-builder.ts`)

Produz `MapData` (a mesma coisa que um editor salvaria):
`layer(name, z, cols, rows)`, `fill(col, row, w, h, tile)` (clampado), `setTile`, `object(type, x, y, { w?, h?, props? })`, `zone(name, x, y, w, h)`, `spawn(name, x, y)`, `palette`, `.build()`.

## Demo — prova real com round-trip

- **`demo/maps/level.mirian.ts`** — o level inteiro agora é um `MapData` literal (gerado via `MapBuilder` + `MapSerializer.toScript`, com `importSpecifier` relativo): moldura do mundo (piso/teto/paredes) como **camada de tiles** (`tileSize 40`, grid 60×18, palette com 1 tile `solid` — RLE gera o piso 2400×40 com 1 collider), e escadinha/espinhos/inimigos/moedas/checkpoints/bandeira como **objetos**.
- **`demo/scripts/level-registry.ts`** — `makeLevelRegistry()` registra `platform` (com `props.oneWay`), `spike`, `enemy`, `coin` (usa `ctx.extras.coinSheet`, opcional), `checkpoint`, `goal`.
- **`demo/scripts/build-level.ts`** — reescrito: agora constrói via `new MapLoader(registry).load(scene, level, { context })` e mantém player/câmera/GameState/PhysicsWorld. A suíte de gameplay (105 testes) passou por esse caminho **sem mudança de comportamento** — cobertura real do loader.
- **`demo/main.ts`** — injeta o `coinSheet` via `loadMap context.extras`; a lista de moedas saiu do `main.ts` e virou objetos do mapa (9 moedas).

Formato gerado (`.mirian.ts`):

```ts
// Mirian Map v1 — mapa por dados da Mirian Engine (editável)
import type { MapData } from '../../src/core/map/map-data.ts'

const level: MapData = {
  version: 1,
  name: "level",
  size: { x: 2400, y: 720 },
  background: "#151a25",
  tileSize: 40,
  palette: { "1": { color: "#3d4b63", solid: true } },
  layers: [{ name: "world", z: 0, cols: 60, rows: 18, data: [1, 1, ...] }],
  objects: [
    { id: "obj-1", type: "platform", x: 290, y: 616, w: 140, h: 32 },
    ...
  ],
  zones: [],
  spawns: { game: [90, 640], player: [90, 540] }
}

export default level
```

`const level: MapData` + `export default level` (anotação explícita) em vez de `export default {...} satisfies MapData`: `satisfies` num literal heterogêneo profundo cai no gotcha de contextual typing do TS (union com propriedades `undefined` vs index signature `Props`); a anotação explícita dá contextual typing e o mesmo resultado — continua sendo script, editável e serializável.

## Critérios de aceite

- [x] `MapData` validado (`validateMap`) e serializável; docs acima
- [x] Tiles `solid`/`oneWay` viram `AABBCollider`s corretos com **RLE** (piso 60 tiles → 1 collider)
- [x] `PrefabRegistry` materializa objetos por `ObjectData`; `MapStamp` + `MapRuntime` garantem **round-trip fiel** (`toObject` ≙ original, `deepEqual`)
- [x] `toScript` emite `.mirian.ts` determinístico e tipado (documentado acima)
- [x] Demo roda idêntico via `loadMap` — jogabilidade sem mudanças (105 testes de gameplay passaram pelo loader)
- [x] `CellIndex` provado (insert/remove/query/unicidade)
- [x] **Agnosticismo**: teste top-down mínimo (grid de tiles + `npc` + zonas + spawns) roda e serializa
- [x] Suite completa: **115 testes verdes**; `typecheck`, `build`, `build:demo` ok

## Próximos passos naturais (fora desta rodada)

- `feat-audio` / `feat-3d` conforme `plan.md`
- Ambient Editor: usa `PrefabDef` (category/label/props) p/ pallette+inspector, `CellIndex` p/ hit-test, `toObject/toScript` p/ ler/gravar `.mirian.ts`, e o `CanvasRenderer` p/ o viewport de edição.