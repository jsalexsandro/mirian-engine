# Mirian Engine — Plano

Game engine onde **tudo é scripts**: a engine é um runtime mudo; scripts que estendem e chamam a API pública dão vida a tudo. Núcleo agnóstico (roda em navegador e Node), TypeScript puro, **zero dependências**.

**Rodada atual:** 21 - GameEditor / IDE (R0 fundação+design system e R1 projetos entregues — persistência em **disco via Node**: `content/<slug>` por API REST; R2 Sprite Editor em andamento)

## Como ler este plano

- Cada feature tem um arquivo denso em `docs/implementations/feature-<nome>.md`
- `[x]` = implementado :: `[ ]` = pendente
- O `plan.md` é o índice (visão de relance); o `implementations/` é o detalhe
- **O estúdio (GameEditor) é grande demais para um arquivo único** — vive em
  `docs/studio/` (`plan.md` = plano completo; `feature-<módulo>.md` = detalhe)

## Features — Rodada 1: Núcleo da API

| status | feature | resumo |
|---|---|---|
| [x] | `feat-core` | Setup: `package.json`, `tsconfig` estrito, build via `tsc`, testes com `node:test`, zero deps |
| [x] | `feat-math` | `Vec2` e operações/utilitários de math 2D |
| [x] | `feat-events` | `Emitter` tipado (`on`/`off`/`once`/`emit`) |
| [x] | `feat-platform` | Contrato de plataforma: `Clock`, `Renderer`, `InputSource`, `AssetSource` |
| [x] | `feat-object-model` | `Entity`/`Component`/`Scene`/`Game` com ciclo de vida (`onAttach`/`onUpdate`/`onDraw`/`onDestroy`) |
| [x] | `feat-loop` | Game loop agnóstico: `deltaTime`, passo de frames |
| [x] | `feat-tests` | Cobertura do núcleo com `node:test` |

## Features — Rodada 2: Backend browser + mini game

| status | feature | resumo |
|---|---|---|
| [x] | `feat-renderer-canvas` | `CanvasRenderer` (fills/círculo/transform) + `BrowserClock` via `performance.now` |
| [x] | `feat-input` | `KeyboardMouseInput`: `isDown`/`isPressed` (borda)/`mouse` + `flushFrame()` no fim do frame |
| [x] | `feat-camera` | `Camera2D` agnóstico: position, follow com offset e smooth |
| [x] | `feat-collision` | `AABB` + `overlap`/`penetration` (empurra pelo menor eixo) |
| [x] | `feat-demo` | Mini game **Player + colisão** (`demo/`), servido por servidor estático próprio |

## Features — Rodada 3: Física, assets, animação e headless

| status | feature | resumo |
|---|---|---|
| [x] | `feat-physics` | `PhysicsWorld`/`RigidBody`/`AABBCollider`: gravidade, impulso, velocidade terminal e colisão swept (eixo por eixo, sem atravessar) |
| [x] | `feat-assets` | `CanvasAssets`: `loadSprite`/`loadAudio` com cache; `ImageSprite` (aceita canvas → sprites procedurais) |
| [x] | `feat-animation` | `Animation` + `SpriteGrid` (núcleo) e `SpriteSheet` (browser); `frame?` opcional em `Sprite.draw`/`drawSprite` |
| [x] | `feat-headless` | Backend formal p/ Node: `FixedClock`, `HeadlessRenderer` (log), `HeadlessInput`, `createHeadlessGame` — subpath `mirian-engine/headless` |

## Features — Rodada 4: Adaptação à tela

| status | feature | resumo |
|---|---|---|
| [x] | `feat-responsive` | Janela virtual: canvas 640×480 lógico escalado p/ caber na janela (contain) + DPR nítido |

## Features — Rodada 5: Plataforma 2D

| status | feature | resumo |
|---|---|---|
| [x] | `feat-gameplay` | Jogo jogável de verdade: player com game-feel (coyote/jump buffer/dash), inimigos, coleta + HUD, espinhos/respawn/checkpoints, plataformas one-way, vitória |

Mudanças no núcleo desta rodada: `Renderer.fillText` (HUD procedural) e `AABBCollider.oneWay` (plataformas atravessáveis por baixo). Detalhe: `docs/implementations/feature-gameplay.md`.

