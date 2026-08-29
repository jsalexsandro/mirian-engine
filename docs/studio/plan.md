# Studio / GameEditor — Plano do IDE (Mirian Engine)

> **Rodada 21 (feat-studio).** O GameEditor é o programa oficial da Mirian
> Engine — uma IDE **web local** e completa para criar jogos sobre a **API do
> engine** (todo asset do jogo já é um script `.mirian.ts` — o editor edita os
> dados e emite os mesmos arquivos que hoje escrevemos à mão).

O estúdio é grande demais para um arquivo único, então a documentação vive em
`docs/studio/`:

| Arquivo | O que documenta |
|---|---|
| `plan.md` (este) | Plano **completo** do estúdio: visão, modelo de projeto, arquitetura, roadmap e validação |
| `feature-projects.md` | Módulo **Projetos** (R1): manifesto, templates, home/wizard/workspace e a API de disco |
| `feature-sprite-editor.md` | Módulo **Sprite Editor** (R2): modelo, pincéis, frames/clips, preview e salvar |
| `design-system.md` | Tokens e componentes da UI do estúdio (claro/escuro, compacto, acessível) |

## Visão

Três princípios guiam tudo:

1. **API-first** — nada de formatos próprios no editor: ele cria/edita os
   mesmos objetos validados/serializados do core (`PixelSpriteData`, `MapData`,
   `ParticleDef`, scripts TS da API). Salvar = `spriteToScript`/`toScript`.
2. **Editor nativo da engine** — **zero dependências**; UI DOM/canvas em TS
   puro, e o próprio engine (validators, rasterizers, sheets, `Game`,
   `MapLoader`, `PrefabRegistry`) é quem dá vida às visualizações e ao playtest.
3. **Dados como scripts, scripts como dados** — o que o editor produz é
   textual, determinístico, versionável e reutilizável fora da IDE.

O editor roda local via `npm run studio` (`server.mjs`) e **o disco é a fonte
de verdade**: a UI no navegador é só o cliente — projetos são pastas reais
`content/<slug>` gravadas pelo Node. Abrir o `index.html` por `file://` não é
suportado (a UI depende da API local na mesma origem).

## Modelo de projeto

```
content/<slug>/
  project.mirian.json   # manifesto (v1)
  sprites/*.mirian.ts   # PixelSpriteData (Sprite Editor)
  maps/*.mirian.ts      # MapData (Map Editor)
  particles/*.mirian.ts # ParticleDef
  prefabs/*.ts          # registros PrefabDef (futuro)
  behaviors/*.ts        # scripts da API (futuro)
  main.ts               # boot do jogo (gerado pelo template)
```

Manifesto v1:

```json
{
  "version": 1,
  "name": "Meu Jogo",
  "slug": "meu-jogo",
  "template": "platformer",
  "engine": "0.1.0",
  "entry": "main.ts",
  "assets": ["sprites/player.mirian.ts", "maps/level.mirian.ts"],
  "createdAt": "2026-08-29T00:00:00.000Z",
  "updatedAt": "2026-08-29T00:00:00.000Z"
}
```

Persistência: **disco via Node** — a árvore acima é uma **pasta real** no
disco, escrita pelo `server.mjs` (o navegador só faz `fetch`; nada fica preso
ao browser e o projeto é versionável). O IndexedDB usado na 1ª entrega foi
**descartado**; projetos criados lá não migram.

### API REST de projetos (Node)

O `server.mjs` expõe a API que o editor consome (mesma origem, porta 8000).
Detalhes de implementação em `feature-projects.md`:

| Método/rota | O que faz |
|---|---|
| `GET /api/projects` | Lista resumida (name, slug, template, updatedAt, `assets`) |
| `POST /api/projects` | `{slug, files[]}` (inclui `project.mirian.json`) → valida o slug, cria pasta `content/<slug>`, grava a árvore, devolve o projeto (409 se o slug já existe) |
| `GET /api/projects/:slug` | Manifesto + conteúdo dos arquivos (manifesto, `entry` e `assets`) — para o workspace |
| `PUT /api/projects/:slug` | `{files[]}` → grava/substitui arquivos (salvar do editor) |
| `DELETE /api/projects/:slug` | Remove a pasta do projeto |
| `GET /api/projects/:slug/files/*path` | Lê um arquivo específico (R2/R3) |
| `PUT /api/projects/:slug/files/*path` | Grava um arquivo específico (R2/R3) |

Regras:

- `slug` só `^[a-z0-9]+(?:-[a-z0-9]+)*$` e caminhos sempre resolvidos dentro
  de `content/<slug>` **rejeitando `..`** (sem path traversal);
- respostas JSON; erros com `{error}` + status HTTP coerente;
- Node grava com `fs.writeFile` — **bytes exatos (LF)**, sem risco de CRLF;
- `content/` entra no `.gitignore` (dados de usuário, não do repositório).

## Roadmap — módulos do editor (esteiras independentes)

A IDE é um shell com **activity bar → módulos**:

| Rodada | Módulo | Entrega | Doc |
|---|---|---|---|
| **R0** | **Fundação + Design System** | `editor/` shell (titlebar/activitybar/sidebar/tabbar/toolbar/statusbar), tokens e componentes do design system, rota `/editor` no `server.mjs`, `tsconfig.editor.json`, compartilhados (`dom`, `file-io`, `history` undo/redo, `canvas-zoom`), aplica o tema; testes headless do `history` | `design-system.md` |
| **R1** | **Projetos (tela principal)** | Home com recentes + assistente “Novo projeto”, escrita do manifesto e template, **projetos em disco via API do Node** (`content/<slug>`), “abrir” → workspace; **esta é a tela principal** | `feature-projects.md` |
| **R2** | **Sprite Editor** *(Piskel-like)* | Doc = `PixelSpriteData`: grade de desenho estilo Piskel (pincel/borracha/balde/conta-gotas, paleta por char, zoom/pan), filmstrip multi-frame, clips fps/loop, playback (animação no próprio canvas), preview via `SpriteAnimator`/`rasterizeSprite`, **novo sprite**, abrir/salvar `.mirian.ts` validando (`validateSprite`/`spriteToScript`) | `feature-sprite-editor.md` |
| **R3** | **Map Editor + playtest** | Doc = `MapData`: viewport com pan/zoom + grade, camadas/tiles (`solid`/`oneWay`/`sprite`/`auto`), objetos via `PrefabRegistry` (props dirigidos por `PrefabPropDef`), zonas/spawns/background/tileSize, **Testar** (roda `Game`+`MapLoader`+registry+teclado real, com `toObject(syncPositions)`) | `feature-map-editor.md` |
| **R4+** | **Servir, exportar e rodar** | Servir `content/` publicamente no server, export/import `.mirian-project` (zip), asset manager (renomear/mover/excluir com refs), **Rodar projeto** (monta `Game` com o boot e registro real), prefabs/behaviors na API, console/erros do runtime | `feature-run.md` |

Estado: **R0 + R1 entregues** (R21). R2 em andamento.

## Arquitetura do editor

```
editor/
  index.html / styles.css / main.ts   # bootstrap + shell
  app/
    theme.ts        # tokens do design system (CSS vars)
    ui.ts           # componentes: button/input/color/tabs/panel/dialog/toast...
    dom.ts          # helpers DOM
    file-io.ts      # abrir (File) + download de texto
    history.ts      # undo/redo genérico (snapshot, capacidade)
    canvas-zoom.ts  # canvas de trabalho com zoom/pan (sprite e mapa)
    workspace.ts    # shell do projeto (activity bar + sidebar + stage)
  projects/         # R1: home + assistente + cliente da API de projetos (disco)
  sprites/          # R2: sprite-doc.ts (modelo testável) + render + editor
  maps/             # R3: map-doc.ts (modelo testável) + render + edit + playtest
```

- Build: `tsconfig.editor.json` (espelha `tsconfig.demo.json`; outDir
  `build/editor`) + script `build:editor`; `typecheck` ganha a config.
- Servidor: `/` e `/editor` → `editor/index.html` (fonte), `/editor/styles.css`
  → fonte, `/editor/*` → `build/editor/*`; imports relativos
  `../src`/`../../src` caem em `/src` → `build/src` (mesmo padrão da demo).
  Rotas **`/api/projects*`** embutidas no mesmo `server.mjs` (API de disco).
- Scripts: `npm run studio` (build + `build:editor` + serve — localhost é do
  estúdio); `npm run serve:demo` habilita a demo de estudo em `/demo/`.

## Reuso do core (API-first) — mapeamento

| Editor precisa | Vem do core |
|---|---|
| Validar sprite / mapa / partícula | `validateSprite` / `validateMap` / `validateParticle` |
| Emitir `.mirian.ts` | `spriteToScript` / `MapSerializer.toScript` / `particleToScript` |
| Preview de sprite (animações) | `SpriteAnimator` + `rasterizeSprite` + canvas (nearest-neighbor) |
| Render/playtest de mapa | `Game` + `MapLoader` + `PrefabRegistry` + `InputSource` browser |
| Objetos do mapa (palette no inspector) | `PrefabDef.{type,category,label,icon,props}` — sem conhecer o `create` |
| Escrever volta posições movidas | `MapSerializer.toObject({ syncPositions: true })` (já existe) |

## Validação por rodada

- **Headless**: testes dos *modelos* do editor (`history.test.ts`,
  `sprite-doc.test.ts`, `map-doc.test.ts`, `project-manifest.test.ts`) — as
  operações de documento rodam no Node e todo doc gerado passa no validator do
  core (round-trip garantido).
- **Build/smoke**: `typecheck` (4 configs), `npm test`, `build:editor` +
  smoke 200 das rotas `/editor/...`, `/src/...` e `/api/projects` na 8000
  (roda com `npm run studio`).
- **Browser**: checklist manual da tela em `http://localhost:8000`.

## Fora de escopo agora (engines roadmap)

- Rodar/gerar a **feat-3d** (rasterização projetiva) — engine, não editor.
- VFX/partículas editor de gráficos complexos (só dados `ParticleDef`).
- Git/CI dentro do editor, multiplayer/cloud — projeto local por enquanto.