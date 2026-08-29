# Rodada 16 — `feat-juice`: tween, shake e hitstop

Juice é o que transforma "funciona" em "tem peso". Esta rodada trouxe as
**primitivas de juice no core** (agnósticas, testáveis headless) e ligou o
dano da demo nelas: **hitstop** + **tremor de câmera** + **flash vermelho**.

## Primitivas no core

### `src/core/tween.ts` — `Tween` / `TweenVec` / `Easings`
- Tween avulso de número: `from`/`to`/`duration`, `value`, `t`, `progress`, `done`.
- Opções: `easing` (8 funções em `Easings`), `loop` (recomeça) e `yoyo` (vai e volta).
- `update(dt)` avança e trava no fim; `reset()` volta ao início; `duration <= 0` lança erro.
- `TweenVec` interpola dois `Vec2` devolvendo um Vetor reutilizável (filosofia avulsa).

### `Game.timeScale` + `Game.freeze()` (hitstop)
- `GameLoop` ganhou `timeScale` (escala o `dt` do mundo) e `freeze(seconds)`
  que zera o `dt` por **N segundos de tempo real** (o desenho continua, o mundo para).
- `Game` expõe `timeScale` (setter clampa >= 0) e `freeze(seconds)`.
- Testável com `FixedClock` de forma determinística.

### `src/core/camera-shake.ts` — `CameraShake`
- Component avulso: plugue na entity que segue a câmera (`CameraFollow`).
- `poke(power, duration)` injeta um offset **decrescente** em `Camera2D.shakeOffset`
  (novo campo de renderização no `Camera2D.apply`) — não interfere no follow.
- `random` injetável (determinismo nos testes).

### `src/core/ui/flash.ts` — `Flash`
- Component de UI (desenha no espaço lógico da tela): `flash(color, intensity, duration)`
  acende um overlay `rgba(r,g,b,a)` que **desvanece via `Tween`** (easeOutCubic).
- `CanvasRenderer` aceita `fillStyle` com `rgba(...)`; headless só loga a op.
- `active` indica se está desenhando.

## Demo

- `GameState` ganhou o hook `onDamage(state)` (disparado por qualquer fonte de dano).
- `demo/scripts/juice.ts`: `DamageJuice` pluga no `onDamage` e, a cada dano real:
  `game.freeze(0.06)` (hitstop) + `shake.poke(10, 0.3)` + `flash.flash('#ff3344', 0.55, 0.35)`.
- `demo/main.ts`: `CameraShake` plugado no player (após o `CameraFollow`), `Flash` +
  `DamageJuice` na entity de UI.

## Testes

- `tests/tween.test.ts` (valor/easing/loop/yoyo/reset/TweenVec/Easings)
- `tests/loop.test.ts` (freeze congela 2 frames e retoma; timeScale 0.5c)
- `tests/shake.test.ts` (poke aplica offset decrescente e zera; trauma expira)
- `tests/flash.test.ts` (acende → desenha rgba → expira e para de desenhar)

## Validação

- `npm run typecheck` (3 configs) limpo.
- `npm test`: **197 pass / 0 fail** (era 184 na rodada 15).
- `npm run build` + `build:demo` + smoke 200 em `/`, `/main.js`, `/scripts/juice.js`,
  `/src/core/{tween,camera-shake}.js`, `/src/core/ui/flash.js`.