## Features — Rodada 6: Mapas por dados

| status | feature | resumo |
|---|---|---|
| [x] | `feat-map` | Mapas **por dados**: `MapData` validado (tiles/objetos/zonas/spawns) — runtime via `MapLoader`+`PrefabRegistry`, round-trip via `MapSerializer` (`.mirian.ts` determinístico), autoria via `MapBuilder`, hash espacial `CellIndex`; demo (level) agora é um `MapData` literal e a suíte de gameplay passa pelo loader |

Mudanças na arquitetura desta rodada: o **level virou dados** — `palette` + camadas de tiles (RLE) viram colliders; objetos viraram prefabs registrados (`platform/spike/enemy/coin/checkpoint/goal`); nenhuma entidade da antiga cena manual sobreviveu (tudo materializado pelo loader). Detalhe: `docs/implementations/feature-map.md`.

## Features — Rodada 7: Sprites são scripts

| status | feature | resumo |
|---|---|---|
| [x] | `feat-sprite` | Sprites **por pixels em scripts**: `PixelSpriteData` (grid de chars + `palette`) — valida (`validateSprite`), rasteriza RGBA puro no núcleo (`rasterizeSpriteFrame`), vira `PixelSpriteSheet` no browser (nearest-neighbor, nítido); `spriteToScript` emite `.mirian.ts` determinístico; moeda/player/espinho da demo viraram `demo/sprites/*.mirian.ts` |

Mudanças na demo desta rodada: `makeCoinSheet` procedural foi **substituído por scripts** (`demo/scripts/coins.ts` removido); `level-registry.spike` e `player-draw.ts` ganharam suporte de sheet com fallback procedural (headless segue sem DOM). Detalhe: `docs/implementations/feature-sprite.md`.

## Features — Rodada 8: Animações por dados no sprite

| status | feature | resumo |
|---|---|---|
| [x] | `feat-sprite-anim` | Animações **declaradas nos clipes do script** (`PixelSpriteData.animations`): frames por **índices** (reusa/reordena), `fps`/`loop` por clipe, validadas em `validateSprite`; `SpriteAnimator` (núcleo puro, sem DOM) com `play('run')` idempotente, clip `'default'` implícito e resolução de frame real; `PixelSpriteSheet.draw` ganhou `flip` (espelha) e expõe o `sprite`; `spriteToScript` emite `animations` ordenadas com round-trip |

Mudanças na demo desta rodada: o player ganhou **8 frames** (`idle` blink / `run` 4 passos / `jump` / `fall`) em `demo/sprites/player.mirian.ts` com clipes; `PlayerDraw` dirige o `SpriteAnimator` pelo estado (`onGround` → input → `run`/`idle`, no ar → `jump`/`fall`) e **espelha o sprite** com `flip` ao mudar de lado via `PlayerController.facing`. Detalhe: `docs/implementations/feature-sprite-anim.md`.

## Features — Rodada 9: Mapas com sprites (tiles texturizados)

| status | feature | resumo |
|---|---|---|
| [x] | `feat-map-sprite` | O mapa **declara seus sprites**: `MapData.sprites` (PixelSpriteData inline no próprio `.mirian.ts`) + `TileDef.sprite` (nome) — tiles passam a ser **textura por célula** (`TileSpriteLayer` stampa cada célula via interface `Sprite`, frame determinístico por célula p/ mosaico variado), validação cruza referências, `MapSerializer` mantém determinismo e round-trip; o mapa da demo virou uma fortaleza de pedra `ground` 20×20 |

**Refino da rodada — auto-tiles**: `TileDef.auto` (exclusivo com `sprite`) escolhe o frame pela **máscara de vizinhos por célula** (bit cima/direita/baixo/esquerda → 16 frames 0–15) — **quina, borda e "meio"**: as células do meio não têm borda lateral (impressão de continuidade) e as faces expostas ganham cresta. O `ground` da demo virou um auto-tile **gerado** (16 frames indexados pela máscara) em `demo/sprites/ground.mirian.ts`. Detalhe: `docs/implementations/feature-map-sprite.md`.

Mudanças na demo desta rodada: `demo/sprites/ground.mirian.ts` (pedra 20×20, 4 frames de variação) declarado **dentro de `level.mirian.ts`** via `sprites`/`sprite: "ground"`; `main.ts` injeta `spriteSheet` que monta `PixelSpriteSheet` por sprite do mapa. Headless segue sem texturas (retângulos da palette continuam). Detalhe: `docs/implementations/feature-map-sprite.md`.

