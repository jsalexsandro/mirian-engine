# Rodada 15 — `feat-ui`: primitivas de UI no core e plataformas estilizadas

A demo tinha a HUD desenhada **direto no renderer** dentro de `onFrameEnd`
(vidas, moedas, mensagens). Nesta rodada isso virou um **kit de primitivas de UI**
no core, seguindo a filosofia de `docs/architecture.md`: **classe avulsa + wrapper
fino de Component** — a primitiva não depende de cena/entidade e pode ser usada
tanto avulsa (`render(renderer)`) quanto plugada (`onDraw`/`onUpdate`).

## O que foi criado

### `src/core/ui/text-label.ts` — `TextLabel`
- Props mutáveis: `text`, `x`, `y`, `size`, `color`, `align` (`left|center|right`).
- Alinhamento por **estimativa monoespaçada** `len * size * 0.6` (mesma fonte do renderer).
- `render(renderer)` usa `renderer.fillText`; `onDraw` pluga no loop.

### `src/core/ui/bar.ts` — `Bar`
- Props: `x/y/width/height/value/max/fill/background/border/segments/label(+Size/Color)`.
- `ratio` clampa `value/max` em `0..1` (max ≤ 0 → 0, sem divisão inválida).
- `segments > 0` desenha N fatias cheias (bom para vidas); `0` = contínua.

### `src/core/ui/button.ts` — `Button`
- Props: `x/y/width/height/label/size/fill/hover/textColor/border/onPress/pointer/keyHeld/visible/enabled`.
- `hovering` testa o ponto de `pointer()` (default `game.input.mouse`, injetável para mapear px→lógico).
- Dispara `onPress()` **na borda** de `input.isPressed('mouse0')` ou `keyHeld`
  (não repete ao segurar); respeita `enabled`/`visible`.
- `render` troca para `hover` quando sobre o botão e centraliza o label.

## Exports — tripla API

- `src/index.ts` re-exporta `TextLabel`/`Bar`/`Button` (+ tipos), como o restante do core.
- `package.json` ganhou o subpath `"mirian-engine/ui"` → `./dist/ui/index.js`/`.d.ts`.
- `src/ui/index.ts` é o **espelho** compilado em `dist/ui/` (mesmo padrão de `headless`/`browser`).

## Demo reescrita com o kit

- `demo/scripts/hud.ts`: `Hud` compõe `Bar` (vidas, `segments:3`) + `TextLabel` (moedas)
  e desenha 'VOCE VENCEU!'/'GAME OVER' via `TextLabel` centralizado — tudo no `frameEnd`.
- `demo/main.ts`: adiciona um `Button` **RECOMEÇAR** (visível só em `gameover`/`win`;
  `onPress` recarrega a página; `pointer` mapeia cliente→lógica 640×480).

## Plataformas estilizadas (auto-tile)

### `demo/scripts/platform-tiles.ts` — `PlatformTilesDraw`
- `Component` que, dado um `Sprite` sheet (o `ground.mirian.ts`) e um `tile` (20px),
  preenche o AABB da plataforma com células que escolhem o frame pela **máscara de
  vizinhos**: bit cima=1, direita=2, baixo=4, esquerda=8 (mesma do sprite).
- **Vizinhança é global** entre todas as células sólidas da cena
  (`PhysicsWorld.solidsOf`), então plataformas encostadas compartilham a máscara.
- `onDraw` (re)calcula os stamps uma vez; sem sheet cai num `fallback` sólido (headless).
- Sheet injetada via `create()` do prefab (`ctx.extras['groundSheet']`); sem ela (headless)
  mantém o `BodyDraw` colorido.

## Testes

- `tests/ui.test.ts`: alinhamento do `TextLabel` (headless ops), `Bar` (ratio/segmentos),
  `Button` (borda de clique, hover, keyHeld, enabled/visible).
- `tests/platform-tiles.test.ts`: máscaras por célula, vizinhança entre entidades, fallback.

## Validação

- `npm run typecheck` (3 configs) limpo.
- `npm test`: **184 pass / 0 fail** (era 174 na rodada 14).
- `npm run build` + `build:demo` + smoke 200 em `/`, `/main.js`, `/scripts/hud.js`,
  `/scripts/platform-tiles.js`, `/sprites/ground.mirian.js`, `/src/ui/index.js`.