## Features — Rodada 10: Partículas

| status | feature | resumo |
|---|---|---|
| [x] | `feat-particles` | **Partículas por código**: `ParticleEmitter` no núcleo (classe avulsa, sem DOM) — `emit` com ranges de ângulo/velocidade/tamanho/vida, `gravity`/`drag` por partícula, `shrink` (encolhe junto com a vida), cap com descarte das mais antigas, `update(dt)`/`draw(renderer)` desacoplados do ciclo de componentes; a demo virou **poeira nos pés** (`PlayerDust`): volutas ao correr, descarga ao saltar e ao aterrissar |

**Refino da rodada — partículas são scripts**: as partículas passam a ser **dados declarativos** como sprites: `ParticleDef` (`.mirian.ts`) com ranges, `angle` **em graus** e o **`gradient`** — a "animação" da partícula ao longo da vida (`{ from, to, steps?, loop? }`, cor evolui por byte com passo retro opcional e ciclo ida-e-volta). `validateParticle`/`assertValidParticle` + `particleToScript` (round-trip determinístico) — mesmo pedigree de sprite/mapa. `ParticleEmitter.emitDef(x, y, def, { mirror? })` converte graus→rad e orquestra direção/posição. A poeira da demo virou `demo/particles/*.mirian.ts` (`dust-run`/`dust-jump`/`dust-land`) com gradientes. Detalhe: `docs/implementations/feature-particles.md`.

## Features - Rodada 11: Slime

| status | feature | resumo |
|---|---|---|
| [x] | `feat-slime` | O inimigo da demo deixa de ser um bloco laranja e vira um **slime verde**: sprite-script `demo/sprites/slime.mirian.ts` (cupula com corpo ondulado, olhos, 2 frames de "respiracao" via squish na animacao `idle`) + componente `SlimeDraw` na demo (desenha o sprite no browser, retangulo da palette no headless). Patrulha, morte ao pisar e dano lateral (`EnemyController`/`EnemyContact`) inalterados. Detalhe: `docs/implementations/feature-slime.md`.

## Features - Rodada 12: Slime salta

| status | feature | resumo |
|---|---|---|
| [x] | `feat-slime-hop` | O slime **pula de verdade**: `SlimeController` (no lugar do `EnemyController`) decola do chao a cada `hopDelay` com impulso vertical `-hopSpeed` pela fisica do `RigidBody`, patrulha `minX..maxX` com arco real (volta ao chao pela gravidade, pausa variavel entre pulos). `SlimeDraw` ganhou **squash/stretch procedural** (estica ao subir, espreme ao aterrissar) por cima da animacao `idle`. E **particulas**: respingos `slime-jump` ao decolar e pocca `slime-land` ao aterrissar via `SlimeDust` (`demo/particles/slime-jump|land.mirian.ts`) - mesma arquitetura de `ParticleDef` da poeira do player. Detalhe: `docs/implementations/feature-slime.md`.


## Features - Rodada 13: Primitivas de IA

| status | feature | resumo |
|---|---|---|
| [x] | `feat-ai` | Kit de **primitivas basicas de IA** agnosticas no core (`src/core/ai/`): `StateMachine` (estados com `enter/update/exit`, `start` idempotente, no-op em estado repetido), `Alarm` (timer que dispara **so na borda**), `Blackboard` (memoria compartilhada `String -> unknown`), steering (`steerVelocity`, `accelerateToward`, `facing`, `distSq`) e percepcao (`canSee` com range + linha de visao por segmento vs AABB, `findNamed`, `PhysicsWorld.solidsOf` agora publico). O motor so fornece o kit - a logica e do dev. A demo usa tudo no slime: `SlimeController` virou uma FSM `rest -> hop` sobre `Alarm`/`Blackboard` e **persegue o player** quando o ve (range `visionRange` + LOS; pula na direcao dele com `chaseSpeed`). Detalhe: `docs/implementations/feature-ai.md`.

## Features - Rodada 14: Higiene e arquitetura

| status | feature | resumo |
|---|---|---|
| [x] | `feat-refactor` | Passada de higiene: **`noUnusedLocals`/`noUnusedParameters`** ligados no tsconfig (herdado pelas 3 configs) e código morto removido (`_dt` nos hooks base, `pad`/`indent` órfãos no `emitPalette`, `half` no hazard, `data` sem uso no `coinPrefab`). **`ParticleEmitter` migrou** de `src/core/particles.ts` para `src/core/particle/emitter.ts` (consistência com `sprite/` e `map/`); wrapper privado `staticColliders` removido (delega direto para `PhysicsWorld.solidsOf`). Label do prefab do slime vira `Slime (salta e caça)`. E a **filosofia de arquitetura foi documentada** em `docs/architecture.md`: primitiva avulsa + wrapper fino de Component, e por que colisão é toda componente. Detalhe: `docs/implementations/feature-refactor.md`.
## Features - Rodada 15: UI e plataformas

| status | feature | resumo |
|---|---|---|
| [x] | `feat-ui` | Primitivas de **UI no core** (`src/core/ui/`), classe avulsa + Component (filosofia de `docs/architecture.md`): `TextLabel` (texto monoespaçado com `align` left/center/right via estimativa `len*size*0.6`), `Bar` (preenchimento com `ratio` clamp 0..1, `segments` para vidas, label opcional) e `Button` (hover, clique na **borda** de `mouse0`/`keyHeld` via `onPress`, `enabled`/`visible`). Exports em tripla via: `src/index.ts`, subpath `mirian-engine/ui`, espelho `src/ui/`. A **HUD da demo** foi reescrita com o kit (vidas em `Bar` segmentado + moedas em `TextLabel` + "RECOMEÇAR" `Button` no gameover/win). **Plataformas estilizadas**: `PlatformTilesDraw` auto-tile com a máscara de vizinhos do sprite `demo/sprites/ground.mirian.ts` (cima=1, direita=2, baixo=4, esquerda=8) usado no `platformPrefab` quando há `groundSheet`, com fallback para o retângulo sólido. Detalhe: `docs/implementations/feature-ui.md`.

## Features - Rodada 16: Juice (tween, shake e hitstop)

| status | feature | resumo |
|---|---|---|
| [x] | `feat-juice` | **Juice** no core: `src/core/tween.ts` (tween de número/Vec2 + `Easings`), **hitstop** via `Game.timeScale`/`freeze()` (cale o `dt` no `GameLoop`), `CameraShake` (offset decadente no `Camera2D`) e flash de dano por overlay `rgba`. A demo ganha "feel": dano congela o mundo + flash vermelho + shake, slime aterrissa com ripple, pulo/dash com tween. Testável headless. Detalhe: `docs/implementations/feature-juice.md`. |

## Features - Rodada 17: Portas, chaves e interruptores

| status | feature | resumo |
|---|---|---|
| [x] | `feat-triggers` | Triggers no core: `src/core/trigger-zone.ts` (zona de overlap com `onEnter`/`onExit` por callback, filtro de quem dispara, `once` e `cooldown`) e `SceneFlags` (flags de estado de cena: set/get/toggle/clear). `AABBCollider.solid` virou mutável (portões). A demo ganha interação de mundo: alavanca abrindo portão, cofre que exige N moedas (`GameState.spendCoins`) e plataforma-armadilha re-arnável ao pisar. Detalhe: `docs/implementations/feature-triggers.md`. |

## Features - Rodada 18: Combate (projéteis e knockback)

| status | feature | resumo |
|---|---|---|
| [x] | `feat-combat` | `src/core/projectile.ts` (`Projectile`: velocidade própria, `lifetime`, `owner`, filtro `hit`, `onHit`/`onExpire`; remoção segura no frameEnd) + `applyKnockback` (`src/core/knockback.ts`: impulso no `RigidBody` respeitando i-frames via predicate injectável). A demo ganha o prefab `turret` (slime-lançador com `Alarm`), `PlayerController.dashing` e o projétil atravessa o player no dash; impacto espalha partículas; tiro dá dano + knockback. Detalhe: `docs/implementations/feature-combat.md`. |

## Features - Rodada 19: Diálogo e NPCs

| status | feature | resumo |
|---|---|---|
| [x] | `feat-dialog` | `src/core/ui/dialog-box.ts`: caixa com typewriter, fila de linhas e escolhas sobre o kit de UI; dados tipados. A demo ganha NPC tutorial (dash com 'e'), vendedor que cobra moedas (reusa `TriggerZone`) e placas de dica. Detalhe: `docs/implementations/feature-dialog.md`. |

## Features - Rodada 20: Multi-nível e level select

| status | feature | resumo |
|---|---|---|
| [x] | `feat-level-select` | `src/core/game-flow.ts` (sessão: nível atual, vitórias) + `FadeOverlay` (fade via tween). `demo/maps/level2.mirian.ts`, cena de menu com grade de `Button` e transição com fade ao trocar de cena (progressão por sessão, sem persistência). Detalhe: `docs/implementations/feature-level-select.md`. |

## Features — Rodada 21: GameEditor (IDE)

| status | feature | resumo |
|---|---|---|
| [ ] | `feat-studio` | **GameEditor**: o programa oficial da engine — IDE web local completa (zero deps, UI DOM/canvas em TS puro) para criar jogos sobre a **API** (todo asset vira script `.mirian.ts`; o editor edita e emite os mesmos arquivos escritos hoje à mão). **Tela principal = criação de projeto** (home com recentes + assistente de novo projeto + manifest `project.mirian.json`). Persistência em **disco via Node** (`content/<slug>` por API REST; IndexedDB descartado). Roadmap: R0 fundação + design system → R1 projetos (tela principal) → R2 Sprite Editor → R3 Map Editor + playtest → R4+ servir, exportar e rodar projeto. Reusa o core em tudo (validators, serializers, `PrefabRegistry`, rasterize, `Game`). Plano completo: `docs/studio/plan.md` · módulos: `docs/studio/feature-projects.md` (R1) e `docs/studio/feature-sprite-editor.md` (R2). Design system padrão: `docs/studio/design-system.md`. |

## Features — Próximas rodadas

**Nota:** os itens `feat-editor` (Ambient Editor) e `feat-sprite-editor` abaixo
foram **subsumidos pelo GameEditor** (`feat-studio`, Rodada 21 — os editores
nascem como módulos da IDE, não como demos avulsas). Mantidos aqui apenas como
referência de intenção original até serem entregues dentro da IDE.

| status | feature | resumo |
|---|---|---|
| [ ] | `feat-editor` | *(subsumido pela IDE)* Ambient Editor p/ Mirian Map (`<canvas>` procedural): paletta + inspector a partir dos `PrefabDef`, save/publish como `.mirian.ts` via `MapSerializer` → vira **Map Editor** no GameEditor |
| [ ] | `feat-sprite-editor` | *(subsumido pela IDE)* Editor de sprite: grade + paleta por char sobre `PixelSpriteData`, live re-raster e save `.mirian.ts` via `spriteToScript` → vira **Sprite Editor** no GameEditor |
| [ ] | `feat-audio` | Sistema de som/efeitos na engine (hoje: `CanvasAssets.loadAudio`) |
| [ ] | `feat-3d` | Salto para a terceira dimensão (rasterização projetiva) |

## Como um script vê a engine (exemplo real da demo)

```ts
import { createBrowserGame } from 'mirian-engine/browser'
import { Entity, Scene, Component, RigidBody, AABBCollider } from 'mirian-engine'

class Player extends Component {
  onUpdate(dt: number) {
    const input = this.game.input
    if (input?.isDown('ArrowLeft') || input?.isDown('a')) {
      this.entity.getComponent(RigidBody)!.velocity.x = -200
    }
  }
}

const game = createBrowserGame(document.getElementById('game') as HTMLCanvasElement)
game.loadScene(new Scene().add(new Entity('hero').addComponent(new Player())))
game.run()
```

O mesmo `Player` roda sem mudar uma linha no navegador e no Node (testado em `tests/demo-integration.test.ts`); a versão do jogo sem tela usa `createHeadlessGame` de `mirian-engine/headless`.

## Rodar o estúdio (GameEditor)

```bash
npm run studio   # build + build:editor + serve — localhost:8000 abre o GameEditor
```

A demo do jogo é material de **estudo** e NÃO sobe por padrão (localhost é do
estúdio). Para estudá-la, habilite explicitamente:

```bash
npm run serve:demo   # + build:demo — demo em http://localhost:8000/demo/
```